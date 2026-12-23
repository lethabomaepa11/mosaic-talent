"use client";

import { Alert, Input, Modal, Select } from "antd";
import { useRef, useState } from "react";
import type { TestOutcome } from "@/providers/build-provider/quality";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";

export interface TestRunDraft {
  requestId: string;
  outcome: TestOutcome;
  actualResult: string;
  evidenceUrl?: string;
}

export const TestRunForm = ({ title, expected, retest, close, save }: {
  title: string; expected: string; retest: boolean; close: () => void; save: (input: TestRunDraft) => Promise<void>;
}) => {
  const { styles: ui } = useJourneyStyles();
  const { styles } = useStyles();
  const [requestId] = useState(() => crypto.randomUUID());
  const [outcome, setOutcome] = useState<TestOutcome>();
  const [actualResult, setActualResult] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const lock = useRef(false);
  const submit = async () => {
    if (outcome === undefined || actualResult.trim().length < 5 || lock.current) return;
    lock.current = true; setBusy(true); setFailure("");
    try { await save({ requestId, outcome, actualResult, evidenceUrl: evidenceUrl.trim() || undefined }); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to record the result."); }
    finally { lock.current = false; setBusy(false); }
  };
  return <Modal open title={retest ? "Retest defect" : "Record test result"} onCancel={() => { if (!busy) close(); }}
    onOk={() => void submit()} okText="Save result" confirmLoading={busy} okButtonProps={{ disabled: outcome === undefined || actualResult.trim().length < 5 }}>
    <div className={styles.planningForm}>
      <div><strong>{title}</strong><p className={styles.prose}>Expected: {expected}</p></div>
      <div className={ui.stack}><label htmlFor="test-outcome">Outcome</label><Select id="test-outcome" virtual={false} value={outcome} onChange={setOutcome}
        options={[{ value: 0, label: "Pass" }, { value: 1, label: "Fail" }, { value: 2, label: "Blocked" }]} placeholder="Choose outcome" /></div>
      <div className={ui.stack}><label htmlFor="test-actual">Actual result</label><Input.TextArea id="test-actual" rows={4} maxLength={2000} value={actualResult} onChange={event => setActualResult(event.target.value)} /></div>
      <div className={ui.stack}><label htmlFor="test-evidence">Evidence link (optional)</label><Input id="test-evidence" maxLength={2048} value={evidenceUrl} onChange={event => setEvidenceUrl(event.target.value)} placeholder="https://…" /></div>
      {retest && <p className={ui.muted}>A passing result verifies the fix and completes the defect. A failed result returns it for further work.</p>}
      {failure && <Alert type="error" title={failure} />}
    </div>
  </Modal>;
};
