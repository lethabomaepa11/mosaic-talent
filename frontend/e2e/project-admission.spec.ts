import { expect, test } from "@playwright/test";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";

const projectId = "react-project";
const initialRequest = { id: "request-1", projectId, projectTitle: "React Dashboard", developerId: "applicant", applicantName: "QA Applicant", professionalRole: 3, status: 0, requestedAtUtc: "2026-12-20T10:00:00Z" };
const roleSlots = [{ role: 1, capacity: 1, assigned: 1 }, { role: 2, capacity: 1, assigned: 0 }, { role: 3, capacity: 1, assigned: 0 }];

test("approval-only projects submit a role-specific request and allow withdrawal without joining", async ({ page }) => {
  await setupBuildJourney(page);
  let request: typeof initialRequest | undefined;
  let directJoins = 0;
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk({ ...teamBuilds[0], project: { ...teamBuilds[0].project, admissionPolicy: 1, roleSlots, myJoinRequest: request }, isMember: false, canManage: false, currentDeveloperId: "applicant" })));
  await page.route("**/api/services/app/DeveloperProject/GetJoinProjectLoadWarning?*", route => route.fulfill(jsonOk({ shouldWarn: false })));
  await page.route("**/api/services/app/DeveloperProject/RequestJoin", route => {
    expect(route.request().postDataJSON()).toMatchObject({ projectId, professionalRole: 3 });
    request = initialRequest;
    return route.fulfill(jsonOk(request));
  });
  await page.route("**/api/services/app/DeveloperProject/JoinProject", route => { directJoins++; return route.fulfill(jsonOk({})); });
  await page.route("**/api/services/app/DeveloperProject/WithdrawJoinRequest", route => {
    expect(route.request().postDataJSON()).toEqual({ projectId, requestId: initialRequest.id });
    request = { ...initialRequest, status: 3 };
    return route.fulfill(jsonOk(request));
  });
  await page.goto(`/app/build/${projectId}?tab=overview`);
  await expect(page.getByText("Approval required", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Request to join" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "Choose your project role" }).click();
  await page.getByRole("option", { name: "QA Tester (1 available)", exact: true }).click();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Pending approval", { exact: true })).toBeVisible();
  expect(directJoins).toBe(0);
  await page.getByRole("button", { name: "Withdraw request" }).click();
  await expect(page.getByText("Withdrawn", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Request to join" })).toBeVisible();
});

test("project lead reviews pending applications and changes admission policy", async ({ page }) => {
  await setupBuildJourney(page);
  let pending = true;
  let policy = 1;
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk({ ...teamBuilds[0], project: { ...teamBuilds[0].project, admissionPolicy: policy, roleSlots, isPublic: policy !== 2 }, currentDeveloperId: "owner", isMember: true, canManage: true })));
  await page.route("**/api/services/app/DeveloperProject/GetJoinRequests?*", route => route.fulfill(jsonOk(pending ? [initialRequest] : [])));
  await page.route("**/api/services/app/DeveloperProject/ReviewJoinRequest", route => {
    expect(route.request().postDataJSON()).toMatchObject({ projectId, requestId: initialRequest.id, approve: true });
    pending = false;
    return route.fulfill(jsonOk({ ...initialRequest, status: 1 }));
  });
  await page.route("**/api/services/app/DeveloperProject/SetAdmissionPolicy", route => {
    expect(route.request().postDataJSON()).toEqual({ projectId, admissionPolicy: 0 });
    policy = 0;
    return route.fulfill(jsonOk({}));
  });
  await page.goto(`/app/build/${projectId}?tab=team`);
  const inbox = page.getByRole("region", { name: "Join requests" });
  await expect(inbox.getByText("QA Applicant")).toBeVisible();
  await inbox.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
  await expect(inbox.getByText("No pending requests.")).toBeVisible();
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.getByRole("combobox", { name: "Project admission policy" }).click();
  await page.getByRole("option", { name: "Automatic joining", exact: true }).click();
  await page.getByRole("button", { name: "Save joining policy" }).click();
  await expect(page.getByText("Automatic joining", { exact: true }).first()).toBeVisible();
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
