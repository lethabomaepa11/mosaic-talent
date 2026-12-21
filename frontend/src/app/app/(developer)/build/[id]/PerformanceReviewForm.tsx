"use client";

import { Alert, Button, Input, Select, Typography } from "antd";
import { useState } from "react";
import type { IProjectProgressEntry } from "@/providers/project-progress-provider/context";
import type { PerformanceReview, PerformanceRubric, PerformanceScore, SubmitPerformanceReview } from "@/providers/project-progress-provider/performance";
import { useJourneyStyles } from "@/components/journey/styles";

const scoreOptions = [
  { value: 0, label: "0 — Unacceptable outcome" },
  { value: 1, label: "1 — Needs substantial support" },
  { value: 2, label: "2 — Developing" },
  { value: 3, label: "3 — Meets expectations" },
  { value: 4, label: "4 — Exceeds expectations" },
  { value: 5, label: "5 — Exceptional" },
];

export const PerformanceReviewForm = ({ projectId, revieweeId, rubric, evidence, previous, save }: {
  projectId: string; revieweeId: string; rubric: PerformanceRubric; evidence: IProjectProgressEntry[];
  previous?: PerformanceReview; save: (input: SubmitPerformanceReview) => Promise<void>;
}) => {
  const { styles } = useJourneyStyles();
  const [scores, setScores] = useState<Record<string, { score?: number; evidenceIds: string[] }>>(
    Object.fromEntries((previous?.scores ?? []).map(score => [score.dimensionCode, { score: score.score, evidenceIds: score.evidenceIds }])));
  const [feedback, setFeedback] = useState(previous?.feedback ?? "");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const assessed: PerformanceScore[] = Object.entries(scores).flatMap(([dimensionCode, score]) =>
    score.score === undefined ? [] : [{ dimensionCode, score: score.score, evidenceIds: score.evidenceIds }]);
  const ready = assessed.length > 0 && assessed.every(score => score.evidenceIds.length > 0) && feedback.trim().length >= 10;
  const submit = async () => {
    setBusy(true); setFailure("");
    try { await save({ projectId, revieweeDeveloperId: revieweeId, rubricVersion: rubric.version,
      expectedVersion: previous?.version, scores: assessed, feedback }); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to save review."); }
    finally { setBusy(false); }
  };
  return <section className={styles.stack} aria-label="Write performance review">
    <Typography.Text>Rubric {rubric.version}. Leave a dimension unassessed when you have insufficient evidence.</Typography.Text>
    {evidence.length === 0 && <Alert type="info" title="No contribution evidence is available for this teammate." />}
    {rubric.dimensions.map(dimension => {
      const score = scores[dimension.code];
      return <div className={styles.panel} key={dimension.code}>
        <h4 className={styles.sectionTitle}>{dimension.name}</h4><p className={styles.muted}>{dimension.description}</p>
        <Select virtual={false} aria-label={`${dimension.name} rating`} allowClear placeholder="Unassessed" value={score?.score}
          options={scoreOptions} onChange={(value?: number) => setScores(current => ({ ...current, [dimension.code]: { score: value, evidenceIds: current[dimension.code]?.evidenceIds ?? [] } }))} />
        {score?.score !== undefined && <Select virtual={false} aria-label={`${dimension.name} evidence`} mode="multiple" placeholder="Select contribution evidence" value={score.evidenceIds}
          options={evidence.map(entry => ({ value: entry.id, label: entry.title }))} maxCount={10}
          onChange={evidenceIds => setScores(current => ({ ...current, [dimension.code]: { score: current[dimension.code]?.score, evidenceIds } }))} />}
      </div>;
    })}
    <label htmlFor="performance-feedback">Actionable feedback</label>
    <Input.TextArea id="performance-feedback" value={feedback} rows={4} maxLength={3000} onChange={event => setFeedback(event.target.value)} />
    {failure && <Alert type="error" title={failure} />}
    <div><Button type="primary" loading={busy} disabled={!ready} onClick={() => void submit()}>{previous ? "Update performance review" : "Submit performance review"}</Button></div>
  </section>;
};
