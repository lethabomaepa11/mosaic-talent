import { professionalRoleLabel } from "@/lib/careerRoles";
import type { IndustryReadinessReport } from "@/providers/project-progress-provider/performance";

export interface ReadinessExportOptions {
  projectIds: string[];
  includeEvidence: boolean;
  includeLinks: boolean;
  includeFeedback: boolean;
}

export async function exportReadinessReport(report: IndustryReadinessReport, options: ReadinessExportOptions) {
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const width = pdf.internal.pageSize.getWidth() - 96;
  const bottom = pdf.internal.pageSize.getHeight() - 48;
  let y = 48;
  const line = (text: string, bold = false) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(bold ? 12 : 10);
    for (const part of pdf.splitTextToSize(text, width) as string[]) {
      if (y > bottom) { pdf.addPage(); y = 48; }
      pdf.text(part, 48, y);
      y += 15;
    }
  };
  line("Mosaic Talent — Industry readiness report", true);
  line(`Generated: ${new Date(report.generatedAtUtc).toLocaleDateString()}`);
  line(`Career stage: ${report.careerStage} | Level ${report.level} | ${report.rewardPoints} reward points`);
  line("Records practice evidence and human feedback. Does not guarantee a hiring outcome.");
  report.projects.filter(project => options.projectIds.includes(project.projectId)).forEach(project => {
    y += 14;
    line(project.title, true);
    line(`${professionalRoleLabel(project.professionalRole)} | Rubric ${project.rubricVersion ?? "unavailable"}`);
    line(`Final rating: ${project.rating?.finalRating == null ? "Unassessed" : `${project.rating.finalRating}/5`}`);
    project.rating?.dimensions.forEach(dimension => line(`${dimension.name}: ${dimension.score == null ? "Unassessed" : `${dimension.score}/5`}${dimension.disputedReviewCount ? " · disputed feedback excluded" : ""}`));
    const strengths = project.rating?.dimensions.filter(dimension => dimension.score != null && dimension.score >= 4) ?? [];
    if (strengths.length) line(`Demonstrated strengths: ${strengths.map(dimension => dimension.name).join(", ")}`, true);
    const gaps = project.rating?.dimensions.filter(dimension => dimension.score == null || dimension.score < 3) ?? [];
    if (gaps.length) {
      line("Next development actions", true);
      gaps.forEach(dimension => line(dimension.score == null
        ? `Document evidence and request feedback for ${dimension.name}.`
        : `Practise ${dimension.name} on your next project and request targeted feedback.`));
    }
    if (options.includeEvidence) project.evidence.forEach(entry => {
      line(`Evidence: ${entry.title}`, true);
      line(entry.summary);
      if (options.includeLinks) line(entry.evidenceUrl);
    });
    if (options.includeFeedback) project.receivedReviews.forEach(review => {
      line(`Human feedback (${review.isDisputed ? "disputed" : "received"})`, true);
      line(review.feedback);
    });
  });
  pdf.save("mosaic-talent-industry-readiness.pdf");
}
