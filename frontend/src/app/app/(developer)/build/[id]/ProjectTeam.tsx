"use client";

import Link from "next/link";
import { Alert, Avatar, Button, Select } from "antd";
import { useState } from "react";
import type { BuildProject } from "@/providers/build-provider/context";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";
import { TeamInvitations } from "./TeamInvitations";
import { TeamMemberControls } from "./TeamMemberControls";
import { complete } from "@/lib/buildJourney";
import { TeamFeedback } from "./TeamFeedback";
import { ProjectRoleSummary } from "@/components/journey/ProjectRoleSummary";
import { useBuildActions } from "@/providers/build-provider";
import { professionalRoleLabel, roleOptions, type ProfessionalRole } from "@/lib/careerRoles";
import { JoinRequestInbox } from "./JoinRequestInbox";

export const ProjectTeam = ({ project }: { project: BuildProject }) => {
  const [role, setRole] = useState<ProfessionalRole>();
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState("");
  const { styles } = useStyles();
  const { styles: ui } = useJourneyStyles();
  const { setMyProfessionalRole } = useBuildActions();
  const currentRole = project.members.find(member => member.id === project.currentDeveloperId)?.professionalRole;
  const saveRole = async () => {
    if (!role || role === currentRole || saving) return;
    setSaving(true); setFailure("");
    try { await setMyProfessionalRole(project.id, role); setRole(undefined); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Could not update your role."); }
    finally { setSaving(false); }
  };

  return <section className={ui.stack}>
    <div className={ui.sectionHeader}><h2 className={ui.sectionTitle}>Team ({project.members.length})</h2></div>
    <ProjectRoleSummary slots={project.roleSlots} isPersonal={project.type === "personal"} detailed />
    {project.isMember && !complete(project.status) && <section className={ui.panel}>
      <h3 className={ui.sectionTitle}>Your professional role</h3>
      <div className={ui.stack}>
        <Select aria-label="Your professional role" virtual={false} options={roleOptions(project.roleSlots).map(option => ({ ...option, disabled: option.value === currentRole ? false : option.disabled }))} value={role ?? currentRole} onChange={setRole} placeholder="Choose a role" />
        <div className={ui.row}><Button disabled={!role || role === currentRole} loading={saving} onClick={() => void saveRole()}>Save role</Button></div>
        {failure && <Alert type="error" title={failure} />}
      </div>
    </section>}
    {project.isMember && <TeamFeedback projectId={project.id}/>}
    <div className={styles.people}>{project.members.map(member => <article className={styles.member} key={member.id}>
      <Avatar src={member.avatar || undefined} size={36}>{member.name.slice(0, 1)}</Avatar>
      <div>{member.userName ? <Link className={ui.link} href={`/developers/${member.userName}`}>{member.name}</Link> : <strong>{member.name}</strong>}<p className={ui.small}>{professionalRoleLabel(member.professionalRole)} · {member.role === "lead" ? "Project lead" : "Member"}{member.isMentor ? " · Mentor" : ""}</p>
        {project.canManage && <TeamMemberControls project={project} member={member}/>}</div>
    </article>)}</div>
    {project.canManage && !complete(project.status) && <TeamInvitations projectId={project.id}/>}
    {project.canManage && <JoinRequestInbox projectId={project.id} canApprove={project.status === "open" && project.admissionPolicy === 1} />}
  </section>;
};
