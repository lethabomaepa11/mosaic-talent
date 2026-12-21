import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";

test("work items expose personal list, full details, visible edits, evidence and history", async ({ page }) => {
  await setupBuildJourney(page);
  const projectId = "react-project";
  let title = "Verify dashboard filters";
  let version = "first";
  const history = [{ id: "history-1", field: "Status", actorName: "QA Member", previousValue: "Todo", newValue: "InProgress", occurredAtUtc: "2026-12-20T10:00:00Z" }];
  const envelope = () => ({ ...teamBuilds[0], project: { ...teamBuilds[0].project,
    members: [{ id: "dev-99", name: "QA Member", role: "member", professionalRole: 3 }],
    tasks: [{ id: "item-1", title, description: "Check that filters match the acceptance criteria.", status: "in-progress", assignedMemberId: "dev-99" }, { id: "item-2", title: "Unassigned report", status: "todo" }] },
    currentDeveloperId: "dev-99", isMember: true, canManage: false, taskDetails: [{ id: "item-1", professionalRole: 3, acceptanceCriteria: "All filters pass", isStarterTask: false }] });
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk(envelope())));
  await page.route("**/api/services/app/BuildJourney/GetWorkItemDetails?*", route => route.fulfill(jsonOk({
    id: "item-1", version, canEdit: true, createdAt: "2026-12-19T10:00:00Z", history,
    evidence: [{ id: "evidence-1", title: "Test plan", evidenceUrl: "https://example.com/test-plan", authorName: "QA Member", createdAt: "2026-12-20T10:00:00Z" }],
  })));
  await page.route("**/api/services/app/BuildJourney/UpdateWorkItem", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ projectId, workItemId: "item-1", expectedVersion: version, title: "Verify all dashboard filters" });
    history.unshift({ id: "history-2", field: "Title", actorName: "QA Member", previousValue: title, newValue: input.title, occurredAtUtc: "2026-12-20T12:00:00Z" });
    title = input.title; version = "second";
    return route.fulfill(jsonOk(envelope()));
  });
  await page.goto(`/app/build/${projectId}?tab=board`);
  await expect(page.getByRole("button", { name: "Add work item", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "My work items", exact: true }).click();
  await page.getByText("List", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Verify dashboard filters" })).toBeVisible();
  await expect(page.getByText("Unassigned report", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Open item", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Verify dashboard filters" });
  await expect(drawer.getByText("All filters pass")).toBeVisible();
  await drawer.getByRole("tab", { name: "History", exact: true }).click();
  await expect(drawer.getByText("Previous: Todo")).toBeVisible();
  await expect(drawer.getByText("New: InProgress")).toBeVisible();
  await drawer.getByRole("tab", { name: "Evidence", exact: true }).click();
  await expect(drawer.getByRole("link", { name: "Test plan" })).toBeVisible();
  await drawer.getByRole("button", { name: "Edit details" }).click();
  await drawer.getByRole("textbox", { name: "Title", exact: true }).fill("Verify all dashboard filters");
  await drawer.getByRole("button", { name: "Save changes" }).click();
  const updated = page.getByRole("dialog", { name: "Verify all dashboard filters" });
  await expect(updated).toBeVisible();
  await updated.getByRole("tab", { name: "History", exact: true }).click();
  await expect(updated.getByText("New: Verify all dashboard filters")).toBeVisible();
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(updated.getByRole("button", { name: "Edit details" })).toBeVisible();
  }
  await updated.getByRole("button", { name: "Close" }).click();
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.getByRole("combobox", { name: "Project section" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Overview", exact: true })).not.toBeVisible();
  await page.getByRole("combobox", { name: "Project section" }).click();
  await page.getByRole("option", { name: "Overview", exact: true }).click();
  await expect(page).toHaveURL(/tab=overview/);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.getByRole("tab", { name: "Overview", exact: true })).toHaveAttribute("aria-selected", "true");
});
