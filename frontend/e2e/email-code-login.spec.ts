import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("email code sign-in supports invalid codes and uses the normal session", async ({ page }) => {
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/TokenAuth/GetAccessToken")) return route.fulfill({ json: { result: "" } });
    if (path.endsWith("/TokenAuth/RequestEmailCode")) {
      expect(route.request().postDataJSON()).toEqual({ email: "tester@example.com" });
      return route.fulfill({ json: { result: null } });
    }
    if (path.endsWith("/TokenAuth/VerifyEmailCode")) {
      const input = route.request().postDataJSON();
      expect(input.email).toBe("tester@example.com");
      return input.code === "654321"
        ? route.fulfill({ json: { result: { accessToken: "email-code-test-token", userId: 99, expireInSeconds: 3600 } } })
        : route.fulfill({ status: 401, json: { error: { message: "Invalid code" } } });
    }
    if (path.endsWith("/Session/GetCurrentLoginInformations")) return route.fulfill({ json: { result: { user: { id: 99, name: "Tester" } } } });
    if (path.endsWith("/DeveloperOnboarding/GetMyProfile")) return route.fulfill({ json: { result: { userId: 99, hasCompletedOnboarding: true, skills: [], goals: [] } } });
    return route.fulfill({ json: { result: [] } });
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/login");
  await page.getByText("Email code", { exact: true }).click();
  await page.getByLabel("Email address").fill("tester@example.com");
  await page.getByRole("button", { name: "Send email code" }).click();
  await expect(page.getByLabel("Sign-in code")).toBeVisible();
  await expect(page.getByRole("button", { name: /Resend in/ })).toBeDisabled();
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByLabel("Sign-in code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "The code could not be verified" })).toBeVisible();
  await page.getByLabel("Sign-in code").fill("654321");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await expect.poll(async () => (await page.context().cookies()).some(cookie => cookie.name === "mosaic-talent.access-token" && cookie.value === "email-code-test-token")).toBe(true);
});
