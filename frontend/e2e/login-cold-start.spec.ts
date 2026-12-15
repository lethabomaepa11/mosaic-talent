import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

for (const width of [360, 1280]) {
  test(`login remains usable during a slow session lookup at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    let finishSessionLookup!: () => void;
    const sessionLookup = new Promise<void>((resolve) => { finishSessionLookup = resolve; });
    let finishSignIn!: () => void;
    const signIn = new Promise<void>((resolve) => { finishSignIn = resolve; });

    await page.route("**/api/TokenAuth/GetAccessToken", async (route) => {
      await sessionLookup;
      await route.fulfill({ json: { result: "" } });
    });
    await page.route("**/api/TokenAuth/Authenticate", async (route) => {
      await signIn;
      await route.fulfill({ status: 401, json: { error: { message: "Invalid credentials" } } });
    });

    try {
      const restoreRequest = page.waitForRequest("**/api/TokenAuth/GetAccessToken");
      await page.goto("/login");
      await restoreRequest;
      await page.getByLabel("Email or Username").fill("tester@example.com");
      await page.getByLabel("Password", { exact: true }).fill("invalid-password");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.getByRole("button", { name: "Sign In", exact: true }).click();
      await expect(page.getByText("Signing in. The server may take a minute to start.")).toBeVisible();
      finishSignIn();
      await expect(page.getByRole("alert").filter({ hasText: "Unable to sign in" })).toBeVisible();
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByLabel("Email or Username")).toHaveValue("tester@example.com");
      await expect(page.getByRole("button", { name: "Sign In", exact: true })).toBeEnabled();
    } finally {
      finishSignIn();
      finishSessionLookup();
    }
  });
}
