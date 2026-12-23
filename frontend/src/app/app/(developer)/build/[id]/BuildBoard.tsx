"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Button, Checkbox, Input, Modal, Segmented, Select, Tabs, Tag } from "antd";
import { Plus } from "lucide-react";
import type { BuildProject, BuildTask } from "@/providers/build-provider/context";
import { useBuildActions, useBuildState } from "@/providers/build-provider";
import { toast } from "@/components/providers";
import { complete } from "@/lib/buildJourney";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";
import { useAuthState } from "@/providers/auth-provider";
import { useFormRecovery } from "@/lib/useFormRecovery";
import { TaskAssignment } from "./TaskAssignment";
import { PROFESSIONAL_ROLES, professionalRoleLabel, type ProfessionalRole } from "@/lib/careerRoles";
import { WorkItemDrawer } from "./WorkItemDrawer";
import { defectStateLabel } from "@/providers/build-provider/quality";

export const BuildBoard = ({ project, onShare, focusedTaskId, initialQuality, onOpen, onOpenRelated, onClose }: { project: BuildProject; onShare: (task?: BuildTask) => void; focusedTaskId?: string; initialQuality?: boolean; onOpen: (task: BuildTask) => void; onOpenRelated: (id: string) => void; onClose: () => void }) => {
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("Board");
  const [failure, setFailure] = useState("");
  const lock = useRef(false);
  const { user } = useAuthState();
  const draft = useFormRecovery(user ? `${user.userId}.${project.id}.new-task` : "", {title:"",description:"",criteria:"",starter:true, professionalRole: undefined as ProfessionalRole | undefined});
  const { title, description, criteria, starter, professionalRole } = draft.values;
  const { styles } = useStyles();
  const { styles: ui } = useJourneyStyles();
  const { createTask, claimTask, setTaskStatus } = useBuildActions();
  const { isPending } = useBuildState();
  useEffect(() => { if (focusedTaskId) document.getElementById(`task-${focusedTaskId}`)?.scrollIntoView({block:"center"}); }, [focusedTaskId]);

  const finished = complete(project.status);
  const focused = project.tasks.find(task => task.id === focusedTaskId);
  const tasks = project.tasks.filter(task => filter === "mine" ? task.assignedMemberId === project.currentDeveloperId : filter === "unassigned" ? !task.assignedMemberId : true);
  const act = async (operation: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    try { setFailure(""); await operation(); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Please try again."); }
    finally { lock.current = false; }
  };
  const save = async () => {
    if (lock.current) return;
    lock.current = true;
    try {
      setFailure("");
      await createTask({ projectId: project.id, title, description, acceptanceCriteria: criteria, isStarterTask: starter, professionalRole });
      setAdding(false); draft.clear();
      toast.success("Work item added", "The item is available in your project.");
    } catch (error) { setFailure(error instanceof Error ? error.message : "The work item could not be saved."); }
    finally { lock.current = false; }
  };

  return <section className={ui.stack} aria-label="Project work items">
    <div className={ui.sectionHeader}>
      <h2 className={ui.sectionTitle}>Work items</h2>
      {project.isMember && <div className={ui.row}><Button onClick={() => onShare()}>Share work</Button>{!finished && <Button type="primary" icon={<Plus size={16}/>} onClick={() => setAdding(true)}>Add work item</Button>}</div>}
    </div>
    <div className={styles.workItemToolbar}>
      <Tabs activeKey={filter} onChange={setFilter} items={[{key:"all",label:"All work items"}, ...(project.isMember ? [{key:"mine",label:"My work items"}] : []), {key:"unassigned",label:"Unassigned"}]} />
      <Segmented aria-label="Work item view" value={view} onChange={setView} options={["Board", "List"]} />
    </div>
    {failure && !adding && <Alert type="error" title={failure} showIcon/>}
    {!project.isMember && <p className={ui.small}>Browse work items. Join the project to contribute.</p>}
    {!tasks.length && <p className={ui.muted}>{project.tasks.length ? "No work items match this view." : "No work items have been added yet."}</p>}
    {view === "List" ? <div className={styles.workItemList} aria-label="Work item list">
      {tasks.map(task => <article className={styles.workItemListRow} key={task.id} id={`task-${task.id}`}>
        <div><h3>{project.isMember ? <button type="button" className={styles.workItemTitle} onClick={() => onOpen(task)}>{task.title}</button> : task.title}</h3><span className={ui.small}>{professionalRoleLabel(task.professionalRole)}</span>{task.affectedWorkItemId && <div><Tag color="orange">Defect · {defectStateLabel(task.defectState)}</Tag></div>}</div>
        <Tag>{task.status === "in-progress" ? "In progress" : task.status === "done" ? "Done" : "To do"}</Tag>
        <span className={ui.small}>{task.assignedMemberName || "Unassigned"}{task.assignedMemberId === project.currentDeveloperId ? " (you)" : ""}</span>
        {project.isMember && <Button onClick={() => onOpen(task)}>Open item</Button>}
      </article>)}
    </div> : <div className={styles.board}>{[{ key: "todo", label: "To do" }, { key: "in-progress", label: "In progress" }, { key: "done", label: "Done" }].map(column => {
      const columnTasks = tasks.filter(task => task.status === column.key);
      return <section className={styles.column} data-empty={!columnTasks.length} key={column.key} aria-label={column.label}>
        <h2>{column.label} <span className={ui.small}>({columnTasks.length})</span></h2>
        {columnTasks.map(task => {
          const own = task.assignedMemberId === project.currentDeveloperId;
          return <article id={`task-${task.id}`} className={styles.task} data-focused={task.id === focusedTaskId} key={task.id}>
            {task.affectedWorkItemId && <Tag color="orange">Defect · {defectStateLabel(task.defectState)}</Tag>}
            {task.isStarterTask && task.status !== "done" && <span className={ui.small}>Good first work item</span>}
            {task.professionalRole && <span className={ui.small}>{professionalRoleLabel(task.professionalRole)}</span>}
            <h3>{project.isMember ? <button type="button" className={styles.workItemTitle} onClick={() => onOpen(task)}>{task.title}</button> : task.title}</h3>
            {task.description && <p className={styles.workItemSummary}>{task.description}</p>}
            <span className={ui.small}>{task.assignedMemberId ? `${task.assignedMemberName || "A teammate"}${own ? " (you)" : ""}` : "Unassigned"}</span>
            {(project.canManageWorkItems ?? project.canManage) && !finished && <TaskAssignment project={project} task={task}/>}
            {project.isMember && !finished && !task.assignedMemberId && task.status !== "done" && <Button loading={isPending} onClick={() => void act(() => claimTask(project.id, task.id))}>Assign to me</Button>}
            {project.isMember && !finished && (own || project.canManage) && task.defectState !== 1 && task.defectState !== 3 && <Select virtual={false} aria-label={`Status of ${task.title}`} disabled={isPending} value={task.status} onChange={status => void act(() => setTaskStatus(project.id, task.id, status))} options={[{ value: "todo", label: "To do" }, { value: "in-progress", label: "In progress" }, ...(!task.affectedWorkItemId ? [{ value: "done", label: "Done" }] : [])]}/>}
            {project.isMember && own && <Button onClick={() => onShare(task)}>Share work for this item</Button>}
          </article>;
        })}
        {!columnTasks.length && <p className={ui.small}>No work items.</p>}
      </section>;
    })}</div>}
    {focused && project.isMember && <WorkItemDrawer key={focused.id} project={project} task={focused} initialQuality={initialQuality} onOpenRelated={onOpenRelated} onClose={onClose} onShare={onShare} />}
    <Modal title="New work item" open={adding} onCancel={() => { if (!isPending) setAdding(false); }} onOk={() => void save()} confirmLoading={isPending} okText="Add work item" okButtonProps={{ disabled: !title.trim() || !criteria.trim() }}>
      <div className={styles.taskForm}>
        {draft.restored && <p className={ui.small}>Your unfinished work item was restored.</p>}
        <div><label htmlFor="new-task-title">Work item title</label><Input id="new-task-title" maxLength={180} placeholder="For example, Add a suburb filter" value={title} onChange={event => draft.update({title:event.target.value})}/></div>
        <div><label htmlFor="new-task-context">Description (optional)</label><Input.TextArea id="new-task-context" rows={3} maxLength={2000} value={description} onChange={event => draft.update({description:event.target.value})} placeholder="Explain the change and link to any useful files."/></div>
        <div><label htmlFor="new-task-done">Acceptance criteria</label><Input.TextArea id="new-task-done" rows={3} maxLength={2000} value={criteria} onChange={event => draft.update({criteria:event.target.value})} placeholder="How will the team know this work item is complete?"/></div>
        <Checkbox checked={starter} onChange={event => draft.update({starter:event.target.checked})}>Good first work item for a new teammate</Checkbox>
        <div><label htmlFor="new-task-role">Professional role (optional)</label><Select id="new-task-role" virtual={false} allowClear options={PROFESSIONAL_ROLES} value={professionalRole} onChange={value => draft.update({professionalRole:value})} placeholder="Open to any role" /></div>
        {failure && <Alert type="error" title={failure}/>}
      </div>
    </Modal>
  </section>;
};
