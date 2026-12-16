const primary = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
const fallback = (process.env.NEXT_PUBLIC_API_FALLBACK_URL ?? "").replace(/\/$/, "");
const enabled = primary.startsWith("https://") && fallback.startsWith("https://") && primary !== fallback;

const healthPath = "/api/services/app/Account/IsTenantAvailable";
const recoveryInterval = 15_000;
let current = primary;
let nextProbe = 0;
let recoverySuccesses = 0;
let unavailable = false;
let pending: Promise<string> | undefined;

export class ApiUnavailableError extends Error {
  constructor() {
    super("The API is temporarily unavailable. Try again shortly.");
  }
}

async function healthy(origin: string, timeout: number) {
  try {
    const response = await fetch(origin + healthPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenancyName: "Default" }),
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) return false;

    const { success, result } = await response.json();
    return success === true && result?.state === 1 && Number.isInteger(result.tenantId);
  } catch {
    return false;
  }
}

function choose(origin: string) {
  current = origin;
  unavailable = false;
  nextProbe = Date.now() + (origin === primary ? 30_000 : recoveryInterval);
  return current;
}

async function selectOrigin() {
  if (await healthy(primary, 2_500)) {
    recoverySuccesses++;
    if (current === primary || unavailable || recoverySuccesses >= 2) {
      recoverySuccesses = 0;
      return choose(primary);
    }
  } else {
    recoverySuccesses = 0;
  }

  if ((current === fallback && !unavailable) || await healthy(fallback, 75_000)) {
    return choose(fallback);
  }

  unavailable = true;
  nextProbe = Date.now() + 5_000;
  throw new ApiUnavailableError();
}

export async function getApiOrigin() {
  if (!enabled) return primary;
  if (pending) return pending;
  if (Date.now() < nextProbe) {
    if (unavailable) throw new ApiUnavailableError();
    return current;
  }

  pending = selectOrigin().finally(() => { pending = undefined; });
  return pending;
}

export function reportApiTransportFailure(origin: string | undefined) {
  if (!enabled || origin !== current) return;
  unavailable = true;
  nextProbe = 0;
  recoverySuccesses = 0;
}

export function startApiOriginMonitoring() {
  if (!enabled) return;
  const timer = window.setInterval(() => {
    if ((current === fallback || unavailable) && document.visibilityState === "visible") {
      void getApiOrigin().catch(() => {});
    }
  }, recoveryInterval);
  return () => window.clearInterval(timer);
}

export const isApiFailoverEnabled = enabled;
