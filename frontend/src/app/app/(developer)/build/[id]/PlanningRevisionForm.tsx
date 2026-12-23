"use client";

import { Alert, Button, Input, Modal } from "antd";
import { useRef, useState } from "react";
import type { PlanningAiMessage, PlanningContent, PlanningRevision, SubmitPlanningRevision } from "@/providers/build-provider/planning";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";

const fields: { key: keyof PlanningContent; label: string; maxLength: number; required?: boolean; placeholder: string }[] = [
  { key: "title", label: "Plan title", maxLength: 140, required: true, placeholder: "Inventory management plan" },
  { key: "requirements", label: "Requirements", maxLength: 3000, required: true, placeholder: "What needs to be achieved and for whom?" },
  { key: "assumptions", label: "Assumptions", maxLength: 3000, placeholder: "What needs to be confirmed?" },
  { key: "domainModel", label: "Domain model / ERD", maxLength: 3000, placeholder: "Describe entities, relationships, aggregates or key business rules." },
  { key: "architectureDecisions", label: "Architecture and decisions", maxLength: 3000, placeholder: "Explain the options, trade-offs and decisions." },
  { key: "acceptanceTests", label: "Acceptance tests", maxLength: 3000, required: true, placeholder: "Describe observable outcomes that can be tested." },
  { key: "artifactUrl", label: "Diagram or document link", maxLength: 2048, placeholder: "https://… (optional; e.g. a shared ERD or project resource)" },
  { key: "selfReview", label: "Reflection", maxLength: 2000, required: true, placeholder: "Explain your reasoning and what feedback would help." },
];

export const PlanningRevisionForm = ({ projectId, previous, proposal, close, submit }: {
  projectId: string; previous?: PlanningRevision; proposal?: PlanningAiMessage; close: () => void;
  submit: (input: SubmitPlanningRevision) => Promise<void>;
}) => {
  const { styles: ui } = useJourneyStyles();
  const { styles } = useStyles();
  const [draft, setDraft] = useState<PlanningContent>(() => ({
    title: previous?.title ?? "", requirements: previous?.requirements ?? proposal?.proposedRequirements ?? "", assumptions: previous?.assumptions ?? "",
    domainModel: previous?.domainModel ?? "", architectureDecisions: previous?.architectureDecisions ?? "",
    acceptanceTests: previous?.acceptanceTests ?? proposal?.proposedAcceptanceTests ?? "", artifactUrl: previous?.artifactUrl ?? "", selfReview: previous?.selfReview ?? "",
  }));
  const [requestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const lock = useRef(false);
  const ready = draft.title.trim().length >= 3 && draft.requirements.trim().length >= 10 &&
    draft.acceptanceTests.trim().length >= 10 && draft.selfReview.trim().length >= 10;
  const save = async () => {
    if (!ready || lock.current) return;
    lock.current = true; setBusy(true); setFailure("");
    try { await submit({ ...draft, projectId, requestId, previousRevisionId: previous?.id, sourceAiMessageId: proposal?.id }); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to submit this plan."); }
    finally { lock.current = false; setBusy(false); }
  };
  return <Modal title={previous ? `Revise plan · version ${previous.revisionNumber + 1}` : "Submit a planning artifact"} open
    width={680} onCancel={() => { if (!busy) close(); }} onOk={() => void save()} confirmLoading={busy} okText="Submit plan"
    okButtonProps={{ disabled: !ready }}>
    <div className={styles.planningForm}>
      <p className={ui.muted}>You can submit a plan with written analysis and design evidence. Each submission is preserved as a reviewable version.</p>
      {proposal && <Alert type="info" title="Review AI BA proposal" description={<div className={styles.aiProposal}>
        {proposal.proposedRequirements && <div><strong>Suggested requirements</strong><p>{proposal.proposedRequirements}</p><Button size="small" onClick={() => setDraft(current => ({ ...current, requirements: proposal.proposedRequirements! }))}>Use suggested requirements</Button></div>}
        {proposal.proposedAcceptanceTests && <div><strong>Suggested acceptance tests</strong><p>{proposal.proposedAcceptanceTests}</p><Button size="small" onClick={() => setDraft(current => ({ ...current, acceptanceTests: proposal.proposedAcceptanceTests! }))}>Use suggested tests</Button></div>}
        <p>Review and edit your plan before submitting. The proposal source will be recorded.</p>
      </div>} />}
      {fields.map(field => <div className={ui.stack} key={field.key}>
        <label htmlFor={`plan-${field.key}`}>{field.label}{field.required ? " *" : " (optional)"}</label>
        {field.key === "title" || field.key === "artifactUrl"
          ? <Input id={`plan-${field.key}`} maxLength={field.maxLength} placeholder={field.placeholder} value={draft[field.key]}
            onChange={event => setDraft(current => ({ ...current, [field.key]: event.target.value }))} />
          : <Input.TextArea id={`plan-${field.key}`} rows={3} maxLength={field.maxLength} placeholder={field.placeholder} value={draft[field.key]}
            onChange={event => setDraft(current => ({ ...current, [field.key]: event.target.value }))} />}
      </div>)}
      {failure && <Alert type="error" title={failure} />}
    </div>
  </Modal>;
};
