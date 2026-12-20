import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";

test("launches a private planning scenario and advances its persisted lifecycle", async ({ page }) => {
  await setupBuildJourney(page);
  const scenario = { key: "retail-inventory-v1", title: "Retail inventory management", brief: "Stores disagree about stock.", stakeholderFacts: ["Finance needs an audit trail."], expectedOutcomes: ["Design a stock model."], roleSlots: ["Business Analyst", "Software Developer", "QA Tester"] };
  const project = { ...teamBuilds[0].project, id: "inventory", title: scenario.title, isPublic: false, members: [{ id: "dev-99", name: "Owner", role: "lead" }], tasks: [] };
  let phase = 0;
  const envelope = () => ({ ...teamBuilds[0], project, isMember: true, canManage: true, currentDeveloperId: "dev-99", industryScenario: { scenario, planningOnly: true, phase } });
  await page.route("**/api/services/app/BuildJourney/GetIndustryScenarios", route => route.fulfill(jsonOk([scenario])));
  await page.route("**/api/services/app/BuildJourney/StartIndustryScenario", route => {
    expect(route.request().postDataJSON()).toEqual({ scenarioKey: scenario.key, solo: true, planningOnly: true, isPublic: false, professionalRole: 1, admissionPolicy: 2 });
    return route.fulfill(jsonOk(envelope()));
  });
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk(envelope())));
  await page.route("**/api/services/app/BuildJourney/AdvanceIndustryScenario", route => {
    expect(route.request().postDataJSON()).toEqual({ projectId: project.id, expectedPhase: phase });
    phase = phase === 0 ? 1 : 3;
    return route.fulfill(jsonOk(envelope()));
  });
  await page.goto("/app/projects/create");
  await page.getByRole("button", { name: "Start industry scenario" }).click();
  const dialog = page.getByRole("dialog", { name: "Practice an enterprise scenario" });
  await expect(dialog.getByText(scenario.title)).toBeVisible();
  await dialog.getByRole("combobox", { name: "Your professional role" }).click();
  await page.getByRole("option", { name: "Business Analyst", exact: true }).click();
  await expect(page.getByRole("listbox")).not.toBeVisible();
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await dialog.getByRole("button", { name: "Launch scenario" }).click();
  await expect(page).toHaveURL(/\/app\/build\/inventory\?tab=overview/);
  const progress = page.getByRole("region", { name: "Industry scenario progress" });
  await expect(progress.getByText("Finance needs an audit trail.")).toBeVisible();
  await expect(progress.getByText("Delivery", { exact: true })).toHaveCount(0);
  await progress.getByRole("button", { name: "Advance to planning" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "OK" }).click();
  await expect(progress.getByRole("button", { name: "Advance to review" })).toBeVisible();
  await progress.getByRole("button", { name: "Advance to review" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "OK" }).click();
  await expect(progress.getByRole("button", { name: "Complete scenario" })).toBeDisabled();
  await page.reload();
  await expect(progress.locator('[aria-current="step"]')).toHaveText("Review");
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
