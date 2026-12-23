"use client";

import { Alert, Button, Skeleton, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { useBuildActions } from "@/providers/build-provider";
import type { BuildProject, BuildTask } from "@/providers/build-provider/context";
import { defectStateLabel, testOutcomeLabel, type AcceptanceTest, type QualityWorkspace, type TestRun } from "@/providers/build-provider/quality";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";
import { professionalRoleLabel } from "@/lib/careerRoles";
import { QualityDefinitionForm, type QualityDefinition } from "./QualityDefinitionForm";
import { TestRunForm, type TestRunDraft } from "./TestRunForm";

const ResultList = ({ runs, name }: { runs: TestRun[]; name: (id: string) => string }) => {
  const { styles: ui } = useJourneyStyles();
  const { styles } = useStyles();
  if (!runs.length) return <p className={ui.muted}>No results recorded yet.</p>;
  return <div className={ui.stack}>{runs.map(run => <article key={run.id} className={ui.softPanel}>
    <div className={ui.sectionHeader}><Tag color={run.outcome === 0 ? "green" : run.outcome === 1 ? "red" : "orange"}>{testOutcomeLabel(run.outcome)}</Tag>
      <Typography.Text type="secondary">{name(run.testerDeveloperId)} · {professionalRoleLabel(run.testerProfessionalRole ?? undefined)} · {new Date(run.executedAtUtc).toLocaleString()}</Typography.Text></div>
    {run.isSelfVerification && <Tag>Self verification</Tag>}
    <p className={styles.prose}>{run.actualResult}</p>
    {run.evidenceUrl && /^https?:\/\//i.test(run.evidenceUrl) && <a className={ui.link} href={run.evidenceUrl} target="_blank" rel="noopener noreferrer">View test evidence</a>}
  </article>)}</div>;
};

export const WorkItemQuality = ({ project, task, onOpenRelated, onChanged }: {
  project: BuildProject; task: BuildTask; onOpenRelated: (id: string) => void; onChanged: () => Promise<void>;
}) => {
  const { styles: ui } = useJourneyStyles();
  const { styles } = useStyles();
  const { loadQualityWorkspace, reportDefect, defineAcceptanceTest, markDefectReady, recordTestRun } = useBuildActions();
  const [workspace, setWorkspace] = useState<QualityWorkspace>();
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [definition, setDefinition] = useState<"defect" | "test">();
  const [runMode, setRunMode] = useState<AcceptanceTest | "retest">();
  const load = async () => {
    try { setWorkspace(await loadQualityWorkspace(project.id, task.id)); setFailure(""); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to load quality evidence."); }
  };
  useEffect(() => {
    let active = true;
    loadQualityWorkspace(project.id, task.id)
      .then(result => { if (active) { setWorkspace(result); setFailure(""); } })
      .catch(error => { if (active) setFailure(error instanceof Error ? error.message : "Unable to load quality evidence."); });
    return () => { active = false; };
  }, [project.id, task.id, task.assignedMemberId, task.defectState, task.status, loadQualityWorkspace]);
  if (!workspace) return failure ? <Alert type="error" title={failure} action={<Button onClick={() => void load()}>Retry</Button>} /> : <Skeleton active />;
  const name = (id: string) => project.members.find(member => member.id === id)?.name ?? "Teammate";
  const saveDefinition = async (input: QualityDefinition) => {
    if (definition === "defect") {
      const id = await reportDefect({ projectId: project.id, workItemId: task.id, requestId: input.requestId, title: input.title,
        reproductionSteps: input.steps, expectedResult: input.expectedResult, actualResult: input.actualResult });
      setDefinition(undefined);
      onOpenRelated(id);
    } else {
      await defineAcceptanceTest({ projectId: project.id, workItemId: task.id, requestId: input.requestId,
        title: input.title, steps: input.steps, expectedResult: input.expectedResult });
      setDefinition(undefined); await load(); await onChanged();
    }
  };
  const saveRun = async (input: TestRunDraft) => {
    if (!runMode) return;
    await recordTestRun({ ...input, projectId: project.id, workItemId: task.id,
      acceptanceTestId: runMode === "retest" ? undefined : runMode.id, expectedVersion: workspace.version });
    setRunMode(undefined); await load(); await onChanged();
  };
  const ready = async () => {
    if (busy) return;
    setBusy(true); setFailure("");
    try { await markDefectReady(project.id, task.id, workspace.version); await load(); await onChanged(); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Unable to mark the fix ready."); }
    finally { setBusy(false); }
  };
  const defect = workspace.defect;
  return <section className={ui.stack} aria-label="Quality and test evidence">
    {failure && <Alert type="error" title={failure} action={<Button onClick={() => void load()}>Retry</Button>} />}
    <div className={ui.sectionHeader}><h2 className={ui.sectionTitle}>Quality and testing</h2>
      {workspace.canReportDefect && <Button type="primary" onClick={() => setDefinition("defect")}>Report defect</Button>}
    </div>
    {defect && <section className={ui.panel} aria-label="Defect details">
      <div className={ui.stack}><div className={ui.sectionHeader}><h3 className={ui.sectionTitle}>Defect details</h3>
        <Tag color={defect.state === 3 ? "green" : defect.state === 2 ? "red" : "gold"}>{defectStateLabel(defect.state)}</Tag></div>
        <div><p className={ui.small}>Affected work item</p><Button type="link" onClick={() => onOpenRelated(defect.affectedWorkItemId)}>{defect.affectedTitle}</Button></div>
        <p className={ui.small}>Reported by {name(defect.reportedByDeveloperId ?? "")}</p>
        <strong>Reproduction steps</strong><p className={styles.prose}>{defect.reproductionSteps}</p>
        <strong>Expected result</strong><p className={styles.prose}>{defect.expectedResult}</p>
        <strong>Actual result</strong><p className={styles.prose}>{defect.actualResult}</p>
        <div className={ui.row}>
          {workspace.canMarkReady && <Button type="primary" loading={busy} onClick={() => void ready()}>Mark ready for retest</Button>}
          {workspace.canRetest && <Button type="primary" onClick={() => setRunMode("retest")}>Retest defect</Button>}
        </div>
        <h3 className={ui.sectionTitle}>Retest results</h3>
        <ResultList runs={workspace.testRuns.filter(run => !run.acceptanceTestId)} name={name} />
      </div>
    </section>}
    {!defect && <section className={ui.stack} aria-label="Linked defects">
      <h3 className={ui.sectionTitle}>Linked defects</h3>
      {!workspace.linkedDefects.length && <p className={ui.muted}>No linked defects.</p>}
      {workspace.linkedDefects.map(item => <div key={item.id} className={ui.sectionHeader}>
        <button type="button" className={styles.workItemTitle} onClick={() => onOpenRelated(item.id)}>{item.title}</button>
        <Tag color={item.state === 3 ? "green" : "gold"}>{defectStateLabel(item.state)}</Tag>
      </div>)}
    </section>}
    <section className={ui.stack} aria-label="Acceptance tests">
      <div className={ui.sectionHeader}><h3 className={ui.sectionTitle}>Acceptance tests</h3>{workspace.canDefineTest && <Button onClick={() => setDefinition("test")}>Add acceptance test</Button>}</div>
      {!workspace.acceptanceTests.length && <p className={ui.muted}>No reusable acceptance tests have been defined.</p>}
      {workspace.acceptanceTests.map(test => <article key={test.id} className={ui.panel} aria-label={test.title}>
        <div className={ui.stack}><div className={ui.sectionHeader}><strong>{test.title}</strong>{workspace.canRunTests && <Button onClick={() => setRunMode(test)}>Record test result</Button>}</div>
          <p className={ui.small}>Defined by {name(test.authorDeveloperId)}</p>
          <strong>Test steps</strong><p className={styles.prose}>{test.steps}</p>
          <strong>Expected result</strong><p className={styles.prose}>{test.expectedResult}</p>
          <ResultList runs={workspace.testRuns.filter(run => run.acceptanceTestId === test.id)} name={name} />
        </div>
      </article>)}
    </section>
    {definition && <QualityDefinitionForm key={definition} defect={definition === "defect"} close={() => setDefinition(undefined)} save={saveDefinition} />}
    {runMode && <TestRunForm key={runMode === "retest" ? "retest" : runMode.id} retest={runMode === "retest"}
      title={runMode === "retest" ? task.title : runMode.title} expected={runMode === "retest" ? defect?.expectedResult ?? "" : runMode.expectedResult}
      close={() => setRunMode(undefined)} save={saveRun} />}
  </section>;
};
