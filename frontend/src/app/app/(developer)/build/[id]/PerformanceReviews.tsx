"use client";

import { Alert, Button, Select, Skeleton, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import type { BuildProject } from "@/providers/build-provider/context";
import { useProjectProgressAction } from "@/providers/project-progress-provider";
import type { IProjectProgressEntry } from "@/providers/project-progress-provider/context";
import type { PerformanceWorkspace, RespondPerformanceReview, SubmitPerformanceReview } from "@/providers/project-progress-provider/performance";
import { professionalRoleLabel } from "@/lib/careerRoles";
import { useJourneyStyles } from "@/components/journey/styles";
import { PerformanceReviewForm } from "./PerformanceReviewForm";
import { PerformanceReviewResponse } from "./PerformanceReviewResponse";

export const PerformanceReviews = ({ project }: { project: BuildProject }) => {
  const { styles } = useJourneyStyles();
  const { fetchPerformanceWorkspace, fetchProjectEntries, submitPerformanceReview, respondPerformanceReview } = useProjectProgressAction();
  const [workspace, setWorkspace] = useState<PerformanceWorkspace>();
  const [entries, setEntries] = useState<IProjectProgressEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");
  const load = async () => {
    try {
      const [result, evidence] = await Promise.all([fetchPerformanceWorkspace(project.id), fetchProjectEntries(project.id)]);
      setWorkspace(result); setEntries(evidence); setFailure("");
    } catch (error) { setFailure(error instanceof Error ? error.message : "Unable to load reviews."); }
  };
  useEffect(() => {
    let active = true;
    Promise.all([fetchPerformanceWorkspace(project.id), fetchProjectEntries(project.id)])
      .then(([result, evidence]) => {
        if (active) { setWorkspace(result); setEntries(evidence); setFailure(""); }
      })
      .catch(error => {
        if (active) setFailure(error instanceof Error ? error.message : "Unable to load reviews.");
      });
    return () => { active = false; };
  }, [project.id, fetchPerformanceWorkspace, fetchProjectEntries]);
  if (!workspace) return failure ? <Alert type="error" title={failure} action={<Button onClick={() => void load()}>Retry</Button>} /> : <Skeleton active />;
  const member = project.members.find(item => item.id === selectedId);
  const previous = workspace.reviews.find(review => review.reviewerDeveloperId === project.currentDeveloperId && review.revieweeDeveloperId === selectedId);
  const rubric = workspace.rubrics.find(item => item.role === (previous?.professionalRole ?? member?.professionalRole));
  const submit = async (input: SubmitPerformanceReview) => {
    await submitPerformanceReview(input); setSelectedId(undefined); setNotice("Performance review saved."); await load();
  };
  const respond = async (input: RespondPerformanceReview) => {
    await respondPerformanceReview(input); setNotice("Review response saved."); await load();
  };
  return <section className={styles.stack} aria-label="Performance reviews">
    <div><h2 className={styles.sectionTitle}>Performance reviews</h2><p className={styles.muted}>Private, evidence-backed human feedback using a 0–5 rubric.</p></div>
    {failure && <Alert type="error" title={failure} action={<Button onClick={() => void load()}>Retry</Button>} />}
    {notice && <Alert type="success" title={notice} />}
    {workspace.myRating && <section className={styles.panel} aria-label="Your performance rating">
      <div className={styles.sectionHeader}><h3 className={styles.sectionTitle}>Your final rating</h3><Tag color={workspace.myRating.finalRating == null ? "default" : "blue"}>{workspace.myRating.finalRating == null ? "Not yet assessed" : `${workspace.myRating.finalRating}/5`}</Tag></div>
      <p className={styles.muted}>A final rating requires evidence-backed scores in every dimension. Disputed reviews are excluded from the average.</p>
      {workspace.myRating.dimensions.map(dimension => <div key={dimension.code} className={styles.sectionHeader}><Typography.Text>{dimension.name}</Typography.Text><div className={styles.row}><Tag>{dimension.score == null ? "Unassessed" : `${dimension.score}/5`}</Tag>{dimension.disputedReviewCount > 0 && <Tag color="orange">Disputed</Tag>}</div></div>)}
    </section>}
    {workspace.canReview && <section className={styles.panel}>
      <h3 className={styles.sectionTitle}>Review a teammate</h3>
      <Select virtual={false} aria-label="Choose teammate to review" value={selectedId} placeholder="Select a teammate" allowClear onChange={setSelectedId}
        options={project.members.filter(item => item.id !== project.currentDeveloperId && item.professionalRole).map(item => ({ value: item.id, label: `${item.name} · ${professionalRoleLabel(item.professionalRole)}` }))} />
      {selectedId && rubric && <PerformanceReviewForm key={`${selectedId}-${previous?.version ?? "new"}`} projectId={project.id} revieweeId={selectedId} rubric={rubric}
        previous={previous} evidence={entries.filter(entry => entry.developerId === selectedId)} save={submit} />}
    </section>}
    <section className={styles.stack}><h3 className={styles.sectionTitle}>Your private reviews</h3>
      {!workspace.reviews.length && <p className={styles.muted}>No performance reviews yet.</p>}
      {workspace.reviews.map(review => {
        const received = review.revieweeDeveloperId === project.currentDeveloperId;
        const name = project.members.find(item => item.id === (received ? review.reviewerDeveloperId : review.revieweeDeveloperId))?.name ?? "Teammate";
        return <PerformanceReviewResponse key={`${review.id}-${review.version}`} review={review} rubric={workspace.rubrics.find(item => item.role === review.professionalRole)}
          evidence={entries} name={name} received={received} respond={respond} />;
      })}
    </section>
  </section>;
};
