import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";
import type { PlanningQuestion, PlanningRevision } from "@/providers/build-provider/planning";
import type { IProjectProgressEntry } from "@/providers/project-progress-provider/context";

const projectId = "react-project";
const date = "2026-12-20T10:00:00Z";

test("a BA clarifies requirements, submits and revises design evidence, and assigns work on mobile", async ({ page }) => {
  await setupBuildJourney(page);
  const questions: PlanningQuestion[] = [];
  const revisions: PlanningRevision[] = [];
  const entries: IProjectProgressEntry[] = [];
  let assignee: string | undefined;
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk({
    ...teamBuilds[0], isMember: true, canManage: false, canManageWorkItems: true, currentDeveloperId: "dev-99",
    project: { ...teamBuilds[0].project, members: [{ id: "dev-99", name: "Octo BA", role: "member", professionalRole: 1 },
      { id: "qa-1", name: "QA teammate", role: "member", professionalRole: 3 }],
      tasks: [{ id: "work-1", title: "Verify inventory", status: "todo", assignedMemberId: assignee, assignedMemberName: assignee ? "QA teammate" : undefined }] },
  })));
  await page.route("**/api/services/app/ProjectPlanning/GetWorkspace?*", route => route.fulfill(jsonOk({ canContribute: true, questions, revisions })));
  await page.route("**/api/services/app/ProjectPlanning/AskQuestion", route => {
    const input = route.request().postDataJSON();
    const question = { id: "q1", question: input.question, askedByDeveloperId: "dev-99", version: "initial", createdAt: date };
    questions.push(question); return route.fulfill(jsonOk(question));
  });
  await page.route("**/api/services/app/ProjectPlanning/AnswerQuestion", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ projectId, questionId: "q1", expectedVersion: "initial" });
    questions[0] = { ...questions[0], version: "answered", answeredByDeveloperId: "dev-99", answer: input.answer, answeredAtUtc: date };
    return route.fulfill(jsonOk(questions[0]));
  });
  await page.route("**/api/services/app/ProjectPlanning/SubmitRevision", route => {
    const input = route.request().postDataJSON();
    expect(input.projectId).toBe(projectId);
    expect(input.requestId).toMatch(/^[a-f\d-]{36}$/i);
    if (revisions.length) expect(input.previousRevisionId).toBe(revisions[0].id);
    const revision = { ...input, id: input.requestId, planId: revisions[0]?.planId ?? input.requestId,
      revisionNumber: revisions.length + 1, authorDeveloperId: "dev-99", progressEntryId: `entry-${revisions.length + 1}`, createdAt: date };
    revisions.unshift(revision);
    entries.push({ id: revision.progressEntryId, projectId, developerId: "dev-99", authorName: "Octo BA", title: revision.title,
      summary: revision.requirements, evidenceUrl: `https://example.com/plan/${revision.id}`, selfReview: revision.selfReview, createdAt: date, reviews: [] });
    return route.fulfill(jsonOk(revision));
  });
  await page.route("**/api/services/app/ProjectProgress/GetProjectProgressEntries?*", route => route.fulfill(jsonOk(entries)));
  await page.route("**/api/services/app/DeveloperProject/ReassignProjectTask", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ projectId, taskId: "work-1", assignedMemberId: "qa-1" });
    assignee = input.assignedMemberId; return route.fulfill(jsonOk({ id: "work-1", title: "Verify inventory", assignedMemberId: assignee }));
  });

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/app/build/${projectId}?tab=planning`);
  await expect(page.getByRole("combobox", { name: "Project section" })).toBeVisible();
  const planning = page.getByRole("region", { name: "Project planning" });
  await planning.getByRole("button", { name: "Ask question" }).click();
  await page.getByRole("textbox", { name: "Question" }).fill("How are damaged stock units counted?");
  await page.getByRole("dialog").getByRole("button", { name: "Ask question" }).click();
  await expect(planning.getByText("How are damaged stock units counted?")).toBeVisible();
  await planning.getByRole("button", { name: "Answer question" }).click();
  await page.getByRole("textbox", { name: "Answer" }).fill("Record a separate adjustment with the reason.");
  await page.getByRole("button", { name: "Save answer" }).click();
  await expect(planning.getByText("Record a separate adjustment with the reason.")).toBeVisible();

  await planning.getByRole("button", { name: "Submit new plan" }).click();
  const modal = page.getByRole("dialog", { name: "Submit a planning artifact" });
  await modal.getByRole("textbox", { name: "Plan title *" }).fill("Inventory plan");
  await modal.getByRole("textbox", { name: "Requirements *" }).fill("Record stock movements and damaged stock adjustments.");
  await modal.getByRole("textbox", { name: /Domain model/ }).fill("StockItem has many StockMovement records.");
  await modal.getByRole("textbox", { name: "Acceptance tests *" }).fill("Adjust the balance and verify all movements reconcile.");
  await modal.getByRole("textbox", { name: "Reflection *" }).fill("Confirm the adjustment rules with the warehouse manager.");
  await modal.getByRole("button", { name: "Submit plan" }).click();
  await expect(planning.getByRole("article", { name: "Plan version 1" })).toBeVisible();
  await planning.getByRole("button", { name: "Revise plan" }).click();
  const revision = page.getByRole("dialog", { name: "Revise plan · version 2" });
  await revision.getByRole("textbox", { name: /Architecture and decisions/ }).fill("Use an append-only inventory ledger.");
  await revision.getByRole("button", { name: "Submit plan" }).click();
  await expect(planning.getByRole("article", { name: "Plan version 2" })).toBeVisible();
  await expect(planning.getByText("Use an append-only inventory ledger.")).toBeVisible();
  await planning.getByRole("combobox", { name: "Plan version" }).click();
  await page.getByRole("option", { name: /Inventory plan · v1/ }).click();
  await expect(planning.getByRole("article", { name: "Plan version 1" })).toBeVisible();
  await expect(planning.getByRole("button", { name: "Revise plan" })).toHaveCount(0);
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await planning.getByRole("button", { name: "View work items" }).click();
  await page.getByRole("combobox", { name: "Assignee of Verify inventory" }).click();
  await page.getByRole("option", { name: "QA teammate", exact: true }).click();
  await expect(page.getByText("QA teammate", { exact: true }).first()).toBeVisible();
  expect(assignee).toBe("qa-1");
});

test("planning-only review can complete with design evidence and pending work items", async ({ page }) => {
  await setupBuildJourney(page);
  const project = { ...teamBuilds[0], isMember: true, canManage: true, hasPlanningEvidence: true, currentDeveloperId: "dev-99",
    project: { ...teamBuilds[0].project, members: [{ id: "dev-99", name: "Octo BA", role: "lead", professionalRole: 1 }], tasks: [{ id: "work-1", title: "Implement inventory", status: "todo" }] },
    industryScenario: { phase: 3, planningOnly: true, scenario: { key: "inventory", title: "Inventory", brief: "Reconcile stock", stakeholderFacts: ["Track movements"], expectedOutcomes: ["Document reconciliation"], roleSlots: ["Business Analyst"], starterTasks: [] } },
  };
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk(project)));
  await page.route("**/api/services/app/BuildJourney/AdvanceIndustryScenario", route => {
    expect(route.request().postDataJSON()).toMatchObject({ projectId, expectedPhase: 3 });
    return route.fulfill(jsonOk({ ...project, project: { ...project.project, status: "completed" }, industryScenario: { ...project.industryScenario, phase: 4 } }));
  });
  await page.goto(`/app/build/${projectId}?tab=overview`);
  await page.getByRole("button", { name: "Complete scenario" }).click();
  await page.getByRole("dialog", { name: "Complete this scenario?" }).getByRole("button", { name: "OK" }).click();
  await expect(page.getByRole("tab", { name: "Performance reviews" })).toBeVisible();
});

test("teammate feedback is attached to the selected plan version", async ({ page }) => {
  await setupBuildJourney(page);
  const revisions: PlanningRevision[] = [2, 1].map(version => ({
    id: `plan-v${version}`, planId: "plan-v1", revisionNumber: version, authorDeveloperId: "ba-1", progressEntryId: `entry-v${version}`,
    title: "Warehouse plan", requirements: `Requirements version ${version}`, acceptanceTests: "Verify all stock movements.",
    selfReview: "Confirm the stakeholder requirements.", createdAt: date,
  }));
  const entries: IProjectProgressEntry[] = revisions.map(revision => ({
    id: revision.progressEntryId, projectId, developerId: "ba-1", authorName: "BA teammate", title: revision.title,
    summary: revision.requirements, evidenceUrl: `https://example.com/${revision.id}`, selfReview: revision.selfReview, createdAt: date, reviews: [],
  }));
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk({
    ...teamBuilds[0], isMember: true, currentDeveloperId: "dev-99", project: { ...teamBuilds[0].project,
      members: [{ id: "dev-99", name: "QA teammate", professionalRole: 3 }, { id: "ba-1", name: "BA teammate", professionalRole: 1 }] },
  })));
  await page.route("**/api/services/app/ProjectPlanning/GetWorkspace?*", route => route.fulfill(jsonOk({ canContribute: true, questions: [], revisions })));
  await page.route("**/api/services/app/ProjectProgress/GetProjectProgressEntries?*", route => route.fulfill(jsonOk(entries)));
  await page.route("**/api/services/app/ProjectProgress/ReviewProjectProgressEntry", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ entryId: "entry-v1", comment: "Include the damaged-stock edge case." });
    entries[1].reviews.push({ id: "review-1", reviewerDeveloperId: "dev-99", reviewerName: "QA teammate", reviewerRole: "teammate", comment: input.comment, createdAt: date });
    return route.fulfill(jsonOk(entries[1]));
  });
  await page.goto(`/app/build/${projectId}?tab=planning&revision=plan-v1`);
  const first = page.getByRole("article", { name: "Plan version 1" });
  await expect(first).toBeVisible();
  await first.getByRole("textbox", { name: "Feedback" }).fill("Include the damaged-stock edge case.");
  await first.getByRole("button", { name: "Save feedback" }).click();
  await expect(first.getByText("Include the damaged-stock edge case.", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Plan version" }).click();
  await page.getByRole("option", { name: /Warehouse plan · v2/ }).click();
  await expect(page.getByRole("article", { name: "Plan version 2" }).getByText("No feedback on this version yet.")).toBeVisible();
});
