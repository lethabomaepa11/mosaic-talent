import { expect, test } from "@playwright/test";
import { jsonOk, setupProjectCreation, waitForWorkspaceReady } from "./project-create-fixture";

test.beforeEach(setupProjectCreation);

for (const [mode, label] of [
  ["solo", "Solo project"],
  ["group", "Group project"],
  ["repair", "Repository repair challenge"],
] as const) {
  test(`${label} drafts editable tasks and saves reviewed acceptance tests`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 900 });
    let generatedInput: { mode?: string } | undefined;
    let savedInput: { starterTasks?: Array<{ acceptanceCriteria: string }>; isPublic?: boolean } | undefined;
    await page.route("**/api/services/app/DeveloperProject/AiGenerateProjectSpec", async route => {
      generatedInput = route.request().postDataJSON();
      await route.fulfill(jsonOk({
        title: "Inventory project",
        problemStatement: "The saved filter resets unexpectedly.",
        descriptionMarkdown: "Create the inventory filter.",
        difficulty: "beginner",
        estimatedHoursPerWeek: 4,
        firstOutcome: "The filter can be reviewed.",
        skills: ["JavaScript"],
        starterTasks: [
          { title: "Restore saved filters", description: "Reproduce and fix the reset.", acceptanceCriteria: "Restores open and closed." },
          { title: "Review regression cases", description: "Cover error and empty values.", acceptanceCriteria: "Missing data defaults to all." },
        ],
      }));
    });
    await page.route("**/api/services/app/BuildJourney/CreateBuild", async route => {
      savedInput = route.request().postDataJSON();
      await route.fulfill(jsonOk({ project: { id: "generated-project", title: "Inventory project" } }));
    });

    await page.goto("/app/projects/create");
    await waitForWorkspaceReady(page);
    await page.getByRole("button", { name: "Generate with AI", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Generate a project with AI" })).toBeVisible();
    await page.getByLabel("Project format").click();
    await page.getByRole("option", { name: label, exact: true }).click();
    await page.getByLabel("Context for AI draft").fill("A beginner inventory app");
    await page.getByRole("button", { name: "Generate Project", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Generate a project with AI" })).not.toBeVisible();
    await expect(page.getByLabel("Problem statement")).toHaveValue("The saved filter resets unexpectedly.");
    expect(generatedInput?.mode).toBe(mode);

    if (mode === "repair") {
      await expect(page.getByLabel("Description", { exact: true })).toHaveValue(/acceptance\.mjs/);
    }
    const task = page.getByRole("region", { name: "Starter task 1" });
    await task.getByLabel("Acceptance tests").fill("Restores the selected filter after refresh.");

    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }

    await page.getByRole("main").getByRole("button", { name: "Create project", exact: true }).click();
    await expect.poll(() => savedInput?.starterTasks?.length).toBe(2);
    expect(savedInput?.starterTasks?.[0].acceptanceCriteria).toBe("Restores the selected filter after refresh.");
    expect(savedInput?.isPublic).toBe(false);
  });
}
