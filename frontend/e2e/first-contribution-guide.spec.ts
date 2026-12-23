import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";

test("the getting started guide resumes and advances only after real evidence", async ({ page }) => {
  await setupBuildJourney(page);
  let stage = 0;
  const profile = { userId: 99, hasCompletedOnboarding: true, githubUsername: "", studyLevel: 1, skills: [], goals: [], careerAspiration: 1 };
  const build = {
    ...teamBuilds[0], isMember: true, currentDeveloperId: "dev-99", canManage: true,
    project: { ...teamBuilds[0].project, members: [{ id: "dev-99", name: "BA Learner", role: "lead", professionalRole: 1 }] },
  };
  await page.route("**/api/services/app/BuildJourney/GetHome", route => route.fulfill(jsonOk({
    profile, developerId: "dev-99", myProjects: stage > 0 ? [build] : [], openProjects: [],
    firstContributionAtUtc: stage === 2 ? "2026-12-23T12:00:00Z" : null,
  })));
  await page.setViewportSize({ width: 360, height: 850 });
  await page.goto("/app");
  const guide = page.getByRole("region", { name: "Your first contribution" });
  await expect(guide.getByText("1 of 4 steps complete")).toBeVisible();
  await expect(guide.getByRole("link", { name: "Explore projects" })).toHaveAttribute("href", "/app/explore");
  await guide.getByRole("button", { name: "Dismiss guide" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Resume getting started guide" }).click();
  await expect(guide).toBeVisible();
  stage = 1;
  await page.reload();
  await expect(guide.getByText("3 of 4 steps complete")).toBeVisible();
  await expect(guide.getByRole("link", { name: "Open planning" })).toHaveAttribute("href", "/app/build/react-project?tab=planning");
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  stage = 2;
  await page.reload();
  await expect(guide.getByText("Your first contribution is recorded")).toBeVisible();
  await expect(guide.getByText("Guide completed")).toBeVisible();
});
