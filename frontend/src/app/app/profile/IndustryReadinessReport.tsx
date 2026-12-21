"use client";

import { Alert, Button, Checkbox, Empty, Skeleton, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { useProjectProgressAction } from "@/providers/project-progress-provider";
import type { IndustryReadinessReport as ReadinessReport } from "@/providers/project-progress-provider/performance";
import { professionalRoleLabel } from "@/lib/careerRoles";
import { useStyles } from "./style";
import { exportReadinessReport } from "./exportReadinessReport";

export const IndustryReadinessReport = () => {
  const { styles } = useStyles();
  const { fetchMyReadinessReport } = useProjectProgressAction();
  const [report, setReport] = useState<ReadinessReport>();
  const [failure, setFailure] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [includeEvidence, setIncludeEvidence] = useState(false);
  const [includeLinks, setIncludeLinks] = useState(false);
  const [includeFeedback, setIncludeFeedback] = useState(false);
  const [exporting, setExporting] = useState(false);
  const load = async () => {
    try { setReport(await fetchMyReadinessReport()); setFailure(""); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to load readiness report."); }
  };
  useEffect(() => {
    let active = true;
    fetchMyReadinessReport()
      .then(result => { if (active) { setReport(result); setFailure(""); } })
      .catch(error => {
        if (active) setFailure(error instanceof Error ? error.message : "Unable to load readiness report.");
      });
    return () => { active = false; };
  }, [fetchMyReadinessReport]);
  if (!report) return failure ? <Alert type="error" title={failure} action={<Button onClick={() => void load()}>Retry</Button>} /> : <Skeleton active />;
  const download = async () => {
    setExporting(true); setFailure("");
    try { await exportReadinessReport(report, { projectIds: selected, includeEvidence, includeLinks, includeFeedback }); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to export PDF."); }
    finally { setExporting(false); }
  };
  return <section className={styles.learningTab} aria-label="Industry readiness report">
    <header><Typography.Title level={3}>Industry readiness report</Typography.Title><Typography.Text type="secondary">Your private record of completed projects, assessed competencies and development gaps.</Typography.Text></header>
    <section className={styles.learningPanel}>
      <div className={styles.roadmapHeader}><Typography.Title level={4}>Your progress</Typography.Title><Tag color="blue">{report.careerStage}</Tag></div>
      <Typography.Text>Level {report.level} · {report.rewardPoints} reward points</Typography.Text>
      <Typography.Text type="secondary">Report generated {new Date(report.generatedAtUtc).toLocaleDateString()}. Results reflect simulation evidence and human feedback. They do not guarantee a hiring outcome.</Typography.Text>
    </section>
    {report.projects.length === 0 ? <Empty description="Complete a project to start your industry readiness report." /> : <>
      {report.projects.map(project => <article key={project.projectId} className={styles.learningPanel}>
        <div className={styles.roadmapHeader}><div><Typography.Title level={4}>{project.title}</Typography.Title><Typography.Text type="secondary">{professionalRoleLabel(project.professionalRole)} · Rubric {project.rubricVersion ?? "unavailable"}</Typography.Text></div><Tag color="blue">{project.rating?.finalRating == null ? "Final rating unassessed" : `${project.rating.finalRating}/5`}</Tag></div>
        <Checkbox checked={selected.includes(project.projectId)} onChange={event => setSelected(current => event.target.checked ? [...current, project.projectId] : current.filter(id => id !== project.projectId))}>Include this project in PDF</Checkbox>
        {!project.rating && <Alert type="info" title="No professional role was recorded for this completed project." />}
        {project.rating?.dimensions.map(dimension => <div key={dimension.code} className={styles.roadmapHeader}>
          <Typography.Text>{dimension.name}</Typography.Text>
          <div><Tag color={dimension.score == null ? "default" : dimension.score >= 4 ? "green" : dimension.score < 3 ? "gold" : "blue"}>{dimension.score == null ? "Unassessed" : `${dimension.score}/5`}</Tag>{dimension.disputedReviewCount > 0 && <Tag color="orange">Disputed</Tag>}</div>
        </div>)}
        {project.rating && <><Typography.Text strong>Demonstrated strengths</Typography.Text>
          {project.rating.dimensions.filter(dimension => dimension.score != null && dimension.score >= 4).length > 0
            ? <ul className={styles.insights}>{project.rating.dimensions.filter(dimension => dimension.score != null && dimension.score >= 4).map(dimension => <li key={dimension.code}>{dimension.name}</li>)}</ul>
            : <Typography.Text type="secondary">No dimensions have reached the exceeds-expectations threshold yet.</Typography.Text>}
          <Typography.Text strong>Next development actions</Typography.Text>
          {project.rating.dimensions.filter(dimension => dimension.score == null || dimension.score < 3).length > 0
            ? <ul className={styles.insights}>{project.rating.dimensions.filter(dimension => dimension.score == null || dimension.score < 3).map(dimension => <li key={dimension.code}>{dimension.score == null ? `Document evidence and request feedback for ${dimension.name}.` : `Practise ${dimension.name} on your next project and request targeted feedback.`}</li>)}</ul>
            : <Typography.Text>Keep practising increasingly complex work and request detailed feedback.</Typography.Text>}</>}
        <Typography.Text strong>Your contribution evidence</Typography.Text>
        {project.evidence.length ? <ul className={styles.insights}>{project.evidence.map(entry => <li key={entry.id}><Typography.Link href={entry.evidenceUrl} target="_blank" rel="noreferrer">{entry.title}</Typography.Link> — {entry.summary}</li>)}</ul> : <Typography.Text type="secondary">No contribution evidence recorded.</Typography.Text>}
        {project.receivedReviews.length > 0 && <><Typography.Text strong>Feedback received</Typography.Text>{project.receivedReviews.map(review => <div key={review.id}>{review.isDisputed && <Tag color="orange">Disputed</Tag>}<Typography.Paragraph>{review.feedback}</Typography.Paragraph></div>)}</>}
      </article>)}
      <section className={styles.learningPanel} aria-label="Export selected readiness evidence">
        <Typography.Title level={4}>Export selected projects</Typography.Title>
        <Typography.Text type="secondary">Select projects above and choose which optional details are included in the downloadable PDF. You decide who receives it.</Typography.Text>
        <Checkbox checked={includeEvidence} onChange={event => { setIncludeEvidence(event.target.checked); if (!event.target.checked) setIncludeLinks(false); }}>Include evidence titles and summaries</Checkbox>
        <Checkbox disabled={!includeEvidence} checked={includeLinks} onChange={event => setIncludeLinks(event.target.checked)}>Include evidence links</Checkbox>
        <Checkbox checked={includeFeedback} onChange={event => setIncludeFeedback(event.target.checked)}>Include private review feedback</Checkbox>
        {failure && <Alert type="error" title={failure} />}
        <div><Button type="primary" disabled={!selected.length} loading={exporting} onClick={() => void download()}>Download readiness PDF</Button></div>
      </section>
    </>}
  </section>;
};
