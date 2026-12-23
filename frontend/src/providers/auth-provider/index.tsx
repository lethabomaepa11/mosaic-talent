"use client";

import { PropsWithChildren, useContext, useEffect, useReducer, useRef } from "react";
import { AxiosError } from "axios";
import { ApiUnavailableError, getApiOrigin, isApiFailoverEnabled } from "@/utils/api-origin";
import {
  fetchAccessTokenFromApi,
  getAuthToken,
  getAxiosInstance,
  isApiTransportFailure,
  removeAuthToken,
  setAbpTenantId,
  setAuthToken,
} from "@/utils/axiosInstance";
import {
  loginError,
  loginPending,
  loginSuccess,
  logoutPending,
  logoutSuccess,
  registerError,
  registerPending,
  registerSuccess,
} from "./actions";
import {
  AuthActionContext,
  AuthStateContext,
  INITIAL_STATE,
  IRegisterInput,
} from "./context";
import { AuthReducer } from "./reducer";
import { useTenantResolutionState } from "@/providers/tenant-provider";
import { registrationErrorMessage } from "./registrationError";

interface IAuthResponse {
  accessToken: string;
  expireInSeconds: number;
  userId: number;
}

interface IOAuthBootstrap {
  accessToken: string;
  tenantId?: string | null;
}

