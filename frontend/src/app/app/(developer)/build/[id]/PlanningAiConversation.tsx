"use client";

import { Alert, Button, Input } from "antd";
import { useRef, useState } from "react";
import { useBuildActions } from "@/providers/build-provider";
import type { PlanningAiMessage } from "@/providers/build-provider/planning";
import { useStyles } from "./style";

export const PlanningAiConversation = ({ projectId, messages, canContribute, onMessage, onProposal }: {
  projectId: string; messages: PlanningAiMessage[]; canContribute: boolean;
  onMessage: (message: PlanningAiMessage) => void; onProposal: (message: PlanningAiMessage) => void;
}) => {
  const { styles } = useStyles();
  const { askAiBusinessAnalyst } = useBuildActions();
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const request = useRef<{ id: string; question: string } | undefined>(undefined);
  const running = useRef(false);

  const send = async (text: string) => {
    if (running.current || text.trim().length < 5) return;
    running.current = true; setBusy(true); setFailure("");
    if (request.current?.question !== text) request.current = { id: crypto.randomUUID(), question: text };
    try {
      const message = await askAiBusinessAnalyst(projectId, request.current.id, text);
      onMessage(message); request.current = undefined; setQuestion("");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Could not send the question. Try again.");
    } finally { setBusy(false); running.current = false; }
  };
  return <section className={styles.aiConversation} aria-label="AI Business Analyst">
    <header><h2>AI Business Analyst</h2><p>Ask about scenario requirements or acceptance criteria. Suggestions need your review before they become part of your plan.</p></header>
    {messages.map(message => <article key={message.id}>
      <div><strong>You</strong><p>{message.question}</p></div>
      <div><strong>AI Business Analyst{message.provider ? ` · ${message.provider}` : ""}</strong>
        {message.failed ? <Alert type="warning" title="No response received" description="Your question is saved. Try again when the AI service is available."
          action={canContribute && <Button size="small" disabled={busy} onClick={() => void send(message.question)}>Retry</Button>} />
          : <p>{message.reply}</p>}
      </div>
      {!message.failed && (message.proposedRequirements || message.proposedAcceptanceTests) && <div className={styles.aiProposal}>
        {message.proposedRequirements && <div><strong>Proposed requirements</strong><p>{message.proposedRequirements}</p></div>}
        {message.proposedAcceptanceTests && <div><strong>Proposed acceptance tests</strong><p>{message.proposedAcceptanceTests}</p></div>}
        {canContribute && <Button onClick={() => onProposal(message)}>Review proposal in plan</Button>}
      </div>}
    </article>)}
    {canContribute && <form onSubmit={event => { event.preventDefault(); void send(question); }}>
      <label htmlFor="ai-ba-question">Ask the AI Business Analyst</label>
      <Input.TextArea id="ai-ba-question" value={question} maxLength={2000} rows={3} placeholder="What should happen when a stock count differs from the ledger?"
        disabled={busy} onChange={event => setQuestion(event.target.value)} />
      <Button type="primary" htmlType="submit" loading={busy} disabled={question.trim().length < 5}>Send question</Button>
      {failure && <Alert type="error" title={failure} />}
    </form>}
  </section>;
};
