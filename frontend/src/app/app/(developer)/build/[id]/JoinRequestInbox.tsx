"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Input, Modal } from "antd";
import { useBuildActions } from "@/providers/build-provider";
import type { ProjectJoinRequest } from "@/lib/projectAdmission";
import { professionalRoleLabel } from "@/lib/careerRoles";
import { useJourneyStyles } from "@/components/journey/styles";

export const JoinRequestInbox = ({ projectId, canApprove }: { projectId: string; canApprove: boolean }) => {
  const [requests, setRequests] = useState<ProjectJoinRequest[]>([]);
  const [decision, setDecision] = useState<{ request: ProjectJoinRequest; approve: boolean }>();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const { loadJoinRequests, reviewJoinRequest } = useBuildActions();
  const { styles } = useJourneyStyles();
  const load = async () => {
    try { setRequests(await loadJoinRequests(projectId)); setFailure(""); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Could not load join requests."); }
  };
  useEffect(() => {
    let active = true;
    loadJoinRequests(projectId)
      .then(items => {
        if (active) {
          setRequests(items);
          setFailure("");
        }
      })
      .catch(error => {
        if (active) {
          setFailure(error instanceof Error ? error.message : "Could not load join requests.");
        }
      });
    return () => { active = false; };
  }, [loadJoinRequests, projectId]);
  const decide = async () => {
    if (!decision || busy) return;
    setBusy(true); setFailure("");
    try {
      await reviewJoinRequest(projectId, decision.request.id, decision.approve, reason.trim());
      setDecision(undefined); await load();
    } catch (error) { setFailure(error instanceof Error ? error.message : "Could not review the request."); }
    finally { setBusy(false); }
  };
  const pending = requests.filter(request => request.status === 0);
  return <section className={styles.panel} aria-label="Join requests">
    <h3 className={styles.sectionTitle}>Join requests ({pending.length})</h3>
    {!pending.length && <p className={styles.small}>No pending requests.</p>}
    {pending.map(request => <div key={request.id} className={styles.sectionHeader}>
      <div><strong>{request.applicantName || "Member"}</strong><p className={styles.small}>{professionalRoleLabel(request.professionalRole)}</p></div>
      <div className={styles.row}>
        <Button type="primary" disabled={!canApprove} onClick={() => { setDecision({ request, approve: true }); setReason(""); setFailure(""); }}>Approve</Button>
        <Button onClick={() => { setDecision({ request, approve: false }); setReason(""); setFailure(""); }}>Decline</Button>
      </div>
    </div>)}
    {failure && !decision && <Alert type="error" title={failure} action={<Button onClick={() => void load()}>Retry</Button>} />}
    <Modal open={!!decision} title={`${decision?.approve ? "Approve" : "Decline"} join request?`} confirmLoading={busy} onCancel={() => { if (!busy) setDecision(undefined); }} onOk={() => void decide()} okText={decision?.approve ? "Approve" : "Decline"}>
      <div className={styles.stack}>
        <p>{decision?.request.applicantName || "This applicant"} has asked to join as {professionalRoleLabel(decision?.request.professionalRole)}.</p>
        <label htmlFor="join-decision-reason">Decision note (optional)</label>
        <Input.TextArea id="join-decision-reason" rows={3} maxLength={600} value={reason} onChange={event => setReason(event.target.value)} />
        {failure && <Alert type="error" title={failure} />}
      </div>
    </Modal>
  </section>;
};
