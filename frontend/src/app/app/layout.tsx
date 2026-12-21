"use client";

import { PropsWithChildren, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button } from "antd";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { AppSidebar } from "@/components/app-sidebar";
import { MobileDeveloperNav } from "@/components/mobile-developer-nav";
import { useAuthState } from "@/providers/auth-provider";
import { useDeveloperAction } from "@/providers/developer-provider";
import { useTenantResolutionState } from "@/providers/tenant-provider";
import { getAuthToken } from "@/utils/axiosInstance";
import { OnboardingGuard } from "./OnboardingGuard";
import { useStyles } from "./style";
import { WorkspaceProviders } from "./WorkspaceProviders";

const DeveloperLayout = ({ children }: PropsWithChildren) => {
  const router = useRouter();
  const { styles } = useStyles();
  const { isAuthenticated, isPending, isSessionRestored } = useAuthState();
  const { tenancyName } = useTenantResolutionState();
  const { fetchCurrentUser } = useDeveloperAction();
  const hasToken = Boolean(getAuthToken());
  const hasOAuthBootstrap =
    typeof window !== "undefined" &&
    window.location.hash.includes("oauthAccessToken=");
  const isCompanyTenant = Boolean(tenancyName);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (isSessionRestored && !isAuthenticated && !hasToken && !hasOAuthBootstrap && !isPending) {
      router.push("/login");
    }
  }, [hasOAuthBootstrap, hasToken, isAuthenticated, isPending, isSessionRestored, router]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    if (!isCompanyTenant) void fetchCurrentUser();
  }, [isAuthenticated, isCompanyTenant]);

  if (!isAuthenticated) {
    return (
      <div className={styles.loadingState}>
        Restoring your session...
      </div>
    );
  }
  if (isCompanyTenant) {
    return <div className={styles.loadingState}><Alert title="The learner workspace has moved" description="Continue on the main Mosaic Talent site to explore projects and develop your career."
      action={<Link href="https://mosaictalent.co.za"><Button type="primary">Open Mosaic Talent</Button></Link>} /></div>;
  }

  return (
    <div className={styles.shell}>
      <div className={styles.desktopSidebar}>
        <AppSidebar collapsed={isSidebarCollapsed} onCollapseToggle={() => setIsSidebarCollapsed((value) => !value)} />
      </div>
      <div className={styles.main}>
        <AppHeader />
        <main className={styles.content}><OnboardingGuard>{children}</OnboardingGuard></main>
        <MobileDeveloperNav />
      </div>
    </div>
  );
};

const AppLayout = ({ children }: PropsWithChildren) => <WorkspaceProviders><DeveloperLayout>{children}</DeveloperLayout></WorkspaceProviders>;
export default AppLayout;
