"use client";

import { Alert, Input, Modal } from "antd";
import { useRef, useState } from "react";
import { useStyles } from "./style";
import { useJourneyStyles } from "@/components/journey/styles";

export interface QualityDefinition {
  requestId: string;
  title: string;
  steps: string;
  expectedResult: string;
  actualResult: string;
}

export const QualityDefinitionForm = ({ defect, close, save }: {
  defect: boolean; close: () => void; save: (input: QualityDefinition) => Promise<void>;
}) => {
  const { styles } = useStyles();
  const { styles: ui } = useJourneyStyles();
  const [draft, setDraft] = useState<QualityDefinition>(() => ({ requestId: crypto.randomUUID(), title: "", steps: "", expectedResult: "", actualResult: "" }));
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const lock = useRef(false);
  const ready = draft.title.trim().length >= 3 && draft.steps.trim().length >= 5 && draft.expectedResult.trim().length >= 5 &&
    (!defect || draft.actualResult.trim().length >= 5);
  const submit = async () => {
    if (!ready || lock.current) return;
    lock.current = true; setBusy(true); setFailure("");
    try { await save(draft); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to save quality evidence."); }
    finally { lock.current = false; setBusy(false); }
  };
  return <Modal open title={defect ? "Report a defect" : "Define an acceptance test"} onCancel={() => { if (!busy) close(); }}
    onOk={() => void submit()} okText={defect ? "Report defect" : "Add test"} confirmLoading={busy} okButtonProps={{ disabled: !ready }}>
    <div className={styles.planningForm}>
      <p className={ui.muted}>{defect ? "Create a linked defect work item for the team to fix and retest." : "Define a reusable check that teammates can run and record."}</p>
      <div className={ui.stack}><label htmlFor="quality-title">Title</label><Input id="quality-title" maxLength={defect ? 180 : 140} value={draft.title} onChange={event => setDraft(current => ({ ...current, title: event.target.value }))} /></div>
      <div className={ui.stack}><label htmlFor="quality-steps">{defect ? "Reproduction steps" : "Test steps"}</label><Input.TextArea id="quality-steps" rows={3} maxLength={2000} value={draft.steps} onChange={event => setDraft(current => ({ ...current, steps: event.target.value }))} /></div>
      <div className={ui.stack}><label htmlFor="quality-expected">Expected result</label><Input.TextArea id="quality-expected" rows={3} maxLength={2000} value={draft.expectedResult} onChange={event => setDraft(current => ({ ...current, expectedResult: event.target.value }))} /></div>
      {defect && <div className={ui.stack}><label htmlFor="quality-actual">Actual result</label><Input.TextArea id="quality-actual" rows={3} maxLength={2000} value={draft.actualResult} onChange={event => setDraft(current => ({ ...current, actualResult: event.target.value }))} /></div>}
      {failure && <Alert type="error" title={failure} />}
    </div>
  </Modal>;
};
