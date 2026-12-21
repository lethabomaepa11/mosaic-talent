"use client";

import { useState } from "react";
import { Alert, Button, Checkbox, Select, Tag } from "antd";
import type { BuildProject } from "@/providers/build-provider/context";
import { useBuildActions } from "@/providers/build-provider";
import { PROFESSIONAL_ROLES, professionalRoleLabel } from "@/lib/careerRoles";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";

export const MemberOnboarding = ({ project, openTab }: { project: BuildProject; openTab: (tab: string, taskId?: string) => void }) => {
  const [draft, setDraft] = useState(project.memberOnboarding!);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [saved, setSaved] = useState(false);
  const { saveMemberOnboarding } = useBuildActions();
  const { styles } = useStyles();
  const { styles: ui } = useJourneyStyles();
  const role = project.members.find(member => member.id === project.currentDeveloperId)?.professionalRole;
  const responsibility = PROFESSIONAL_ROLES.find(item => item.value === role);
  const eligibleTasks = project.tasks.filter(task =>
    (project.type === "personal" || !task.professionalRole || task.professionalRole === role) &&
    (task.assignedMemberId === project.currentDeveloperId || (!task.assignedMemberId && task.status !== "done")))
    .sort((a, b) => Number(b.isStarterTask) - Number(a.isStarterTask));
  const ready = draft.reviewedProjectBrief && draft.reviewedTeam && draft.reviewedResources && draft.acceptedProfessionalRole && !!draft.firstTaskId && !!role;
  const save = async (complete: boolean) => {
    if (busy) return;
    setBusy(true); setFailure(""); setSaved(false);
    try {
      const updated = await saveMemberOnboarding({ projectId: project.id, complete,
        reviewedProjectBrief: draft.reviewedProjectBrief, reviewedTeam: draft.reviewedTeam,
        reviewedResources: draft.reviewedResources, acceptedProfessionalRole: draft.acceptedProfessionalRole,
        firstTaskId: draft.firstTaskId });
      if (updated.memberOnboarding) setDraft(updated.memberOnboarding);
      setSaved(true);
    } catch (error) { setFailure(error instanceof Error ? error.message : "Could not save your onboarding progress."); }
    finally { setBusy(false); }
  };
  if (draft.completedAtUtc) return <section className={ui.panel} aria-label="Team onboarding complete">
    <Alert type="success" showIcon title="You're onboarded" description="Your first work item has been assigned and your team onboarding is complete." />
    <div className={ui.row}><Button type="primary" onClick={() => openTab("board", draft.firstTaskId ?? undefined)}>Open your first work item</Button></div>
  </section>;

  return <section className={styles.onboarding} aria-label="Team onboarding">
    <header><h2 className={ui.sectionTitle}>Welcome to {project.title}</h2><p className={ui.muted}>Get familiar with the existing work, meet your team, and agree on your first contribution.</p></header>
    <section className={ui.panel}>
      <h3 className={ui.sectionTitle}>Project brief and milestone</h3>
      <p className={styles.prose}>{project.problemStatement || project.description}</p>
      {project.firstOutcome && <p className={ui.small}>Current first milestone: {project.firstOutcome}</p>}
      <div className={ui.row}><Button onClick={() => openTab("overview")}>Open project overview</Button><Checkbox checked={draft.reviewedProjectBrief} onChange={event => setDraft(current => ({ ...current, reviewedProjectBrief: event.target.checked }))}>I have reviewed the brief and milestone</Checkbox></div>
    </section>
    <section className={ui.panel}>
      <h3 className={ui.sectionTitle}>Meet the team</h3>
      <ul className={styles.scenarioList}>{project.members.map(member => <li key={member.id}>{member.name} · {professionalRoleLabel(member.professionalRole)}{member.role === "lead" && " · Project lead"}</li>)}</ul>
      <div className={ui.row}><Button onClick={() => openTab("team")}>Open team</Button><Checkbox checked={draft.reviewedTeam} onChange={event => setDraft(current => ({ ...current, reviewedTeam: event.target.checked }))}>I know who to work with</Checkbox></div>
    </section>
    <section className={ui.panel}>
      <h3 className={ui.sectionTitle}>Resources and decisions</h3>
      <p className={ui.muted}>Review the setup notes, existing decisions and shared resources in the project workspace.</p>
      <div className={ui.row}><Button onClick={() => openTab("resources")}>Open resources</Button><Checkbox checked={draft.reviewedResources} onChange={event => setDraft(current => ({ ...current, reviewedResources: event.target.checked }))}>I have reviewed the team resources</Checkbox></div>
    </section>
    <section className={ui.panel}>
      <h3 className={ui.sectionTitle}>Your responsibilities</h3>
      <Tag>{responsibility?.label ?? "Role not selected"}</Tag>
      <p className={ui.muted}>{responsibility?.description ?? "Choose your professional role in the Team tab."}</p>
      <Checkbox disabled={!role} checked={draft.acceptedProfessionalRole} onChange={event => setDraft(current => ({ ...current, acceptedProfessionalRole: event.target.checked }))}>I accept my role and responsibilities</Checkbox>
    </section>
    <section className={ui.panel}>
      <h3 className={ui.sectionTitle}>Your first work item</h3>
      {eligibleTasks.length ? <Select aria-label="Choose your first work item" virtual={false} value={draft.firstTaskId ?? undefined} onChange={firstTaskId => setDraft(current => ({ ...current, firstTaskId }))} placeholder="Choose a work item that fits your role" options={eligibleTasks.map(task => ({ value: task.id, label: `${task.title}${task.isStarterTask ? " · First item" : ""}` }))} /> : <p className={ui.muted}>No suitable work item is available. Ask the team to add one.</p>}
      <Button onClick={() => openTab("board")}>View work items</Button>
    </section>
    {failure && <Alert type="error" showIcon title={failure} />}
    {saved && <Alert type="success" title="Onboarding progress saved" />}
    <div className={ui.row}><Button disabled={busy} onClick={() => void save(false)}>Save progress</Button><Button type="primary" loading={busy} disabled={!ready} onClick={() => void save(true)}>Complete onboarding</Button></div>
  </section>;
};
