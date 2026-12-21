import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { setupBuildJourney, teamBuilds } from "./build-journey-fixture";
import { jsonOk } from "./project-create-fixture";
import type { PerformanceReview } from "@/providers/project-progress-provider/performance";

const projectId = "react-project";
const date = "2026-12-20T10:00:00Z";
const evidence = [
  { id: "owner-evidence", projectId, developerId: "dev-99", authorName: "Octo Cat", title: "Requirements document", summary: "Validated requirements", evidenceUrl: "https://example.com/requirements", createdAt: date, reviews: [] },
  { id: "qa-evidence", projectId, developerId: "qa-1", authorName: "QA teammate", title: "Test plan", summary: "Verified edge cases", evidenceUrl: "https://example.com/tests", createdAt: date, reviews: [] },
];
const dimensions = [{ code: "judgement", name: "Judgement", description: "Explains decisions." }];
const rubrics = [1, 3].map(role => ({ role, version: "2026.1", dimensions }));
const received: PerformanceReview = {
  id: "received", projectId, reviewerDeveloperId: "qa-1", revieweeDeveloperId: "dev-99",
  professionalRole: 1, rubricVersion: "2026.1", version: "initial", isDisputed: false, reviewedAtUtc: date,
  scores: [{ dimensionCode: "judgement", score: 0, evidenceIds: ["owner-evidence"] }], feedback: "Clarify the decision and stakeholder tradeoffs.",
};

