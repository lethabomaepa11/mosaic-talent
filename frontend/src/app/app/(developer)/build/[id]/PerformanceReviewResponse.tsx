"use client";

import { Alert, Button, Checkbox, Input, Tag, Typography } from "antd";
import { useState } from "react";
import type { IProjectProgressEntry } from "@/providers/project-progress-provider/context";
import type { PerformanceReview, PerformanceRubric, RespondPerformanceReview } from "@/providers/project-progress-provider/performance";
import { useJourneyStyles } from "@/components/journey/styles";

export const PerformanceReviewResponse = ({ review, rubric, evidence, received, name, respond }: {
  review: PerformanceReview; rubric?: PerformanceRubric; evidence: IProjectProgressEntry[]; received: boolean;
  name: string; respond: (input: RespondPerformanceReview) => Promise<void>;
}) => {
  const { styles } = useJourneyStyles();
  const [response, setResponse] = useState(review.revieweeResponse ?? "");
  const [disputed, setDisputed] = useState(review.isDisputed);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const save = async () => {
    setBusy(true); setFailure("");
    try { await respond({ reviewId: review.id, expectedVersion: review.version, response, requestCorrection: disputed }); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to save response."); }
    finally { setBusy(false); }
  };
  return <article className={styles.panel}>
    <div className={styles.sectionHeader}><Typography.Text strong>{received ? `Review from ${name}` : `Review for ${name}`}</Typography.Text>
      {review.isDisputed && <Tag color="orange">Correction requested</Tag>}</div>
    <Typography.Text type="secondary">Rubric {review.rubricVersion} · {new Date(review.reviewedAtUtc).toLocaleDateString()}</Typography.Text>
    {review.scores.map(score => <div key={score.dimensionCode} className={styles.stack}>
      <Typography.Text strong>{rubric?.dimensions.find(dimension => dimension.code === score.dimensionCode)?.name ?? score.dimensionCode}: {score.score}/5</Typography.Text>
      <ul>{score.evidenceIds.map(id => <li key={id}>{evidence.find(entry => entry.id === id)?.title ?? "Evidence unavailable"}</li>)}</ul>
    </div>)}
    <Typography.Paragraph>{review.feedback}</Typography.Paragraph>
    {review.revieweeResponse && <Typography.Paragraph>Response: {review.revieweeResponse}</Typography.Paragraph>}
    {received && <div className={styles.stack}>
      <Input.TextArea aria-label="Respond to performance review" value={response} maxLength={3000} rows={3} onChange={event => setResponse(event.target.value)} />
      <Checkbox checked={disputed} onChange={event => setDisputed(event.target.checked)}>Request correction to this rating</Checkbox>
      {failure && <Alert type="error" title={failure} />}
      <div><Button loading={busy} disabled={response.trim().length < 5} onClick={() => void save()}>Save response</Button></div>
    </div>}
  </article>;
};
