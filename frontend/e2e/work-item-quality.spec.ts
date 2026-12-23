import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";
import type { AcceptanceTest, QualityWorkspace, TestRun } from "@/providers/build-provider/quality";

const projectId = "react-project";
const date = "2026-12-20T10:00:00Z";

test("QA records a reusable test result and opens a linked defect on mobile", async ({ page }) => {
  await setupBuildJourney(page);
  const tests: AcceptanceTest[] = [];
  const runs: TestRun[] = [];
  let defectId: string | undefined;
  const build = () => ({
    ...teamBuilds[0], isMember: true, canManage: false, currentDeveloperId: "dev-99",
    project: { ...teamBuilds[0].project, members: [{ id: "dev-99", name: "QA teammate", role: "member", professionalRole: 3 }],
      tasks: [{ id: "item-1", title: "Stock filter", status: "in-progress", assignedMemberId: "dev-99" },
        ...(defectId ? [{ id: defectId, title: "Stock filter ignored", status: "todo" }] : [])] },
    taskDetails: defectId ? [{ id: defectId, affectedWorkItemId: "item-1", defectState: 0, professionalRole: 2 }] : [],
  });
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk(build())));
  await page.route("**/api/services/app/WorkItemQuality/GetWorkspace?*", route => {
    const id = new URL(route.request().url()).searchParams.get("workItemId");
    const isDefect = id === defectId;
    const quality: QualityWorkspace = { version: "v1", canReportDefect: !isDefect, canDefineTest: !isDefect, canRunTests: true,
      canMarkReady: false, canRetest: false, acceptanceTests: isDefect ? [] : tests, testRuns: isDefect ? [] : runs,
      linkedDefects: !isDefect && defectId ? [{ id: defectId, title: "Stock filter ignored", state: 0 }] : [],
      defect: isDefect ? { affectedWorkItemId: "item-1", affectedTitle: "Stock filter", state: 0, reportedByDeveloperId: "dev-99",
        reproductionSteps: "Select the damaged-stock filter.", expectedResult: "Only damaged items should be shown.", actualResult: "The table shows all stock." } : null };
    return route.fulfill(jsonOk(quality));
  });
  await page.route("**/api/services/app/WorkItemQuality/DefineAcceptanceTest", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ projectId, workItemId: "item-1", title: "Filter damaged stock" });
    const test = { ...input, id: input.requestId, authorDeveloperId: "dev-99", createdAt: date };
    tests.push(test); return route.fulfill(jsonOk(test));
  });
  await page.route("**/api/services/app/WorkItemQuality/RecordTestRun", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ projectId, workItemId: "item-1", acceptanceTestId: tests[0].id, outcome: 1 });
    const run = { ...input, id: input.requestId, testerDeveloperId: "dev-99", progressEntryId: "evidence-1", isSelfVerification: true, executedAtUtc: date };
    runs.push(run); return route.fulfill(jsonOk(run));
  });
  await page.route("**/api/services/app/WorkItemQuality/ReportDefect", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ projectId, workItemId: "item-1", title: "Stock filter ignored", reproductionSteps: "Select the damaged-stock filter." });
    defectId = input.requestId; return route.fulfill(jsonOk(defectId));
  });

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/app/build/${projectId}?tab=board&task=item-1`);
  const drawer = page.getByRole("dialog", { name: "Stock filter" });
  await drawer.getByRole("button", { name: "Tests & defects" }).click();
  const quality = drawer.getByRole("region", { name: "Quality and test evidence" });
  await quality.getByRole("button", { name: "Add acceptance test" }).click();
  const testForm = page.getByRole("dialog", { name: "Define an acceptance test" });
  await testForm.getByRole("textbox", { name: "Title" }).fill("Filter damaged stock");
  await testForm.getByRole("textbox", { name: "Test steps" }).fill("Select the damaged-stock filter.");
  await testForm.getByRole("textbox", { name: "Expected result" }).fill("Only damaged items should be shown.");
  await testForm.getByRole("button", { name: "Add test" }).click();
  await quality.getByRole("button", { name: "Record test result" }).click();
  const run = page.getByRole("dialog", { name: "Record test result" });
  await run.getByRole("combobox", { name: "Outcome" }).click();
  await page.getByRole("option", { name: "Fail", exact: true }).click();
  await run.getByRole("textbox", { name: "Actual result" }).fill("The table shows all stock.");
  await run.getByRole("textbox", { name: "Evidence link (optional)" }).fill("https://example.com/test-proof");
  await run.getByRole("button", { name: "Save result" }).click();
  await expect(quality.getByText("Fail", { exact: true })).toBeVisible();
  await expect(quality.getByRole("link", { name: "View test evidence" })).toHaveAttribute("href", "https://example.com/test-proof");
  await quality.getByRole("button", { name: "Report defect" }).click();
  const report = page.getByRole("dialog", { name: "Report a defect" });
  await report.getByRole("textbox", { name: "Title" }).fill("Stock filter ignored");
  await report.getByRole("textbox", { name: "Reproduction steps" }).fill("Select the damaged-stock filter.");
  await report.getByRole("textbox", { name: "Expected result" }).fill("Only damaged items should be shown.");
  await report.getByRole("textbox", { name: "Actual result" }).fill("The table shows all stock.");
  await report.getByRole("button", { name: "Report defect" }).click();
  const defect = page.getByRole("dialog", { name: "Stock filter ignored" });
  await expect(defect.getByRole("region", { name: "Defect details" })).toBeVisible();
  await expect(defect.getByRole("button", { name: "Stock filter", exact: true })).toBeVisible();
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("a QA retest verifies a developer's fix and completes the defect", async ({ page }) => {
  await setupBuildJourney(page);
  let verified = false;
  const runs: TestRun[] = [];
  const build = () => ({ ...teamBuilds[0], isMember: true, currentDeveloperId: "dev-99",
    project: { ...teamBuilds[0].project, members: [{ id: "dev-99", name: "QA teammate", role: "member", professionalRole: 3 },
      { id: "dev-2", name: "Developer", role: "member", professionalRole: 2 }],
      tasks: [{ id: "bug-1", title: "Stock filter ignored", status: verified ? "done" : "in-progress", assignedMemberId: "dev-2", assignedMemberName: "Developer" },
        { id: "item-1", title: "Stock filter", status: "done" }] },
    taskDetails: [{ id: "bug-1", affectedWorkItemId: "item-1", defectState: verified ? 3 : 1, professionalRole: 2 }],
  });
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk(build())));
  await page.route("**/api/services/app/WorkItemQuality/GetWorkspace?*", route => route.fulfill(jsonOk({
    version: verified ? "verified" : "awaiting", canReportDefect: false, canDefineTest: false, canRunTests: true, canMarkReady: false, canRetest: !verified,
    acceptanceTests: [], testRuns: runs, linkedDefects: [], defect: { affectedWorkItemId: "item-1", affectedTitle: "Stock filter",
      state: verified ? 3 : 1, reproductionSteps: "Select damaged stock.", expectedResult: "Only damaged stock.", actualResult: "All stock." },
  })));
  await page.route("**/api/services/app/WorkItemQuality/RecordTestRun", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ projectId, workItemId: "bug-1", expectedVersion: "awaiting", outcome: 0 });
    expect(input.acceptanceTestId).toBeUndefined();
    verified = true;
    const result = { ...input, id: input.requestId, testerDeveloperId: "dev-99", progressEntryId: "evidence-2", isSelfVerification: false, executedAtUtc: date };
    runs.push(result); return route.fulfill(jsonOk(result));
  });
  await page.goto(`/app/build/${projectId}?tab=board&task=bug-1&quality=1`);
  const drawer = page.getByRole("dialog", { name: "Stock filter ignored" });
  await drawer.getByRole("button", { name: "Retest defect" }).click();
  const retest = page.getByRole("dialog", { name: "Retest defect" });
  await retest.getByRole("combobox", { name: "Outcome" }).click();
  await page.getByRole("option", { name: "Pass", exact: true }).click();
  await retest.getByRole("textbox", { name: "Actual result" }).fill("Only damaged stock is now visible.");
  await retest.getByRole("button", { name: "Save result" }).click();
  await expect(drawer.getByText("Defect · Verified", { exact: true })).toBeVisible();
  await expect(drawer.getByText("Done", { exact: true })).toBeVisible();
  await expect(drawer.getByText("Pass", { exact: true })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Retest defect" })).toHaveCount(0);
});

test("a developer marks the assigned defect ready without completing it", async ({ page }) => {
  await setupBuildJourney(page);
  let awaiting = false;
  const build = () => ({ ...teamBuilds[0], isMember: true, currentDeveloperId: "dev-99",
    project: { ...teamBuilds[0].project, members: [{ id: "dev-99", name: "Developer", role: "member", professionalRole: 2 }],
      tasks: [{ id: "bug-1", title: "Stock filter ignored", status: "in-progress", assignedMemberId: "dev-99" }] },
    taskDetails: [{ id: "bug-1", affectedWorkItemId: "item-1", defectState: awaiting ? 1 : 0, professionalRole: 2 }],
  });
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk(build())));
  await page.route("**/api/services/app/WorkItemQuality/GetWorkspace?*", route => route.fulfill(jsonOk({
    version: awaiting ? "waiting" : "reported", canReportDefect: false, canDefineTest: true, canRunTests: true, canMarkReady: !awaiting, canRetest: false,
    acceptanceTests: [], testRuns: [], linkedDefects: [], defect: { affectedWorkItemId: "item-1", affectedTitle: "Stock filter",
      state: awaiting ? 1 : 0, reproductionSteps: "Select damaged stock.", expectedResult: "Only damaged stock.", actualResult: "All stock." },
  })));
  await page.route("**/api/services/app/WorkItemQuality/MarkDefectReady", route => {
    expect(route.request().postDataJSON()).toMatchObject({ projectId, workItemId: "bug-1", expectedVersion: "reported" });
    awaiting = true; return route.fulfill(jsonOk(null));
  });
  await page.goto(`/app/build/${projectId}?tab=board&task=bug-1`);
  const drawer = page.getByRole("dialog", { name: "Stock filter ignored" });
  await drawer.getByRole("combobox", { name: "Work item status" }).click();
  await expect(page.getByRole("option", { name: "Done", exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await drawer.getByRole("button", { name: "Mark ready for retest" }).click();
  await expect(drawer.getByText("Defect · Awaiting retest", { exact: true })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Mark ready for retest" })).toHaveCount(0);
  await expect(drawer.getByRole("button", { name: "Retest defect" })).toHaveCount(0);
  await expect(drawer.getByText("In progress", { exact: true })).toBeVisible();
});
