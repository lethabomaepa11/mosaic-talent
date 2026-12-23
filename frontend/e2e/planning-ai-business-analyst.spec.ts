import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";
import type { PlanningAiMessage, PlanningRevision } from "@/providers/build-provider/planning";

test("AI BA preserves failed questions and explicitly reviews a proposal on mobile and desktop", async ({ page }) => {
  await setupBuildJourney(page);
  const projectId = "react-project";
  const createdAt = "2026-12-23T09:00:00Z";
  const messages: PlanningAiMessage[] = [];
  const revisions: PlanningRevision[] = [];
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk({
    ...teamBuilds[0], isMember: true, canManage: true, currentDeveloperId: "dev-99",
  })));
  await page.route("**/api/services/app/ProjectPlanning/GetWorkspace?*", route => route.fulfill(jsonOk({
    canContribute: true, aiBusinessAnalystAvailable: true, aiMessages: messages, questions: [], revisions,
  })));
  await page.route("**/api/services/app/ProjectProgress/GetProjectProgressEntries?*", route => route.fulfill(jsonOk([])));
  await page.route("**/api/services/app/ProjectPlanning/AskAiBusinessAnalyst", route => {
    const input = route.request().postDataJSON();
    expect(input.projectId).toBe(projectId);
    const failed = !messages.length;
    const message = { id: input.requestId, question: input.question, createdAt, failed,
      reply: failed ? undefined : "The scenario requires auditable adjustments.",
      provider: failed ? undefined : "Groq",
      proposedRequirements: failed ? undefined : "Store the reason for each adjustment.",
      proposedAcceptanceTests: failed ? undefined : "Verify the reason appears in the ledger." };
    messages.push(message);
    return route.fulfill(jsonOk(message));
  });
  await page.route("**/api/services/app/ProjectPlanning/SubmitRevision", route => {
    const input = route.request().postDataJSON();
    expect(input.sourceAiMessageId).toBe(messages[1].id);
    const revision = { ...input, id: input.requestId, planId: input.requestId, revisionNumber: 1,
      authorDeveloperId: "dev-99", progressEntryId: "entry-1", createdAt };
    revisions.push(revision);
    return route.fulfill(jsonOk(revision));
  });
  await page.setViewportSize({ width: 360, height: 850 });
  await page.goto(`/app/build/${projectId}?tab=planning`);
  const section = page.getByRole("region", { name: "AI Business Analyst" });
  await section.getByRole("textbox").fill("What must a stock adjustment include?");
  await section.getByRole("button", { name: "Send question" }).click();
  await expect(section.getByText("No response received")).toBeVisible();
  await section.getByRole("button", { name: "Retry" }).click();
  await expect(section.getByText("The scenario requires auditable adjustments.")).toBeVisible();
  expect(revisions).toHaveLength(0);
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(section.getByRole("button", { name: "Review proposal in plan" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  await section.getByRole("button", { name: "Review proposal in plan" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("textbox", { name: "Requirements *" })).toHaveValue("Store the reason for each adjustment.");
  await dialog.getByRole("textbox", { name: "Plan title *" }).fill("Inventory adjustments");
  await dialog.getByRole("textbox", { name: "Reflection *" }).fill("Confirm who approves adjustments.");
  await dialog.getByRole("button", { name: "Submit plan" }).click();
  await expect(page.getByText("AI BA proposal reviewed by author")).toBeVisible();
  await page.reload();
  await expect(section.getByText("No response received")).toBeVisible();
  await expect(section.getByText("AI Business Analyst · Groq")).toBeVisible();
});