test("completed team members can submit evidence-backed scores and dispute a private review", async ({ page }) => {
  await setupBuildJourney(page);
  const reviews = [{ ...received }];
  let disputed = false;
  await page.route("**/api/services/app/BuildJourney/GetBuild?*", route => route.fulfill(jsonOk({
    ...teamBuilds[0], isMember: true, canManage: true, currentDeveloperId: "dev-99",
    project: { ...teamBuilds[0].project, status: "complete", members: [
      { id: "dev-99", name: "Octo Cat", professionalRole: 1, role: "lead" },
      { id: "qa-1", name: "QA teammate", professionalRole: 3, role: "member" },
    ] },
  })));
  await page.route("**/api/services/app/ProjectProgress/GetProjectProgressEntries?*", route => route.fulfill(jsonOk(evidence)));
  await page.route("**/api/services/app/PerformanceReview/GetWorkspace?*", route => route.fulfill(jsonOk({
    canReview: true, rubrics, reviews, myRating: { finalRating: disputed ? null : 0,
      dimensions: [{ code: "judgement", name: "Judgement", score: disputed ? null : 0, reviewCount: disputed ? 0 : 1, disputedReviewCount: disputed ? 1 : 0 }] },
  })));
  await page.route("**/api/services/app/PerformanceReview/SubmitReview", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ projectId, revieweeDeveloperId: "qa-1", rubricVersion: "2026.1", scores: [{ dimensionCode: "judgement", score: 0, evidenceIds: ["qa-evidence"] }] });
    const review: PerformanceReview = { ...received, id: "sent", reviewerDeveloperId: "dev-99", revieweeDeveloperId: "qa-1", professionalRole: 3, scores: input.scores, feedback: input.feedback };
    reviews.push(review);
    return route.fulfill(jsonOk(review));
  });
  await page.route("**/api/services/app/PerformanceReview/RespondToReview", route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({ reviewId: "received", expectedVersion: "initial", requestCorrection: true });
    disputed = true;
    reviews[0] = { ...reviews[0], isDisputed: true, version: "disputed", revieweeResponse: input.response };
    return route.fulfill(jsonOk(reviews[0]));
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/app/build/${projectId}?tab=performance`);
  const section = page.getByRole("region", { name: "Performance reviews", exact: true });
  await expect(section.getByRole("region", { name: "Your performance rating" }).getByText("0/5", { exact: true }).first()).toBeVisible();
  await section.getByRole("combobox", { name: "Choose teammate to review" }).click();
  await page.getByRole("option", { name: /QA teammate/ }).click();
  await section.getByRole("combobox", { name: "Judgement rating" }).click();
  await page.getByRole("option", { name: "0 — Unacceptable outcome" }).click();
  const submit = section.getByRole("button", { name: "Submit performance review" });
  await section.getByRole("textbox", { name: "Actionable feedback" }).fill("Include the reasoning for the test decisions.");
  await expect(submit).toBeDisabled();
  await section.getByRole("combobox", { name: "Judgement evidence" }).click();
  await page.getByRole("option", { name: "Test plan", exact: true }).click();
  await page.keyboard.press("Escape");
  await submit.click();
  await expect(section.getByText("Performance review saved.")).toBeVisible();
  await section.getByRole("textbox", { name: "Respond to performance review" }).fill("Please revisit the documented rationale.");
  await section.getByRole("checkbox", { name: "Request correction to this rating" }).check();
  await section.getByRole("button", { name: "Save response" }).click();
  await expect(section.getByText("Correction requested", { exact: true })).toBeVisible();
  await expect(section.getByText("Not yet assessed", { exact: true })).toBeVisible();
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("private readiness report is loaded on demand and exports selected evidence", async ({ page }) => {
  await setupBuildJourney(page);
  let hits = 0;
  await page.route("**/api/services/app/DeveloperOnboarding/GetStudyLevels", route => route.fulfill(jsonOk([])));
  await page.route("**/api/services/app/DeveloperOnboarding/GetMyGamificationSummary", route => route.fulfill(jsonOk({ totalPoints: 280, level: 3, nextLevelPoints: 300, progressPercent: 80, badges: [], recentEvents: [] })));
  await page.route("**/api/services/app/PerformanceReview/GetMyReadinessReport", route => {
    hits++;
    return route.fulfill(jsonOk({ generatedAtUtc: date, rewardPoints: 280, careerStage: "junior", level: 3,
      projects: [{ projectId, title: "React Dashboard", professionalRole: 1, rubricVersion: "2026.1",
        rating: { finalRating: 0, dimensions: [{ code: "judgement", name: "Judgement", score: 0, reviewCount: 1, disputedReviewCount: 0 }] },
        evidence: [evidence[0]], receivedReviews: [received] },
      { projectId: "other-project", title: "Private second project", professionalRole: 3,
        rubricVersion: "2026.1", evidence: [], receivedReviews: [] }] }));
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/app/profile");
  await expect(page.getByRole("button", { name: "View readiness report" })).toBeVisible();
  expect(hits).toBe(0);
  await page.getByRole("button", { name: "View readiness report" }).click();
  const report = page.getByRole("region", { name: "Industry readiness report" });
  await expect(report.getByText("280 reward points", { exact: false })).toBeVisible();
  await expect(report.getByText("0/5", { exact: true }).first()).toBeVisible();
  await expect(report.getByText("Practise Judgement on your next project and request targeted feedback.")).toBeVisible();
  const download = report.getByRole("button", { name: "Download readiness PDF" });
  await expect(download).toBeDisabled();
  await report.getByRole("article").filter({ hasText: "React Dashboard" }).getByRole("checkbox", { name: "Include this project in PDF" }).check();
  await expect(report.getByRole("checkbox", { name: "Include evidence links" })).toBeDisabled();
  await report.getByRole("checkbox", { name: "Include evidence titles and summaries" }).check();
  await report.getByRole("checkbox", { name: "Include evidence links" }).check();
  const result = page.waitForEvent("download");
  await download.click();
  const file = await result;
  expect(file.suggestedFilename()).toBe("mosaic-talent-industry-readiness.pdf");
  const pdf = await readFile((await file.path())!, "latin1");
  expect(pdf).toContain("React Dashboard");
  expect(pdf).toContain("Requirements document");
  expect(pdf).toContain("https://example.com/requirements");
  expect(pdf).not.toContain("Private second project");
  expect(pdf).not.toContain(received.feedback);
  expect(hits).toBe(1);
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
