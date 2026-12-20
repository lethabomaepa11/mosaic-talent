"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { Button, Divider, Input } from "antd";
import { useAuthAction, useAuthState } from "@/providers/auth-provider";
import { useAppearanceAction, useAppearanceState } from "@/providers/appearance-provider";
import { useTenantResolutionState } from "@/providers/tenant-provider";
import { toast } from "@/components/providers";
import { useStyles } from "./style";
import { GithubOutlined } from "@ant-design/icons";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { styles } = useStyles();
  const { mode } = useAppearanceState();
  const { toggleMode } = useAppearanceAction();
  const { login, getGithubLoginUrl } = useAuthAction();
  const { isAuthenticated, isError, loginTimedOut } = useAuthState();
  const {
    isResolved,
    isPending: isTenantPending,
    isError: isTenantError,
    tenancyName,
    companyName,
    companyLogoUrl,
    websiteUrl,
  } = useTenantResolutionState();
  const isCompanyTenant = Boolean(tenancyName);
  const defaultLogoSrc =
    mode === "light" ? "/text-logo-light.svg" : "/text-logo.svg";

  const handleLogin = async () => {
    if (isLoading) return;
    if (!email || !password) {
      toast.error("Missing credentials", "Enter email/username and password.");
      return;
    }

    if (!isResolved || (isTenantError && tenancyName)) {
      toast.error(
        "Tenant not ready",
        "Tenant context is not available for login.",
      );
      return;
    }

    setIsLoading(true);

    try {
      await login(email, password);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await handleLogin();
  };

  const handleGitHubLogin = async () => {
    try {
      const url = await getGithubLoginUrl();
      if (url) {
        window.location.href = url;
        return;
      }
    } catch {
      toast.error(
        "GitHub sign-in is unavailable",
        "The API could not be reached. Try again shortly.",
      );
      return;
    }

    toast.error("GitHub sign-in is unavailable", "The API address is missing.");
  };

  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname;
    } catch {
      return new URL(`https://${url}`).hostname;
    }
  };

  return (
    <div className={styles.page}>
      <motion.div
        className={styles.shell}
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className={styles.topRow}>
          <span className={styles.productName}>mosaic.talent</span>
          <Button
            type="text"
            onClick={toggleMode}
            icon={mode === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {mode === "dark" ? "Light mode" : "Dark mode"}
          </Button>
        </div>
        <div className={styles.logoWrap}>
          {companyLogoUrl ? (
            <img
              src={companyLogoUrl}
              alt={`${companyName || tenancyName} logo`}
              className={styles.companyLogo}
            />
          ) : (
            <div className={styles.logoRow}>
              <Image
                src={defaultLogoSrc}
                alt="mosaic.talent"
                width={168}
                height={32}
                className={styles.logoImage}
                fetchPriority="high"
              />
            </div>
          )}

          {isCompanyTenant ? (
            <p className={styles.tenantLabel}>{companyName || tenancyName}</p>
          ) : null}
          <p className={styles.subtitle}>
            {companyName ? `Sign in to ${companyName}` : "Sign in to continue"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="email" className={styles.label}>
                Email or Username
              </label>
              <Input
                id="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={`thabo@${websiteUrl ? getDomain(websiteUrl) : "example.com"}`}
                className={styles.input}
                autoComplete="username"
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="password" className={styles.label}>
                Password
              </label>
              <Input.Password
                id="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className={styles.input}
                autoComplete="current-password"
              />
            </div>

            {isError ? (
              <div className={styles.statusError} role="alert">
                {loginTimedOut
                  ? "The server took too long to respond. Try signing in again."
                  : "Unable to sign in with those credentials."}
              </div>
            ) : null}

            {isAuthenticated ? (
              <div className={styles.statusSuccess}>
                Authenticated. Redirecting...
              </div>
            ) : null}

            <div className={styles.actions}>
              <Button
                type="primary"
                htmlType="submit"
                loading={isLoading || isTenantPending}
                icon={<ArrowRight size={16} />}
                iconPosition="end"
                disabled={!isResolved || (isTenantError && !!tenancyName)}
                block
              >
                Sign In
              </Button>

              {isLoading ? (
                <div className={styles.helper} role="status">
                  Signing in. The server may take a minute to start.
                </div>
              ) : null}
              {!isResolved || isTenantPending ? (
                <div className={styles.helper}>Resolving tenant context...</div>
              ) : null}
              {isTenantError && tenancyName ? (
                <div className={styles.statusError}>
                  Tenant &quot;{tenancyName}&quot; is unavailable for this
                  domain.
                </div>
              ) : null}
              {!tenancyName ? (
                <>
                  <Divider className={styles.divider}>or continue with</Divider>
                  <Button
                    onClick={handleGitHubLogin}
                    icon={<GithubOutlined />}
                    disabled={!isResolved || (isTenantError && !!tenancyName)}
                    block
                  >
                    Continue with GitHub
                  </Button>
                  <div className={styles.helper}>
                    Don&apos;t have an account?{" "}
                    <Link href="/signup">Create one</Link>
                  </div>
                </>
              ) : null}
            </div>
        </form>

        <p className={styles.footer}>
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </motion.div>
    </div>
  );
};

export default LoginPage;
