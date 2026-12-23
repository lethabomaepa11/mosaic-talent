"use client";

import { Alert, Button, Drawer, Select, Skeleton, Tabs, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import type { BuildProject, BuildTask, UpdateWorkItem, WorkItemDetails } from "@/providers/build-provider/context";
import { useBuildActions } from "@/providers/build-provider";
import { professionalRoleLabel } from "@/lib/careerRoles";
import { complete } from "@/lib/buildJourney";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";
import { TaskAssignment } from "./TaskAssignment";
import { WorkItemEditForm } from "./WorkItemEditForm";
import { WorkItemQuality } from "./WorkItemQuality";
import { defectStateLabel } from "@/providers/build-provider/quality";

export const WorkItemDrawer = ({ project, task, initialQuality, onOpenRelated, onClose, onShare }: {
  project: BuildProject; task: BuildTask; initialQuality?: boolean; onOpenRelated: (id: string) => void; onClose: () => void; onShare: (task: BuildTask) => void;
}) => {
  const { styles } = useStyles();
  const { styles: ui } = useJourneyStyles();
  const { loadWorkItemDetails, updateWorkItem, claimTask, setTaskStatus } = useBuildActions();
  const [detail, setDetail] = useState<WorkItemDetails>();
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState(initialQuality || task.affectedWorkItemId ? "quality" : "details");
  const own = task.assignedMemberId === project.currentDeveloperId;
  const finished = complete(project.status);
  const refresh = async () => {
    try { setDetail(await loadWorkItemDetails(project.id, task.id)); setFailure(""); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Could not load this item."); }
  };
  useEffect(() => {
    let active = true;
    loadWorkItemDetails(project.id, task.id).then(result => { if (active) { setDetail(result); setFailure(""); } })
      .catch(error => { if (active) setFailure(error instanceof Error ? error.message : "Could not load this item."); });
    return () => { active = false; };
  }, [project.id, task.id, task.assignedMemberId, task.status, task.title, task.description, task.acceptanceCriteria, task.professionalRole, task.isStarterTask]);
  const act = async (operation: () => Promise<void>) => {
    setBusy(true); setFailure("");
    try { await operation(); await refresh(); } catch (error) { setFailure(error instanceof Error ? error.message : "Could not save changes."); }
    finally { setBusy(false); }
  };
  const save = async (input: UpdateWorkItem) => {
    await act(async () => { await updateWorkItem(input); setEditing(false); });
  };
  return <Drawer title={task.title} open onClose={onClose} size="large" rootClassName={styles.workItemDrawer}>
    <div className={ui.stack}>
      <div className={ui.row}>
        <Tag color={task.status === "done" ? "green" : "blue"}>{task.status === "in-progress" ? "In progress" : task.status === "done" ? "Done" : "To do"}</Tag>
        {task.affectedWorkItemId && <Tag color="orange">Defect · {defectStateLabel(task.defectState)}</Tag>}
        <Tag>{professionalRoleLabel(task.professionalRole)}</Tag>
        <Typography.Text type="secondary">{task.assignedMemberName || "Unassigned"}{own ? " (you)" : ""}</Typography.Text>
      </div>
      <div className={styles.workItemActions}>
        {detail?.canEdit && !editing && <Button type="primary" onClick={() => { setEditing(true); setTab("details"); }}>Edit details</Button>}
        {(project.canManageWorkItems ?? project.canManage) && !finished && <TaskAssignment project={project} task={task} />}
        {!task.assignedMemberId && !finished && task.status !== "done" && <Button loading={busy} onClick={() => void act(() => claimTask(project.id, task.id))}>Assign to me</Button>}
        {(own || project.canManage) && !finished && task.defectState !== 1 && task.defectState !== 3 && <Select aria-label="Work item status" value={task.status} disabled={busy} onChange={status => void act(() => setTaskStatus(project.id, task.id, status))}
          options={[{ value: "todo", label: "To do" }, { value: "in-progress", label: "In progress" }, ...(!task.affectedWorkItemId ? [{ value: "done", label: "Done" }] : [])]} />}
        {tab !== "quality" && <Button onClick={() => setTab("quality")}>Tests &amp; defects</Button>}
        {own && !finished && <Button onClick={() => onShare(task)}>Share work</Button>}
      </div>
      {failure && <Alert type="error" title={failure} action={<Button onClick={() => void refresh()}>Retry</Button>} />}
      <Tabs activeKey={tab} onChange={setTab} items={[{key:"details",label:"Details"},{key:"history",label:"History"},{key:"evidence",label:"Evidence"},{key:"quality",label:"Quality"}]} />
      {tab === "quality" && <WorkItemQuality project={project} task={task} onOpenRelated={onOpenRelated} onChanged={refresh} />}
      {tab === "details" && (editing && detail ? <WorkItemEditForm key={detail.version ?? "legacy"} task={task} detail={detail} projectId={project.id} busy={busy} onSave={save} cancel={() => setEditing(false)} /> : <div className={ui.stack}>
        <section className={ui.panel}><h3 className={ui.sectionTitle}>Description</h3><p className={styles.prose}>{task.description || "No description yet."}</p></section>
        <section className={ui.panel}><h3 className={ui.sectionTitle}>Acceptance criteria</h3><p className={styles.prose}>{task.acceptanceCriteria || "No acceptance criteria yet."}</p></section>
        {detail && <p className={ui.small}>Created {new Date(detail.createdAt).toLocaleString()}{detail.lastModifiedAt ? ` · Last updated ${new Date(detail.lastModifiedAt).toLocaleString()}` : ""}</p>}
      </div>)}
      {tab === "history" && (detail ? <section className={ui.stack} aria-label="Work item history">
        {!detail.history.length && <Alert type="info" title="No recorded changes yet" description="Original creation and update dates are available in Details. New changes will appear here." />}
        <ol className={styles.workItemHistory}>{detail.history.map(entry => <li key={entry.id}>
          <div className={ui.sectionHeader}><Typography.Text strong>{entry.field}</Typography.Text><Typography.Text type="secondary">{new Date(entry.occurredAtUtc).toLocaleString()}</Typography.Text></div>
          <Typography.Text type="secondary">{entry.actorName}</Typography.Text>
          {entry.previousValue != null && <p className={styles.prose}>Previous: {entry.previousValue}</p>}
          <p className={styles.prose}>{entry.field === "Created" ? entry.newValue : `New: ${entry.newValue ?? "Cleared"}`}</p>
        </li>)}</ol>
      </section> : <Skeleton active />)}
      {tab === "evidence" && (detail ? <section className={ui.stack} aria-label="Linked work evidence">
        {!detail.evidence.length && <p className={ui.muted}>No evidence has been linked to this work item.</p>}
        {detail.evidence.map(entry => <article className={ui.panel} key={entry.id}><Typography.Link href={entry.evidenceUrl} target="_blank" rel="noreferrer">{entry.title}</Typography.Link><p className={ui.small}>{entry.authorName} · {new Date(entry.createdAt).toLocaleDateString()}</p></article>)}
      </section> : <Skeleton active />)}
    </div>
  </Drawer>;
};
