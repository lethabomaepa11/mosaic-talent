import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const primary = "https://oracle.example.com";
const fallback = "https://render.example.com";
const ready = () => Response.json({ success: true, result: { state: 1, tenantId: 1 } });

describe("API origin selection", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", primary);
    vi.stubEnv("NEXT_PUBLIC_API_FALLBACK_URL", fallback);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("preserves the configured API when failover is disabled", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_FALLBACK_URL", "");
    const fetchProbe = vi.fn();
    vi.stubGlobal("fetch", fetchProbe);
    const { getApiOrigin } = await import("../api-origin");

    await expect(getApiOrigin()).resolves.toBe(primary);
    expect(fetchProbe).not.toHaveBeenCalled();
  });

  it("shares health probes, selects Render during an Oracle outage, and fails back after two successes", async () => {
    const fetchProbe = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(ready())
      .mockResolvedValueOnce(ready())
      .mockResolvedValueOnce(ready());
    vi.stubGlobal("fetch", fetchProbe);
    const { getApiOrigin } = await import("../api-origin");

    await expect(Promise.all([getApiOrigin(), getApiOrigin()])).resolves.toEqual([fallback, fallback]);
    expect(fetchProbe).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(15_000);
    await expect(getApiOrigin()).resolves.toBe(fallback);
    vi.advanceTimersByTime(15_000);
    await expect(getApiOrigin()).resolves.toBe(primary);
    expect(fetchProbe.mock.calls.map(([url]) => new URL(url).origin)).toEqual([primary, fallback, primary, primary]);
  });

  it("rejects a wake page and avoids sending requests to either unchecked origin", async () => {
    const fetchProbe = vi.fn()
      .mockRejectedValueOnce(new Error("connection failed"))
      .mockResolvedValueOnce(new Response("<html>Starting</html>"))
      .mockResolvedValueOnce(ready());
    vi.stubGlobal("fetch", fetchProbe);
    const { ApiUnavailableError, getApiOrigin } = await import("../api-origin");

    await expect(getApiOrigin()).rejects.toBeInstanceOf(ApiUnavailableError);
    await expect(getApiOrigin()).rejects.toBeInstanceOf(ApiUnavailableError);
    expect(fetchProbe).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(5_000);
    await expect(getApiOrigin()).resolves.toBe(primary);
  });

  it("rechecks routes after a transport failure on the selected host", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(ready())
      .mockRejectedValueOnce(new Error("connection failed"))
      .mockResolvedValueOnce(ready()));
    const { getApiOrigin, reportApiTransportFailure } = await import("../api-origin");

    await expect(getApiOrigin()).resolves.toBe(primary);
    reportApiTransportFailure(primary);
    await expect(getApiOrigin()).resolves.toBe(fallback);
  });
});
