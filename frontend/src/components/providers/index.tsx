"use client";

import { startApiOriginMonitoring } from "@/utils/api-origin";

import { PropsWithChildren, Suspense, useEffect } from "react";
import { AuthProvider } from "@/providers/auth-provider";
import {
  AppearanceProvider,
  useAppearanceAction,
} from "@/providers/appearance-provider";
import { DeveloperProvider } from "@/providers/developer-provider";
import { SupportProvider } from "@/providers/support-provider";
import { SupportLauncher } from "@/components/support/SupportLauncher";
import {
  TenantResolutionProvider,
  useTenantResolutionAction,
} from "@/providers/tenant-provider";
import { AntdProvider } from "./antd-provider";
import { AntdToastViewport } from "./antd-toast";
import { AccountBoundary } from "./AccountBoundary";
import { ProgressProvider } from "@bprogress/next/app";

export { toast } from "./antd-toast";

const AppProgressProvider = ({ children }: PropsWithChildren) => {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) {
    return <>{children}</>;
  }

  return (
    <ProgressProvider
      height="3px"
      color="#D4AF37"
      options={{ showSpinner: false }}
      shallowRouting
    >
      {children}
    </ProgressProvider>
  );
};

const TenantBootstrap = ({ children }: PropsWithChildren) => {
  const { resolveTenant } = useTenantResolutionAction();

  useEffect(() => {
    resolveTenant();
  }, []);

  return <>{children}</>;
};

const AppearanceBootstrap = ({ children }: PropsWithChildren) => {
  const { hydrateMode } = useAppearanceAction();

  useEffect(() => {
    hydrateMode();
  }, []);

  return <>{children}</>;
};

export const AppProviders = ({ children }: PropsWithChildren) => {
  useEffect(startApiOriginMonitoring, []);

  return (
    <TenantResolutionProvider>
      <TenantBootstrap>
        <AuthProvider>
          <AppearanceProvider>
            <AppearanceBootstrap>
              <AccountBoundary>
                <DeveloperProvider>
                  <SupportProvider>
                    <Suspense fallback={null}><AppProgressProvider /></Suspense>
                    <AntdProvider>
                      <AntdToastViewport />
                      {children}
                      <Suspense fallback={null}><SupportLauncher /></Suspense>
                    </AntdProvider>
                  </SupportProvider>
                </DeveloperProvider>
              </AccountBoundary>
            </AppearanceBootstrap>
          </AppearanceProvider>
        </AuthProvider>
      </TenantBootstrap>
    </TenantResolutionProvider>
  );
};
