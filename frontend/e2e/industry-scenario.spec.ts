import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";

test("launches a private planning scenario and advances its persisted lifecycle", async ({ page }) => {
  await setupBuildJourney(page);
  const scenario = {
    key: "ai-scenario-1", title: "Enterprise service rollout", brief: "Teams need to coordinate a complex service rollout.",
    stakeholderFacts: ["Operations requires uninterrupted service.", "Finance needs auditable changes.", "Support needs a clear escalation path."],
    expectedOutcomes: ["Document rollout risks and ownership.", "Define measurable readiness criteria.", "Test the recovery process."],
    roleSlots: ["Business Analyst", "Software Developer", "QA Tester"],
    starterTasks: [
      { title: "Map rollout needs", description: "Document constraints and owners.", acceptanceCriteria: "Risks and owners are reviewed.", professionalRole: 1 },
      { title: "Implement rollout controls", description: "Build the approved release safeguards.", acceptanceCriteria: "The release can be paused and resumed.", professionalRole: 2 },
      { title: "Verify recovery behavior", description: "Test rollback and recovery paths.", acceptanceCriteria: "Recovery checks pass and are documented.", professionalRole: 3 },
    ],
  };
  const project = { ...teamBuilds[0].project, id: "inventory", title: scenario.title, isPublic: false, members: [{ id: "dev-99", name: "Owner", role: "lead" }], tasks: [] };
  let phase = 0;
  const envelope = () => ({ ...teamBuilds[0], project, isMember: true, canManage: true, currentDeveloperId: "dev-99", industryScenario: { scenario, planningOnly: true, phase } });
  await page.route("**/api/services/app/BuildJourney/GetIndustryScenarios", route => route.fulfill(jsonOk([scenario])));
  let generation = 0;
  await page.route("**/api/services/app/BuildJourney/GenerateIndustryScenario", route => {
    const input = route.request().postDataJSON();
    expect(input.context).toBe("Fintech loan approvals");
    generation++;
    if (generation > 1) {
      expect(input.previousScenario.title).toBe(scenario.title);
      expect(input.refinement).toBe("Add auditing");
      if (generation === 2) return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { message: "AI service unavailable." } }) });
    }
    return route.fulfill(jsonOk(scenario));
  });
  await page.route("**/api/services/app/BuildJourney/StartIndustryScenario", route => {
    expect(route.request().postDataJSON()).toEqual({ scenarioKey: scenario.key, scenario, solo: true, planningOnly: true, isPublic: false, professionalRole: 1, admissionPolicy: 2 });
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
  await dialog.getByRole("textbox", { name: "What enterprise would you like to model? (optional)" }).fill("Fintech loan approvals");
  await dialog.getByRole("button", { name: "Generate scenario" }).click();
  await expect(dialog.getByText(scenario.title)).toBeVisible();
  await dialog.getByRole("textbox", { name: "Refine this draft" }).fill("Add auditing");
  await dialog.getByRole("button", { name: "Refine scenario" }).click();
  await expect(dialog.getByText("Your previous draft remains available.")).toBeVisible();
  await expect(dialog.getByText(scenario.title)).toBeVisible();
  await dialog.getByRole("button", { name: "Refine scenario" }).click();
  await expect(dialog.getByText("Your previous draft remains available.")).not.toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Refine this draft" })).toHaveValue("");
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
  await expect(progress.getByText("Finance needs auditable changes.")).toBeVisible();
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
