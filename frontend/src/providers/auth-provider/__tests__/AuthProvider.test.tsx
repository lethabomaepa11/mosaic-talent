import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuthAction, useAuthState } from "..";
import type { IRegisterInput } from "../context";

const mocks = vi.hoisted(() => ({
  fetchAccessTokenFromApi: vi.fn(),
  getAuthToken: vi.fn(),
  get: vi.fn(),
  post: vi.fn(),
  removeAuthToken: vi.fn(),
  setAbpTenantId: vi.fn(),
  setAuthToken: vi.fn(),
  useTenantResolutionState: vi.fn(),
}));

vi.mock("@/utils/axiosInstance", () => ({
  getAxiosInstance: () => ({
    get: mocks.get,
    post: mocks.post,
  }),
  setAuthToken: mocks.setAuthToken,
  setAbpTenantId: mocks.setAbpTenantId,
  removeAuthToken: mocks.removeAuthToken,
  getAuthToken: mocks.getAuthToken,
  fetchAccessTokenFromApi: mocks.fetchAccessTokenFromApi,
}));

vi.mock("@/providers/tenant-provider", () => ({
  useTenantResolutionState: mocks.useTenantResolutionState,
}));

const registerInput: IRegisterInput = {
  emailAddress: "jane@example.com",
  name: "Jane",
  password: "Secret123!",
  surname: "Doe",
  userName: "jane.doe",
};

