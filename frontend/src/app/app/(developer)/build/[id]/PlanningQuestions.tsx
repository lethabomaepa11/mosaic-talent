"use client";

import { Alert, Button, Input, Modal, Tag } from "antd";
import { useRef, useState } from "react";
import type { PlanningQuestion } from "@/providers/build-provider/planning";
import { useBuildActions } from "@/providers/build-provider";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";

export const PlanningQuestions = ({ projectId, questions, canContribute, memberName, onSaved }: {
  projectId: string; questions: PlanningQuestion[]; canContribute: boolean;
  memberName: (id: string) => string; onSaved: (question: PlanningQuestion) => void;
}) => {
  const { styles } = useJourneyStyles();
  const { styles: pageStyles } = useStyles();
  const { askPlanningQuestion, answerPlanningQuestion } = useBuildActions();
  const [editing, setEditing] = useState<"new" | PlanningQuestion>();
  const [text, setText] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const open = (value: "new" | PlanningQuestion) => { setEditing(value); setText(""); setFailure(""); };
  const save = async () => {
    if (!editing || lock.current) return;
    lock.current = true; setBusy(true); setFailure("");
    try {
      const saved = editing === "new" ? await askPlanningQuestion(projectId, text)
        : await answerPlanningQuestion(projectId, editing.id, editing.version, text);
      onSaved(saved); setEditing(undefined);
    } catch (error) { setFailure(error instanceof Error ? error.message : "Unable to save the clarification."); }
    finally { lock.current = false; setBusy(false); }
  };
  return <section className={styles.stack} aria-label="Requirement clarifications">
    <div className={styles.sectionHeader}><div><h2 className={styles.sectionTitle}>Requirement clarifications</h2><p className={styles.muted}>Ask questions about ambiguous requirements and record the team’s answers.</p></div>
      {canContribute && <Button onClick={() => open("new")}>Ask question</Button>}
    </div>
    {!questions.length && <p className={styles.muted}>No questions recorded yet.</p>}
    {questions.map(question => <article className={styles.panel} key={question.id}>
      <div className={styles.sectionHeader}><strong>{memberName(question.askedByDeveloperId)}</strong><Tag color={question.answer ? "green" : "gold"}>{question.answer ? "Answered" : "Open"}</Tag></div>
      <p className={pageStyles.prose}>{question.question}</p>
      {question.answer && <div className={styles.stack}><strong>Answer from {memberName(question.answeredByDeveloperId ?? "")}</strong><p className={pageStyles.prose}>{question.answer}</p></div>}
      {!question.answer && canContribute && <Button onClick={() => open(question)}>Answer question</Button>}
    </article>)}
    <Modal title={editing === "new" ? "Ask a requirement question" : "Answer requirement question"} open={Boolean(editing)}
      onCancel={() => { if (!busy) setEditing(undefined); }} onOk={() => void save()} confirmLoading={busy}
      okText={editing === "new" ? "Ask question" : "Save answer"} okButtonProps={{ disabled: text.trim().length < 5 }}>
      <div className={styles.stack}>
        {editing && editing !== "new" && <p className={pageStyles.prose}>{editing.question}</p>}
        <label htmlFor="planning-clarification">{editing === "new" ? "Question" : "Answer"}</label>
        <Input.TextArea id="planning-clarification" rows={4} maxLength={2000} value={text} onChange={event => setText(event.target.value)} />
        {failure && <Alert type="error" title={failure} />}
      </div>
    </Modal>
  </section>;
};
