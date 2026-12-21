import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";

test("legacy discovery redirects to Explore", async ({ page }) => {
  await setupBuildJourney(page);
  await page.goto("/app/projects/open");
  await expect(page).toHaveURL(/\/app\/explore$/);
  await expect(page.getByRole("tab", { name: "Browse" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: "AI Match Me" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Swipe" })).toBeVisible();
});

test("AI Match Me recommends projects without joining a team", async ({ page }) => {
  await setupBuildJourney(page);
  const best = { ...teamBuilds[0].project, matchScore: 90, matchInsight: "Fits your React experience and 4h availability." };
  await page.route("**/api/services/app/DeveloperProject/GetOpenProjects", route =>
    route.fulfill(jsonOk([best, teamBuilds[1].project])));
  await page.route("**/api/services/app/DeveloperProject/AiMatchProject", route => route.fulfill(jsonOk(best)));
  let joinCount = 0;
  await page.route("**/api/services/app/DeveloperProject/JoinProject", route => {
    joinCount++;
    return route.fulfill(jsonOk({}));
  });
  await page.goto("/app/explore");
  await page.getByRole("tab", { name: "AI Match Me" }).click();
  const match = page.getByTestId("project-match").first();
  await expect(match.getByText("React Dashboard")).toBeVisible();
  await expect(match.getByText(best.matchInsight)).toBeVisible();
  await expect(match.getByRole("link", { name: "Compare details" })).toHaveAttribute("href", "/app/build/react-project?tab=overview");
  expect(joinCount).toBe(0);
});

test("Swipe advances cards without joining and supports review and restart", async ({ page }) => {
  await setupBuildJourney(page);
  await page.goto("/app/explore");
  await page.getByRole("tab", { name: "Swipe" }).click();
  const swipe = page.getByRole("region", { name: "Swipe through projects" });
  await expect(swipe.getByText("React Dashboard")).toBeVisible();
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  const card = swipe.getByTestId("build-card");
  const rect = await card.boundingBox();
  if (!rect) throw new Error("Swipe card is not visible");
  await page.mouse.move(rect.x + rect.width - 30, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width - 180, rect.y + rect.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(swipe.getByText("Python API")).toBeVisible();
  await swipe.getByRole("button", { name: "Skip project" }).click();
  await expect(page.getByText("You've seen all the available projects.")).toBeVisible();
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(swipe.getByText("React Dashboard")).toBeVisible();
  await swipe.getByRole("button", { name: "Review project" }).click();
  await expect(page).toHaveURL(/\/app\/build\/react-project\?tab=overview/);
});

test("Ideas is reachable from Explore and the primary destinations remain consistent", async ({page}) => {
  await setupBuildJourney(page);
  await page.setViewportSize({width:360,height:800});
  await page.goto("/app/explore");
  const mobile = page.getByRole("navigation", {name:"Workspace mobile navigation"});
  for (const name of ["Home","Explore","Projects","Profile"]) {
    await expect(mobile.getByRole("link", {name,exact:true})).toBeInViewport();
  }
  await expect(mobile.getByRole("link",{name:"Ideas",exact:true})).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("link",{name:"Ideas",exact:true})).toBeInViewport();
  await page.getByRole("main").getByRole("link",{name:"Ideas",exact:true}).click();
  await expect(page).toHaveURL(/\/app\/ideator$/);
  await expect(mobile.getByRole("link",{name:"Explore",exact:true})).toHaveAttribute("aria-current","page");
  await page.setViewportSize({width:1280,height:800});
  const sidebar = page.getByRole("complementary",{name:"Workspace navigation"});
  for (const name of ["Home","Explore","Projects","Profile"]) {
    await expect(sidebar.getByRole("link",{name,exact:true})).toBeVisible();
  }
});
