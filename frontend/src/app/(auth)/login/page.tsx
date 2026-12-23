"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { Button, Divider, Input, Segmented } from "antd";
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
  const [method, setMethod] = useState<"password" | "code">("password");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);

  const { styles } = useStyles();
  const { mode } = useAppearanceState();
  const { toggleMode } = useAppearanceAction();
  const { login, getGithubLoginUrl, requestEmailCode, verifyEmailCode } = useAuthAction();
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
    if (method === "password") await handleLogin();
    else if (sent) await handleCodeVerification();
    else await sendCode();
  };

  useEffect(() => {
    if (!resendSeconds) return;
    const timer = window.setTimeout(() => setResendSeconds(seconds => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  const sendCode = async () => {
    if (isLoading || resendSeconds || !isResolved || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
    setIsLoading(true); setCodeError("");
    try {
      await requestEmailCode(email.trim());
      setSent(true); setCode(""); setResendSeconds(60);
    } catch {
      setCodeError("Could not request a code. Please try again.");
    } finally { setIsLoading(false); }
  };

  const handleCodeVerification = async () => {
    if (isLoading || !/^\d{6}$/.test(code)) return;
    setIsLoading(true); setCodeError("");
    try { await verifyEmailCode(email.trim(), code); }
    catch (error) { setCodeError(error instanceof Error ? error.message : "Unable to verify the code."); }
    finally { setIsLoading(false); }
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
            <Segmented block options={[{ label: "Use password", value: "password" }, { label: "Email code", value: "code" }]}
              value={method} disabled={isLoading} onChange={value => { setMethod(value === "code" ? "code" : "password"); setCodeError(""); }} aria-label="Sign-in method" />
            <div className={styles.field}>
              <label htmlFor="email" className={styles.label}>
                {method === "code" ? "Email address" : "Email or Username"}
              </label>
              <Input
                id="email"
                value={email}
                onChange={(event) => { setEmail(event.target.value); setSent(false); setCode(""); setCodeError(""); }}
                placeholder={`thabo@${websiteUrl ? getDomain(websiteUrl) : "example.com"}`}
                className={styles.input}
                autoComplete={method === "code" ? "email" : "username"}
                type={method === "code" ? "email" : "text"}
                disabled={method === "code" && (sent || isLoading)}
              />
            </div>

            {method === "password" ? <div className={styles.field}>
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
            </div> : sent ? <div className={styles.field}>
              <p className={styles.helper} role="status">If an eligible account exists, a six-digit code was sent to your email. It expires in 10 minutes.</p>
              <label htmlFor="email-code" className={styles.label}>Sign-in code</label>
              <Input id="email-code" value={code} className={styles.input} autoComplete="one-time-code" inputMode="numeric" maxLength={6}
                onChange={event => setCode(event.target.value.replace(/\D/g, ""))} placeholder="000000" />
              <div className={styles.codeActions}>
                <Button type="link" disabled={isLoading || resendSeconds > 0} onClick={() => void sendCode()}>{resendSeconds ? `Resend in ${resendSeconds}s` : "Resend code"}</Button>
                <Button type="link" disabled={isLoading} onClick={() => { setSent(false); setCode(""); setCodeError(""); setResendSeconds(0); }}>Change email</Button>
              </div>
            </div> : <p className={styles.helper}>Sign in with a one-time code sent to your email.</p>}

            {method === "password" && isError ? (
              <div className={styles.statusError} role="alert">
                {loginTimedOut
                  ? "The server took too long to respond. Try signing in again."
                  : "Unable to sign in with those credentials."}
              </div>
            ) : null}
            {method === "code" && codeError && <div className={styles.statusError} role="alert">{codeError}</div>}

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
                disabled={!isResolved || (isTenantError && !!tenancyName) || (method === "code" && (sent ? code.length !== 6 : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())))}
                block
              >
                {method === "password" ? "Sign In" : sent ? "Verify and sign in" : "Send email code"}
              </Button>

              {isLoading ? (
                <div className={styles.helper} role="status">
                  {method === "code" && !sent ? "Requesting your code…" : "Signing in. The server may take a minute to start."}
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
