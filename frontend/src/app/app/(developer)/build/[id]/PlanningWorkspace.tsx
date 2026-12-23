"use client";

import { Alert, Button, Select, Skeleton } from "antd";
import { useEffect, useState } from "react";
import { useBuildActions } from "@/providers/build-provider";
import type { BuildProject } from "@/providers/build-provider/context";
import type { PlanningAiMessage, PlanningQuestion, PlanningRevision, PlanningWorkspace as Workspace, SubmitPlanningRevision } from "@/providers/build-provider/planning";
import { useProjectProgressAction } from "@/providers/project-progress-provider";
import type { IProjectProgressEntry } from "@/providers/project-progress-provider/context";
import { useJourneyStyles } from "@/components/journey/styles";
import { PlanningQuestions } from "./PlanningQuestions";
import { PlanningRevisionForm } from "./PlanningRevisionForm";
import { PlanningRevisionView } from "./PlanningRevisionView";
import { PlanningAiConversation } from "./PlanningAiConversation";

export const PlanningWorkspace = ({ project, initialRevisionId, openWorkItems }: {
  project: BuildProject; initialRevisionId?: string; openWorkItems: () => void;
}) => {
  const { styles } = useJourneyStyles();
  const { loadPlanningWorkspace, submitPlanningRevision } = useBuildActions();
  const { fetchProjectEntries, reviewEntry } = useProjectProgressAction();
  const [workspace, setWorkspace] = useState<Workspace>();
  const [entries, setEntries] = useState<IProjectProgressEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [editing, setEditing] = useState<"new" | PlanningRevision>();
  const [proposal, setProposal] = useState<PlanningAiMessage>();
  const [failure, setFailure] = useState("");
  const load = async () => {
    try {
      const [result, evidence] = await Promise.all([loadPlanningWorkspace(project.id), fetchProjectEntries(project.id)]);
      setWorkspace(result); setEntries(evidence); setFailure("");
    } catch (error) { setFailure(error instanceof Error ? error.message : "Unable to load planning."); }
  };
  useEffect(() => {
    let active = true;
    Promise.all([loadPlanningWorkspace(project.id), fetchProjectEntries(project.id)])
      .then(([result, evidence]) => { if (active) { setWorkspace(result); setEntries(evidence); setFailure(""); } })
      .catch(error => { if (active) setFailure(error instanceof Error ? error.message : "Unable to load planning."); });
    return () => { active = false; };
  }, [project.id, loadPlanningWorkspace, fetchProjectEntries]);
  if (!workspace) return failure ? <Alert type="error" title={failure} action={<Button onClick={() => void load()}>Retry</Button>} /> : <Skeleton active />;

  const revision = workspace.revisions.find(item => item.id === (selectedId ?? initialRevisionId)) ?? workspace.revisions[0];
  const canRevise = Boolean(workspace.canContribute && revision && revision.authorDeveloperId === project.currentDeveloperId &&
    !workspace.revisions.some(item => item.planId === revision.planId && item.revisionNumber > revision.revisionNumber));
  const memberName = (id: string) => project.members.find(member => member.id === id)?.name ?? "Teammate";
  const saveQuestion = (question: PlanningQuestion) => setWorkspace(current => current && ({ ...current,
    questions: [question, ...current.questions.filter(item => item.id !== question.id)],
  }));
  const submit = async (input: SubmitPlanningRevision) => {
    const saved = await submitPlanningRevision(input);
    setWorkspace(current => current && ({ ...current, revisions: [saved, ...current.revisions.filter(item => item.id !== saved.id)] }));
    setSelectedId(saved.id); setEditing(undefined); setProposal(undefined);
    try { setEntries(await fetchProjectEntries(project.id)); }
    catch { setFailure("Plan saved. Retry to load its contribution evidence and feedback."); }
  };
  const saveFeedback = async (entryId: string, comment: string) => {
    const updated = await reviewEntry(entryId, comment);
    setEntries(current => current.map(entry => entry.id === updated.id ? updated : entry));
  };
  return <section className={styles.stack} aria-label="Project planning">
    <header className={styles.sectionHeader}><div><h2 className={styles.sectionTitle}>Planning</h2><p className={styles.muted}>Clarify requirements, submit your design decisions, and improve them through feedback.</p></div><Button onClick={openWorkItems}>View work items</Button></header>
    {failure && <Alert type="error" title={failure} action={<Button onClick={() => void load()}>Retry</Button>} />}
    <PlanningQuestions projectId={project.id} questions={workspace.questions} canContribute={workspace.canContribute} memberName={memberName} onSaved={saveQuestion} />
    {workspace.aiBusinessAnalystAvailable && <PlanningAiConversation projectId={project.id}
      messages={workspace.aiMessages ?? []} canContribute={workspace.canContribute}
      onMessage={message => setWorkspace(current => current && ({ ...current, aiMessages: [...(current.aiMessages ?? []).filter(item => item.id !== message.id), message] }))}
      onProposal={message => { setProposal(message); setEditing(canRevise && revision ? revision : "new"); }} />}
    <section className={styles.stack} aria-label="Planning submissions">
      <div className={styles.sectionHeader}><div><h2 className={styles.sectionTitle}>Planning submissions</h2><p className={styles.muted}>Each version is saved as contribution evidence and can receive its own feedback.</p></div>
        {workspace.canContribute && <Button type="primary" onClick={() => setEditing("new")}>Submit new plan</Button>}
      </div>
      {!revision ? <p className={styles.muted}>No plans submitted yet. Start with the requirements and your proposed solution.</p> : <>
        <Select aria-label="Plan version" virtual={false} value={revision.id} onChange={setSelectedId}
          options={workspace.revisions.map(item => ({ value: item.id, label: `${item.title} · v${item.revisionNumber} · ${memberName(item.authorDeveloperId)}` }))} />
        <PlanningRevisionView key={revision.id} revision={revision} entry={entries.find(entry => entry.id === revision.progressEntryId)}
          currentDeveloperId={project.currentDeveloperId} memberName={memberName} canRevise={canRevise} onRevise={() => setEditing(revision)} saveFeedback={saveFeedback} />
      </>}
    </section>
    {editing && <PlanningRevisionForm key={editing === "new" ? "new" : editing.id} projectId={project.id} previous={editing === "new" ? undefined : editing}
      proposal={proposal} close={() => { setEditing(undefined); setProposal(undefined); }} submit={submit} />}
  </section>;
};
