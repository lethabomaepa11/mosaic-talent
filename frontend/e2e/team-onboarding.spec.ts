import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";

test("new member reviews team context, saves progress and chooses an appropriate first task", async ({ page }) => {
  await setupBuildJourney(page);
  const projectId = "react-project";
  const tasks = [
    { id: "qa-task", title: "Test dashboard filters", status: "todo", assignedMemberId: "" },
    { id: "ba-task", title: "Interview stakeholders", status: "todo", assignedMemberId: "" },
  ];
  let progress: { reviewedProjectBrief: boolean; reviewedTeam: boolean; reviewedResources: boolean; acceptedProfessionalRole: boolean; firstTaskId?: string; completedAtUtc?: string } = {
    reviewedProjectBrief: false, reviewedTeam: false, reviewedResources: false, acceptedProfessionalRole: false,
  };
  const envelope = () => ({ ...teamBuilds[0], project: { ...teamBuilds[0].project, members: [{ id: "dev-99", name: "QA Member", role: "member", professionalRole: 3 }, { id: "lead", name: "Team lead", role: "lead", professionalRole: 1 }], tasks },
    currentDeveloperId: "dev-99", isMember: true, canManage: false, memberOnboarding: progress,
    taskDetails: [{ id: "qa-task", professionalRole: 3, isStarterTask: true }, { id: "ba-task", professionalRole: 1, isStarterTask: true }] });
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk(envelope())));
  await page.route("**/api/services/app/BuildJourney/SaveMemberOnboarding", route => {
    const input = route.request().postDataJSON();
    expect(input.projectId).toBe(projectId);
    progress = { ...progress, reviewedProjectBrief: input.reviewedProjectBrief, reviewedTeam: input.reviewedTeam, reviewedResources: input.reviewedResources, acceptedProfessionalRole: input.acceptedProfessionalRole, firstTaskId: input.firstTaskId };
    if (input.complete) { expect(input.firstTaskId).toBe("qa-task"); progress.completedAtUtc = "2026-12-20T10:00:00Z"; tasks[0].assignedMemberId = "dev-99"; }
    return route.fulfill(jsonOk(envelope()));
  });
  await page.goto(`/app/build/${projectId}`);
  const onboarding = page.getByRole("region", { name: "Team onboarding", exact: true });
  await expect(onboarding.getByText("Team lead · Business Analyst · Project lead")).toBeVisible();
  await expect(onboarding.getByRole("button", { name: "Complete onboarding" })).toBeDisabled();
  await onboarding.getByRole("checkbox", { name: "I have reviewed the brief and milestone" }).check();
  await onboarding.getByRole("button", { name: "Save progress" }).click();
  await expect(onboarding.getByText("Onboarding progress saved")).toBeVisible();
  await page.reload();
  await expect(onboarding.getByRole("checkbox", { name: "I have reviewed the brief and milestone" })).toBeChecked();
  await onboarding.getByRole("checkbox", { name: "I know who to work with" }).check();
  await onboarding.getByRole("checkbox", { name: "I have reviewed the team resources" }).check();
  await onboarding.getByRole("checkbox", { name: "I accept my role and responsibilities" }).check();
  await onboarding.getByRole("combobox", { name: "Choose your first work item" }).click();
  await expect(page.getByRole("option", { name: /Interview stakeholders/ })).toHaveCount(0);
  await page.getByRole("option", { name: /Test dashboard filters/ }).click();
  await expect(page.getByRole("listbox")).not.toBeVisible();
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await onboarding.getByRole("button", { name: "Complete onboarding" }).click();
  await expect(page.getByText("You're onboarded")).toBeVisible();
  await page.getByRole("button", { name: "Open your first work item" }).click();
  await expect(page).toHaveURL(/tab=board&task=qa-task/);
});