function Consumer() {
  const { isAuthenticated, isError, isPending, loginTimedOut, user } = useAuthState();
  const { login, logout, register, requestEmailCode, verifyEmailCode } = useAuthAction();

  return (
    <div>
      <div data-testid="auth-state">
        {JSON.stringify({
          isAuthenticated,
          isError,
          isPending,
          loginTimedOut,
          userId: user?.userId,
        })}
      </div>
      <button onClick={() => login("admin", "Admin@123")} type="button">
        Login
      </button>
      <button onClick={() => register(registerInput)} type="button">
        Register
      </button>
      <button onClick={() => logout()} type="button">
        Logout
      </button>
      <button onClick={() => void requestEmailCode("jane@example.com")} type="button">Request code</button>
      <button onClick={() => void verifyEmailCode("jane@example.com", "654321").catch(() => undefined)} type="button">Verify code</button>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mocks.post.mockReset();
    mocks.get.mockReset();
    mocks.setAuthToken.mockReset();
    mocks.setAbpTenantId.mockReset();
    mocks.removeAuthToken.mockReset();
    mocks.getAuthToken.mockReset();
    mocks.fetchAccessTokenFromApi.mockReset();
    mocks.useTenantResolutionState.mockReset();
    mocks.getAuthToken.mockReturnValue("");
    mocks.fetchAccessTokenFromApi.mockResolvedValue("");
    mocks.useTenantResolutionState.mockReturnValue({
      isResolved: true,
    });
    window.history.replaceState(null, "", "/");
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("requests a code without authenticating, handles rejection and creates a normal session when verified", async () => {
    mocks.post.mockResolvedValueOnce({ data: { result: null } })
      .mockRejectedValueOnce(new AxiosError("Invalid code"))
      .mockResolvedValueOnce({ data: { result: { accessToken: "otp-token", userId: 55, expireInSeconds: 3600 } } });
    render(<AuthProvider><Consumer /></AuthProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Request code" }));
    await waitFor(() => expect(mocks.post).toHaveBeenCalledWith("/api/TokenAuth/RequestEmailCode", { email: "jane@example.com" }, { timeout: 90_000 }));
    expect(mocks.setAuthToken).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Verify code" }));
    await waitFor(() => expect(screen.getByTestId("auth-state")).toHaveTextContent('"isError":true'));
    fireEvent.click(screen.getByRole("button", { name: "Verify code" }));
    await waitFor(() => expect(screen.getByTestId("auth-state")).toHaveTextContent('"userId":55'));
    expect(mocks.post).toHaveBeenLastCalledWith("/api/TokenAuth/VerifyEmailCode", { email: "jane@example.com", code: "654321" }, { timeout: 90_000 });
    expect(mocks.setAuthToken).toHaveBeenCalledWith("otp-token");
  });

  it("restores a persisted session on mount", async () => {
    mocks.getAuthToken.mockReturnValue("saved-token");
    mocks.get.mockResolvedValueOnce({
      data: {
        result: {
          user: { id: 99 },
        },
      },
    });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent('"userId":99');
    });
    expect(mocks.get).toHaveBeenCalledWith(
      "/api/services/app/Session/GetCurrentLoginInformations",
    );
  });

  it("hydrates auth from GitHub callback hash and clears it", async () => {
    window.history.replaceState(
      null,
      "",
      "/app#oauthAccessToken=oauth-token-1&oauthTenantId=2",
    );
    mocks.get.mockResolvedValueOnce({
      data: {
        result: {
          user: { id: 55 },
        },
      },
    });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent('"userId":55');
    });

    expect(mocks.setAuthToken).toHaveBeenCalledWith("oauth-token-1");
    expect(mocks.setAbpTenantId).toHaveBeenCalledWith("2");
    expect(mocks.fetchAccessTokenFromApi).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("");
  });

  it("logs in successfully and persists the session", async () => {
    let completeRestore!: (token: string) => void;
    mocks.fetchAccessTokenFromApi.mockReturnValueOnce(new Promise<string>((resolve) => {
      completeRestore = resolve;
    }));
    mocks.post.mockResolvedValueOnce({
      data: {
        result: {
          accessToken: "token-123",
          expireInSeconds: 3600,
          userId: 7,
        },
      },
    });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent('"userId":7');
    });

    expect(mocks.post).toHaveBeenCalledWith("/api/TokenAuth/Authenticate", {
      password: "Admin@123",
      rememberClient: true,
      userNameOrEmailAddress: "admin",
    }, { timeout: 90_000 });
    expect(mocks.setAuthToken).toHaveBeenCalledWith("token-123");
    await act(async () => completeRestore("stale-token"));
    expect(mocks.setAuthToken).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("auth-state")).toHaveTextContent('"userId":7');
  });

  it("reports a timeout and allows the user to submit again", async () => {
    mocks.post.mockRejectedValueOnce(new AxiosError("timed out", "ECONNABORTED"));
    mocks.post.mockResolvedValueOnce({
      data: { result: { accessToken: "retry-token", userId: 7, expireInSeconds: 3600 } },
    });
    render(<AuthProvider><Consumer /></AuthProvider>);
    const loginButton = screen.getByRole("button", { name: "Login" });

    fireEvent.click(loginButton);
    await waitFor(() => expect(screen.getByTestId("auth-state")).toHaveTextContent('"loginTimedOut":true'));
    fireEvent.click(loginButton);
    await waitFor(() => expect(screen.getByTestId("auth-state")).toHaveTextContent('"userId":7'));
  });

  it("registers successfully and auto-authenticates", async () => {
    mocks.post
      .mockResolvedValueOnce({
        data: {
          result: {},
        },
      })
      .mockResolvedValueOnce({
        data: {
          result: {
            accessToken: "register-token",
            expireInSeconds: 3600,
            userId: 14,
          },
        },
      });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent('"userId":14');
    });

    expect(mocks.post).toHaveBeenNthCalledWith(
      1,
      "/api/services/app/Account/Register",
      registerInput,
    );
    expect(mocks.post).toHaveBeenNthCalledWith(2, "/api/TokenAuth/Authenticate", {
      password: "Secret123!",
      rememberClient: true,
      userNameOrEmailAddress: "jane.doe",
    });
  });

  it("sets an error state when login fails", async () => {
    mocks.post.mockRejectedValueOnce(new Error("Invalid credentials"));

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent('"isError":true');
    });

    expect(mocks.removeAuthToken).toHaveBeenCalledTimes(1);
  });

  it("clears the session on logout", async () => {
    mocks.getAuthToken.mockReturnValue("saved-token");
    mocks.get.mockResolvedValueOnce({
      data: {
        result: {
          user: { id: 99 },
        },
      },
    });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent('"userId":99');
    });

    fireEvent.click(screen.getByRole("button", { name: "Logout" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent('"isAuthenticated":false');
    });

    expect(mocks.removeAuthToken).toHaveBeenCalledTimes(1);
    expect(mocks.post).toHaveBeenCalledWith("/api/TokenAuth/Logout", {}, { withCredentials: true });
  });

  it("still clears client auth state when backend logout fails", async () => {
    mocks.getAuthToken.mockReturnValue("saved-token");
    mocks.get.mockResolvedValueOnce({ data: { result: { user: { id: 99 } } } });
    mocks.post.mockRejectedValueOnce(new Error("Backend unavailable"));

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("auth-state")).toHaveTextContent('"userId":99'));
    fireEvent.click(screen.getByRole("button", { name: "Logout" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent('"isAuthenticated":false');
      expect(screen.getByTestId("auth-state")).toHaveTextContent('"isPending":false');
    });
    expect(mocks.removeAuthToken).toHaveBeenCalledTimes(1);
    expect(mocks.post).toHaveBeenCalledWith("/api/TokenAuth/Logout", {}, { withCredentials: true });
  });
});
