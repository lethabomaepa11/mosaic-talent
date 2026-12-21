"use client";

import { Button, Checkbox, Input, Select } from "antd";
import { useState } from "react";
import { PROFESSIONAL_ROLES } from "@/lib/careerRoles";
import type { BuildTask, UpdateWorkItem, WorkItemDetails } from "@/providers/build-provider/context";
import { useStyles } from "./style";
import { useJourneyStyles } from "@/components/journey/styles";

export const WorkItemEditForm = ({ projectId, task, detail, busy, onSave, cancel }: {
  projectId: string; task: BuildTask; detail: WorkItemDetails; busy: boolean;
  onSave: (input: UpdateWorkItem) => Promise<void>; cancel: () => void;
}) => {
  const { styles } = useStyles();
  const { styles: ui } = useJourneyStyles();
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [criteria, setCriteria] = useState(task.acceptanceCriteria ?? "");
  const [role, setRole] = useState(task.professionalRole);
  const [starter, setStarter] = useState(task.isStarterTask);
  return <div className={styles.taskForm}>
    <div><label htmlFor="work-item-title">Title</label><Input id="work-item-title" value={title} maxLength={180} onChange={event => setTitle(event.target.value)} /></div>
    <div><label htmlFor="work-item-description">Description</label><Input.TextArea id="work-item-description" rows={4} value={description} maxLength={2000} onChange={event => setDescription(event.target.value)} /></div>
    <div><label htmlFor="work-item-criteria">Acceptance criteria</label><Input.TextArea id="work-item-criteria" rows={4} value={criteria} maxLength={2000} onChange={event => setCriteria(event.target.value)} /></div>
    <div><label htmlFor="work-item-role">Professional role</label><Select id="work-item-role" options={PROFESSIONAL_ROLES} allowClear value={role} onChange={setRole} /></div>
    <Checkbox checked={starter} onChange={event => setStarter(event.target.checked)}>Suitable for a new teammate</Checkbox>
    <div className={ui.row}><Button type="primary" loading={busy} disabled={!title.trim()} onClick={() => void onSave({ projectId, workItemId: task.id, expectedVersion: detail.version,
      title, description, acceptanceCriteria: criteria, professionalRole: role, isStarterTask: starter })}>Save changes</Button><Button disabled={busy} onClick={cancel}>Cancel</Button></div>
  </div>;
};
