"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Alert, Button, Checkbox, Modal, Select, Skeleton } from "antd";
import { ArrowLeft } from "lucide-react";
import { useBuildActions, useBuildState } from "@/providers/build-provider";
import { toast } from "@/components/providers";
import { useJourneyStyles } from "@/components/journey/styles";
import { ProjectKnowledgeWorkspace } from "@/app/app/(developer)/projects/[id]/ProjectKnowledgeWorkspace";
import ProjectProgress from "@/components/project-progress/ProjectProgress";
import { complete } from "@/lib/buildJourney";
import { BuildBoard } from "./BuildBoard";
import { ProjectOverview } from "./ProjectOverview";
import { ProjectTeam } from "./ProjectTeam";
import { ProjectSettings } from "./ProjectSettings";
import { useStyles } from "./style";
import { roleOptions, type ProfessionalRole } from "@/lib/careerRoles";
import { admissionPolicyLabel, joinRequestStatusLabel } from "@/lib/projectAdmission";
import { MemberOnboarding } from "./MemberOnboarding";
import { PerformanceReviews } from "./PerformanceReviews";
import { ProjectSectionNavigation } from "./ProjectSectionNavigation";
import { PlanningWorkspace } from "./PlanningWorkspace";

const BuildWorkspacePage = () => {
  const [joining, setJoining] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [professionalRole, setProfessionalRole] = useState<ProfessionalRole>();
  const [warning, setWarning] = useState("");
  const [failure, setFailure] = useState("");
  const { id } = useParams<{ id: string }>();
  const query = useSearchParams();
  const router = useRouter();
  const { styles } = useStyles();
  const { styles: ui } = useJourneyStyles();
  const { selected, isPending, error } = useBuildState();
  const { loadBuild, joinBuild, acceptInvite, requestJoin, withdrawJoinRequest } = useBuildActions();
  useEffect(() => { void loadBuild(id).catch(() => undefined); }, [id]);

  const project = selected?.id === id ? selected : undefined;
  const approvalRequired = project?.admissionPolicy === 1 && !project.pendingInviteId;
  const pendingRequest = project?.myJoinRequest?.status === 0 ? project.myJoinRequest : undefined;
  const requestedTab = query.get("tab") === "tasks" ? "board" : query.get("tab");
  const canViewPerformance = Boolean(project?.isMember && complete(project.status));
  const tab = requestedTab && ["board", "overview", "team", "resources", ...(project?.isMember ? ["planning", "work", "settings", ...(project.memberOnboarding ? ["onboarding"] : []), ...(canViewPerformance ? ["performance"] : [])] : [])].includes(requestedTab)
    ? requestedTab : project?.isMember ? project.memberOnboarding && !project.memberOnboarding.completedAtUtc ? "onboarding" : "board" : "overview";
  const focusedTask = project?.tasks.find(task => task.id === query.get("task"));
  const openTab = (key: string, taskId?: string) => router.replace(`/app/build/${id}?tab=${key}${taskId ? `&task=${taskId}#task-${taskId}` : ""}`, { scroll: false });
  useEffect(() => {
    if (!requestedTab && tab === "onboarding") openTab("onboarding");
  }, [id, requestedTab, tab]);
  const join = async () => {
    try {
      if (!professionalRole) return;
      setFailure("");
      const result = project?.pendingInviteId ? await acceptInvite(id, project.pendingInviteId, professionalRole) : approvalRequired ? await requestJoin(id, professionalRole, Boolean(warning)) : await joinBuild(id, Boolean(warning), professionalRole);
      if (result?.shouldWarn) { setWarning(result.message || "Check that you have time for this project alongside your existing commitments."); return; }
      setJoining(false);
      if (approvalRequired) toast.success("Join request submitted", "The project owner or a lead will review your request.");
      else { toast.success("Joined project", "Review your team onboarding and choose a first task."); openTab("onboarding"); }
    } catch (error) { setFailure(error instanceof Error ? error.message : "Please try again."); }
  };
  const withdraw = async () => {
    if (!pendingRequest) return;
    try { setFailure(""); await withdrawJoinRequest(id, pendingRequest.id); toast.success("Join request withdrawn"); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Could not withdraw request."); }
  };

  if (!project) return error ? <Alert type="error" showIcon title={error} action={<Button onClick={() => void loadBuild(id).catch(() => undefined)}>Try again</Button>}/> : <Skeleton active paragraph={{ rows: 8 }}/>;

  return <div className={styles.page} data-ai-page="build-workspace">
    <Link href={project.isMember ? "/app/work" : "/app/explore"} className={styles.back}><ArrowLeft size={15}/>{project.isMember ? "My projects" : "Find a project"}</Link>
    {error && <Alert type="error" title={error} showIcon/>}
    {!joining && failure && <Alert type="error" title={failure} showIcon />}
    <header className={styles.header}>
      <div><h1 className={styles.heading}>{project.title}</h1><div className={styles.meta}><span>{admissionPolicyLabel(project.admissionPolicy, project.isPublic)}</span><span>{project.estimatedHoursPerWeek}h / week</span><span>{project.members.length} {project.members.length === 1 ? "member" : "members"}</span><span>{complete(project.status) ? "Completed" : "Active"}</span></div></div>
      <div className={styles.actionRow}>
        {project.pendingInviteId && !project.isMember ? <Button type="primary" onClick={() => setJoining(true)}>Accept invitation</Button> : !project.isMember && pendingRequest ? <Button loading={isPending} onClick={() => void withdraw()}>Withdraw request</Button> : !project.isMember && project.isPublic && !complete(project.status) ? <Button type="primary" onClick={() => setJoining(true)}>{approvalRequired ? "Request to join" : "Join project"}</Button> : null}
        {project.isMember && <Button onClick={() => openTab("settings")}>Project settings</Button>}
      </div>
    </header>
    {!project.isMember && project.myJoinRequest && <Alert type="info" title={joinRequestStatusLabel(project.myJoinRequest.status)} description={project.myJoinRequest.decisionReason || (pendingRequest ? "Your request is waiting for a project owner or lead to review it." : undefined)} showIcon />}
    <ProjectSectionNavigation active={tab} onChange={key => openTab(key)} sections={[...(project.isMember && project.memberOnboarding ? [{key:"onboarding",label:"Onboarding"}] : []), { key: "board", label: "Work items" }, { key: "overview", label: "Overview" }, ...(project.isMember ? [{key:"planning",label:"Planning"}] : []), { key: "team", label: "Team" }, { key: "resources", label: "Resources" }, ...(project.isMember ? [{key:"work",label:"Work & feedback"},...(canViewPerformance ? [{key:"performance",label:"Performance reviews"}] : []),{key:"settings",label:"Settings"}] : [])]}/>
    {project.isMember && project.memberOnboarding && !project.memberOnboarding.completedAtUtc && tab !== "onboarding" && <Alert type="info" title="Finish your team onboarding" action={<Button onClick={() => openTab("onboarding")}>View checklist</Button>} />}
    {tab === "onboarding" && project.isMember && project.memberOnboarding && <MemberOnboarding key={project.id} project={project} openTab={openTab} />}
    {tab === "overview" && <ProjectOverview project={project} openTasks={() => openTab("board")} openPlanning={() => openTab("planning")}/>}
    {tab === "planning" && project.isMember && <PlanningWorkspace key={id} project={project} initialRevisionId={query.get("revision") ?? undefined} openWorkItems={() => openTab("board")} />}
    {tab === "board" && <BuildBoard project={project} focusedTaskId={focusedTask?.id} initialQuality={query.get("quality") === "1"}
      onOpen={task => openTab("board", task.id)} onOpenRelated={taskId => router.replace(`/app/build/${id}?tab=board&task=${taskId}&quality=1`, {scroll:false})}
      onClose={() => openTab("board")} onShare={task => openTab("work", task?.id)}/>}
    {tab === "team" && <ProjectTeam project={project}/>}
    {tab === "resources" && (project.isMember ? <ProjectKnowledgeWorkspace projectId={id} canEdit/> : <p className={ui.muted}>Join this project to access setup notes, decisions, and team resources.</p>)}

    {tab === "work" && project.isMember && <ProjectProgress key={`${id}-${focusedTask?.id || "general"}`} projectId={id} developerId={project.currentDeveloperId} canReview initialWork={focusedTask ? {id:focusedTask.id,title:focusedTask.title,summary:focusedTask.description || focusedTask.acceptanceCriteria} : undefined}/>}
    {tab === "performance" && canViewPerformance && <PerformanceReviews key={id} project={project}/>}
    {tab === "settings" && project.isMember && <ProjectSettings project={project}/>}
    {tab === "board" && project.canManage && project.members.length === 1 && !complete(project.status) && <p className={ui.small}>Ready to build together? <Button type="link" onClick={() => openTab("team")}>Invite a teammate</Button></p>}
    <Modal title={`${approvalRequired ? "Request to join" : "Join"} ${project.title}?`} open={joining} onCancel={() => { if (!isPending) { setJoining(false); setWarning(""); setConfirmed(false); setProfessionalRole(undefined); } }} onOk={() => void join()} confirmLoading={isPending} okText={approvalRequired ? (warning ? "Confirm and request" : "Send request") : warning ? "Confirm and join" : project.pendingInviteId ? "Accept invitation" : "Join project"} okButtonProps={{ disabled: !confirmed || !professionalRole }}>
      <div className={ui.stack}><p className={ui.muted}>The team expects around {project.estimatedHoursPerWeek} hours per person each week.</p>
        <label htmlFor="join-professional-role">Choose your project role</label>
        <Select id="join-professional-role" aria-label="Choose your project role" virtual={false} value={professionalRole} onChange={setProfessionalRole} options={roleOptions(project.roleSlots)} placeholder="Choose a professional role" />
        {warning && <Alert type="warning" showIcon title="Check your current workload" description={warning}/>}
        <Checkbox checked={confirmed} onChange={event => setConfirmed(event.target.checked)}>I can contribute {project.estimatedHoursPerWeek} hours a week.</Checkbox>
        {failure && <Alert type="error" title={failure}/>}<p className={ui.small}>If your availability changes, you can leave the project with a handover note.</p>
      </div>
    </Modal>
  </div>;
};

const BuildPage = () => <Suspense fallback={<Skeleton active/>}><BuildWorkspacePage/></Suspense>;
export default BuildPage;
