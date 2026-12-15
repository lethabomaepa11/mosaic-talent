import { expect, test } from "@playwright/test";

const adSenseUrl =
  "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8398532988276096";

test("public routes load one async AdSense script in the document head", async ({ page }) => {
  const requests: string[] = [];
  await page.route(adSenseUrl, async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ contentType: "application/javascript", body: "" });
  });

  for (const pathname of ["/", "/how-to", "/jobs"]) {
    const response = await page.goto(pathname);
    expect(response?.ok()).toBe(true);
    const script = page.locator(`head script[src="${adSenseUrl}"][async]`);
    await expect(script).toHaveCount(1);
    await expect(script).toHaveAttribute("crossorigin", "anonymous");
  }
  expect(requests).toEqual([adSenseUrl, adSenseUrl, adSenseUrl]);
});

test("authentication and workspace documents omit the AdSense script", async ({ request }) => {
  for (const pathname of ["/login", "/signup", "/company/signup", "/app", "/app/projects/my"]) {
    const response = await request.get(pathname);
    expect(response.ok()).toBe(true);
    expect(await response.text()).not.toContain(adSenseUrl);
  }
});
