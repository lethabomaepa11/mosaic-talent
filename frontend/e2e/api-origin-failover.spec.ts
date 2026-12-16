import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

const primary = "https://api-oracle.mosaictalent.co.za";
const fallback = "https://api-mosaic-talent.onrender.com";
const healthPath = "/api/services/app/Account/IsTenantAvailable";
const tokenPath = "/api/TokenAuth/GetAccessToken";
const githubPath = "/api/TokenAuth/GitHubAuth";

test.skip(process.env.PLAYWRIGHT_API_FAILOVER !== "1", "Requires the failover-enabled Vercel preview");
test.use({ serviceWorkers: "block" });

test("uses Render during an Oracle outage and returns to Oracle after recovery", async ({ page }) => {
  test.setTimeout(125_000);
  let oracleDown = true;
  await page.clock.install();
  await page.route(primary + healthPath, (route) => {
    if (oracleDown) return route.abort("connectionrefused");
    return route.continue();
  });

  const fallbackToken = page.waitForResponse(fallback + tokenPath, { timeout: 100_000 });
  await page.goto("/login");
  expect((await fallbackToken).ok()).toBe(true);
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();

  oracleDown = false;
  for (let probe = 0; probe < 2; probe++) {
    const recovered = page.waitForResponse(primary + healthPath);
    await page.clock.runFor(15_100);
    expect((await recovered).ok()).toBe(true);
  }

  await page.route(primary + githubPath, (route) => route.fulfill({ status: 200, body: "Oracle selected" }));
  const oauth = page.waitForRequest(primary + githubPath);
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await oauth;
});

test("starts GitHub login at Render when Oracle is unavailable", async ({ page }) => {
  test.setTimeout(125_000);
  await page.route(primary + healthPath, (route) => route.abort("connectionrefused"));
  const response = page.waitForResponse(fallback + githubPath, { timeout: 100_000 });
  await page.route("https://github.com/login/oauth/authorize**", (route) => route.fulfill({ status: 200, body: "GitHub redirect received" }));
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  const redirect = await response;
  expect(redirect.status()).toBe(302);
  const location = new URL(redirect.headers().location);
  expect(location.hostname).toBe("github.com");
  expect(location.searchParams.get("redirect_uri")).toBe(fallback + "/api/TokenAuth/GitHubCallback");
});

test("signs in to Render with a real account created on Oracle", async ({ page, request }) => {
  test.setTimeout(125_000);
  const id = randomUUID().replaceAll("-", "");
  const email = `api-failover-${id.slice(0, 16)}@example.invalid`;
  const password = `Aa1!${id.slice(0, 22)}`;
  const signup = await request.post(primary + "/api/services/app/Account/Register", {
    headers: { "Abp-TenantId": "1" },
    data: { fullName: "Failover Verification", emailAddress: email, password },
  });
  expect(signup.ok()).toBe(true);
  expect((await signup.json()).result.canLogin).toBe(true);

  await page.route(primary + healthPath, (route) => route.abort("connectionrefused"));
  const auth = page.waitForResponse(fallback + "/api/TokenAuth/Authenticate", { timeout: 100_000 });
  await page.goto("/login");
  await page.getByLabel("Email or Username").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  expect((await auth).ok()).toBe(true);
  await expect(page).toHaveURL(/\/(app|onboarding)(\/|$)/, { timeout: 30_000 });

  const session = page.waitForResponse(fallback + "/api/services/app/Session/GetCurrentLoginInformations", { timeout: 40_000 });
  await page.reload();
  expect((await session).ok()).toBe(true);
  expect((await (await session).json()).result.user.id).toBeGreaterThan(0);
});
