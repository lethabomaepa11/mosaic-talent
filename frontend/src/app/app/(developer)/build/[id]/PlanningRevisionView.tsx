"use client";

import { Alert, Button, Input, Tag } from "antd";
import { useState } from "react";
import type { PlanningRevision } from "@/providers/build-provider/planning";
import type { IProjectProgressEntry } from "@/providers/project-progress-provider/context";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";

export const PlanningRevisionView = ({ revision, entry, currentDeveloperId, memberName, canRevise, onRevise, saveFeedback }: {
  revision: PlanningRevision; entry?: IProjectProgressEntry; currentDeveloperId: string; memberName: (id: string) => string;
  canRevise: boolean; onRevise: () => void; saveFeedback: (entryId: string, comment: string) => Promise<void>;
}) => {
  const { styles: ui } = useJourneyStyles();
  const { styles } = useStyles();
  const own = revision.authorDeveloperId === currentDeveloperId;
  const [comment, setComment] = useState(entry?.reviews.find(review => review.reviewerDeveloperId === currentDeveloperId)?.comment ?? "");
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);
  const fields = [
    { label: "Requirements", value: revision.requirements },
    { label: "Assumptions", value: revision.assumptions },
    { label: "Domain model / ERD", value: revision.domainModel },
    { label: "Architecture and decisions", value: revision.architectureDecisions },
    { label: "Acceptance tests", value: revision.acceptanceTests },
    { label: "Reflection", value: revision.selfReview },
  ];
  const submit = async () => {
    if (!entry || saving) return;
    setSaving(true); setFailure("");
    try { await saveFeedback(entry.id, comment); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to save feedback."); }
    finally { setSaving(false); }
  };
  return <article className={ui.panel} aria-label={`Plan version ${revision.revisionNumber}`}>
    <div className={ui.stack}>
      <div className={ui.sectionHeader}><div><h3 className={ui.sectionTitle}>{revision.title}</h3><p className={ui.small}>{memberName(revision.authorDeveloperId)} · {new Date(revision.createdAt).toLocaleDateString()}</p></div>
        <Tag color="blue">Version {revision.revisionNumber}</Tag>{canRevise && <Button onClick={onRevise}>Revise plan</Button>}
      </div>
      {revision.sourceAiMessageId && <Tag color="cyan">AI BA proposal reviewed by author</Tag>}
      {fields.map(field => field.value && <div className={ui.stack} key={field.label}><strong>{field.label}</strong><p className={styles.prose}>{field.value}</p></div>)}
      {revision.artifactUrl && /^https?:\/\//i.test(revision.artifactUrl) && <a className={ui.link} href={revision.artifactUrl} target="_blank" rel="noopener noreferrer">View planning artifact</a>}
      <section className={ui.stack} aria-label="Feedback on this version">
        <h3 className={ui.sectionTitle}>Feedback on this version</h3>
        {entry?.reviews.length ? entry.reviews.map(review => <div className={ui.softPanel} key={review.id}>
          <strong>{review.reviewerName}</strong><p className={styles.prose}>{review.comment}</p>
        </div>) : <p className={ui.muted}>No feedback on this version yet.</p>}
        {!own && entry && <><label htmlFor="planning-feedback">Feedback</label><Input.TextArea id="planning-feedback" rows={3} maxLength={2000} value={comment} onChange={event => setComment(event.target.value)} />
          <div><Button type="primary" disabled={comment.trim().length < 5} loading={saving} onClick={() => void submit()}>Save feedback</Button></div>
        </>}
        {failure && <Alert type="error" title={failure} />}
      </section>
    </div>
  </article>;
};
