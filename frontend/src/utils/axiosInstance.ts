"use client";

import axios, { AxiosInstance } from "axios";
import { ApiUnavailableError, getApiOrigin, isApiFailoverEnabled, reportApiTransportFailure } from "./api-origin";

const AUTH_TOKEN_KEY = "mosaic-talent.access-token";
const TENANT_ID_KEY = "mosaic-talent.abp-tenant-id";
const SIGNED_OUT_KEY = "mosaic-talent.signed-out";
const DEFAULT_ABP_TENANT_ID = process.env.NEXT_PUBLIC_DEFAULT_ABP_TENANT_ID ?? "1";

let axiosInstance: AxiosInstance | null = null;

export async function fetchAccessTokenFromApi(): Promise<string> {
  if (isApiFailoverEnabled && getCookieValue(SIGNED_OUT_KEY)) return "";

  try {
    const origin = await getApiOrigin();
    const res = await axios.get(`${origin}/api/TokenAuth/GetAccessToken`, {
      withCredentials: true,
    });
    return res.data?.result ?? "";
  } catch (error) {
    reportAxiosTransportFailure(error);
    return "";
  }
}

export function isApiTransportFailure(error: unknown) {
  return error instanceof ApiUnavailableError || (
    axios.isAxiosError(error) && error.code !== "ERR_CANCELED" &&
    (!error.response || [502, 503, 504].includes(error.response.status))
  );
}

function reportAxiosTransportFailure(error: unknown) {
  if (isApiFailoverEnabled && axios.isAxiosError(error) && isApiTransportFailure(error)) {
    const origin = error.config?.baseURL ?? new URL(error.config?.url ?? "", window.location.origin).origin;
    reportApiTransportFailure(origin);
  }
}

function getTokenFromCookie() {
  if (typeof document === "undefined") {
    return "";
  }

  const tokenCookie = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${AUTH_TOKEN_KEY}=`));

  if (!tokenCookie) {
    return "";
  }

  return decodeURIComponent(tokenCookie.split("=")[1] ?? "");
}

function getCookieValue(key: string) {
  if (typeof document === "undefined") {
    return "";
  }

  const cookie = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${key}=`));

  if (!cookie) {
    return "";
  }

  return decodeURIComponent(cookie.split("=")[1] ?? "");
}

function resolveTenantId() {
  const cookieTenantId = getCookieValue(TENANT_ID_KEY);

  if (!cookieTenantId) {
    return DEFAULT_ABP_TENANT_ID;
  }

  // "host" is used to represent null tenant (host context).
  if (cookieTenantId.toLowerCase() === "host") {
    return null;
  }

  return cookieTenantId;
}

export const AbpAuthHeader = () => {
  const tenantId = resolveTenantId();

  if (!tenantId) {
    return { headers: {} };
  }

  return {
    headers: {
      "Abp-TenantId": tenantId,
    },
  };
};

export function getAuthToken() {
  return getCookieValue(AUTH_TOKEN_KEY);
}

export function getAxiosInstance(): AxiosInstance {
  if (axiosInstance) {
    return axiosInstance;
  }

  axiosInstance = axios.create();

  axiosInstance.interceptors.request.use(async (config) => {
    config.baseURL = await getApiOrigin();
    const token = getTokenFromCookie();
    const tenantId = resolveTenantId();

    config.headers = config.headers ?? {};

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (tenantId) {
      config.headers["Abp-TenantId"] = tenantId;
    } else {
      delete config.headers["Abp-TenantId"];
    }

    return config;
  });
  if (isApiFailoverEnabled) {
    axiosInstance.interceptors.response.use(undefined, (error) => {
      reportAxiosTransportFailure(error);
      return Promise.reject(error);
    });
  }

  return axiosInstance;
}

export function setAuthToken(token: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${AUTH_TOKEN_KEY}=${encodeURIComponent(token)}; path=/; SameSite=Lax`;
  if (isApiFailoverEnabled) {
    document.cookie = `${SIGNED_OUT_KEY}=; Max-Age=0; path=/; SameSite=Lax`;
  }
}

export function removeAuthToken(explicitLogout = false) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${AUTH_TOKEN_KEY}=; Max-Age=0; path=/; SameSite=Lax`;
  if (isApiFailoverEnabled && explicitLogout) {
    document.cookie = `${SIGNED_OUT_KEY}=1; path=/; SameSite=Lax`;
  }
}

export function setAbpTenantId(tenantId: string | null) {
  if (typeof document === "undefined") {
    return;
  }

  const value = tenantId === null ? "host" : tenantId;
  document.cookie = `${TENANT_ID_KEY}=${encodeURIComponent(value)}; path=/; SameSite=Lax`;
}