function consumeOAuthBootstrapFromHash(): IOAuthBootstrap | null {
  if (typeof window === "undefined") {
    return null;
  }

  const hash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  if (!hash) {
    return null;
  }

  const params = new URLSearchParams(hash);
  const accessToken = params.get("oauthAccessToken");

  if (!accessToken) {
    return null;
  }

  const oauthTenantId = params.get("oauthTenantId");
  const tenantId =
    oauthTenantId === null
      ? undefined
      : oauthTenantId.toLowerCase() === "host"
        ? null
        : oauthTenantId;

  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${window.location.search}`,
  );

  return {
    accessToken,
    tenantId,
  };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const instance = getAxiosInstance();
  const [state, dispatch] = useReducer(AuthReducer, INITIAL_STATE);
  const { isResolved } = useTenantResolutionState();
  const cancelSessionRestore = useRef<() => void>(() => {});

  useEffect(() => {
    if (!isResolved) {
      return;
    }

    let token = getAuthToken();
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    cancelSessionRestore.current = cancel;

    const restoreSession = async () => {
      dispatch(loginPending());

      const oauthBootstrap = consumeOAuthBootstrapFromHash();
      if (oauthBootstrap) {
        token = oauthBootstrap.accessToken;
        setAuthToken(oauthBootstrap.accessToken);
        if (oauthBootstrap.tenantId !== undefined) {
          setAbpTenantId(oauthBootstrap.tenantId);
        }
      }

      if (!token) {
        token = await fetchAccessTokenFromApi();
        if (cancelled) return;
        if (token) {
          setAuthToken(token);
        }
      }

      if (!token) {
        dispatch(logoutSuccess());
        return;
      }
      try {
        const res = await instance.get(
          "/api/services/app/Session/GetCurrentLoginInformations",
        );
        if (cancelled) return;
        const sessionUser = res.data?.result?.user;
        const userId = Number(sessionUser?.id ?? 0);

        if (!userId) {
          throw new Error("Invalid session user");
        }

        dispatch(
          loginSuccess({
            accessToken: token,
            expireInSeconds: 0,
            userId,
          }),
        );
      } catch (error) {
        if (cancelled) return;
        if (!isApiFailoverEnabled || !isApiTransportFailure(error)) removeAuthToken();
        dispatch(logoutSuccess());
      }
    };

    restoreSession();
    return cancel;
  }, [isResolved]);

  const login = async (userNameOrEmailAddress: string, password: string) => {
    cancelSessionRestore.current();
    dispatch(loginPending());

    try {
      const res = await instance.post("/api/TokenAuth/Authenticate", {
        userNameOrEmailAddress,
        password,
        rememberClient: true,
      }, { timeout: 90_000 });
      const user = res.data.result as IAuthResponse;
      const authUser = {
        accessToken: user.accessToken,
        expireInSeconds: user.expireInSeconds,
        userId: user.userId,
      };
      setAuthToken(authUser.accessToken);
      dispatch(loginSuccess(authUser));
    } catch (error) {
      removeAuthToken();
      dispatch(loginError(error instanceof ApiUnavailableError ||
        (error instanceof AxiosError && error.code === "ECONNABORTED")));
    }
  };

  const register = async (input: IRegisterInput) => {
    dispatch(registerPending());

    try {
      const registration = await instance.post("/api/services/app/Account/Register", input);
      if (registration.data?.result?.canLogin === false) {
        throw new Error("Your account was created but cannot sign in yet. Contact support before trying again.");
      }
      const res = await instance.post("/api/TokenAuth/Authenticate", {
        userNameOrEmailAddress: input.userName || input.emailAddress,
        password: input.password,
        rememberClient: true,
      });
      const user = res.data.result as IAuthResponse;
      const authUser = {
        accessToken: user.accessToken,
        expireInSeconds: user.expireInSeconds,
        userId: user.userId,
      };
      setAuthToken(authUser.accessToken);
      dispatch(registerSuccess(authUser));
    } catch (error) {
      removeAuthToken();
      dispatch(registerError());
      throw new Error(registrationErrorMessage(error));
    }
  };

  const requestEmailCode = async (email: string) => {
    await instance.post("/api/TokenAuth/RequestEmailCode", { email }, { timeout: 90_000 });
  };

  const verifyEmailCode = async (email: string, code: string) => {
    cancelSessionRestore.current();
    dispatch(loginPending());
    try {
      const response = await instance.post("/api/TokenAuth/VerifyEmailCode", { email, code }, { timeout: 90_000 });
      const user = response.data?.result as IAuthResponse;
      if (!user?.accessToken || !user.userId) throw new Error("Invalid authentication result");
      setAuthToken(user.accessToken);
      dispatch(loginSuccess({ accessToken: user.accessToken, expireInSeconds: user.expireInSeconds, userId: user.userId }));
    } catch (error) {
      removeAuthToken();
      dispatch(loginError(error instanceof ApiUnavailableError || (error instanceof AxiosError && error.code === "ECONNABORTED")));
      throw new Error("The code could not be verified. Check the code or request a new one.");
    }
  };

  const getGithubLoginUrl = async () => {
    const origin = await getApiOrigin();
    return origin ? `${origin}/api/TokenAuth/GitHubAuth` : "";
  };

  const beginGithubConnection = async (returnPath: string) => {
    const res = await instance.post("/api/TokenAuth/BeginGitHubConnection", { returnPath }, { withCredentials: true });
    const authorizationUrl = res.data?.result?.authorizationUrl;
    const url = new URL(authorizationUrl);
    if (url.protocol !== "https:" || url.hostname !== "github.com" || url.pathname !== "/login/oauth/authorize") {
      throw new Error("GitHub connection is unavailable. You can skip it and add skills manually.");
    }
    return url.href;
  };

  const logout = async () => {
    cancelSessionRestore.current();
    dispatch(logoutPending());

    try {
      await instance.post("/api/TokenAuth/Logout", {}, { withCredentials: true });
    } catch {
      // Local session cleanup must still complete if the backend is unavailable.
    } finally {
      removeAuthToken(true);
      dispatch(logoutSuccess());
    }
  };

  return (
    <AuthStateContext.Provider value={state}>
      <AuthActionContext.Provider value={{ login, register, logout, getGithubLoginUrl, beginGithubConnection, requestEmailCode, verifyEmailCode }}>
        {children}
      </AuthActionContext.Provider>
    </AuthStateContext.Provider>
  );
}

export function useAuthState() {
  return useContext(AuthStateContext);
}

export function useAuthAction() {
  return useContext(AuthActionContext);
}
