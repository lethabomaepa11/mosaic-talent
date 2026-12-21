"use client";

import { useRef, useState } from "react";
import { Alert, Button, Modal, Tag } from "antd";
import { useBuildActions } from "@/providers/build-provider";
import type { BuildProject } from "@/providers/build-provider/context";
import { useJourneyStyles } from "@/components/journey/styles";
import { useStyles } from "./style";

const phases = ["Brief", "Planning", "Delivery", "Review", "Completed"];

export const IndustryScenarioOverview = ({ project, openPlanning }: { project: BuildProject; openPlanning: () => void }) => {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const lock = useRef(false);
  const { styles } = useStyles();
  const { styles: ui } = useJourneyStyles();
  const { advanceIndustryScenario } = useBuildActions();
  const progress = project.industryScenario;
  if (!progress) return null;
  const { scenario, planningOnly, phase } = progress;
  const sequence = phases.map((label, index) => ({ label, index })).filter(item => !planningOnly || item.index !== 2);
  const allDone = project.tasks.length > 0 && project.tasks.every(task => task.status === "done");
  const readyToComplete = allDone || (planningOnly && project.hasPlanningEvidence === true);
  const next = sequence.find(item => item.index > phase);
  const advance = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setFailure("");
    try { await advanceIndustryScenario(project.id, phase); setConfirming(false); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Please try again."); }
    finally { lock.current = false; setBusy(false); }
  };
  return <section className={ui.panel} aria-label="Industry scenario progress">
    <h2 className={ui.sectionTitle}>Industry scenario</h2>
    <div className={ui.row}><Tag color="blue">{planningOnly ? "Planning only" : "Plan and implement"}</Tag><Tag>{phases[phase]}</Tag></div>
    <ol className={styles.scenarioPhases}>{sequence.map(item => <li key={item.index} aria-current={item.index === phase ? "step" : undefined} data-reached={item.index <= phase}>{item.label}</li>)}</ol>
    <section className={styles.detailsSection}><h2>Stakeholder facts</h2><ul className={styles.scenarioList}>{scenario.stakeholderFacts.map(fact => <li key={fact}>{fact}</li>)}</ul></section>
    <section className={styles.detailsSection}><h2>Expected outcomes</h2><ul className={styles.scenarioList}>{scenario.expectedOutcomes.map(outcome => <li key={outcome}>{outcome}</li>)}</ul></section>
    <section className={styles.detailsSection}><h2>Team role slots</h2><p className={styles.prose}>{scenario.roleSlots.join(" · ")}</p></section>
    {project.isMember && <div><Button onClick={openPlanning}>Open planning</Button></div>}
    {project.canManage && next && <div className={ui.stack}>
      {phase === 3 && !readyToComplete && <p className={ui.small}>{planningOnly ? "Submit a planning artifact or finish all work items before completing the scenario." : "Finish all project work items before completing the scenario."}</p>}
      <div className={ui.row}><Button type="primary" disabled={phase === 3 && !readyToComplete} onClick={() => { setFailure(""); setConfirming(true); }}>{phase === 3 ? "Complete scenario" : `Advance to ${next.label.toLowerCase()}`}</Button></div>
    </div>}
    <Modal title={phase === 3 ? "Complete this scenario?" : `Advance to ${next?.label.toLowerCase()}?`} open={confirming} onCancel={() => { if (!busy) setConfirming(false); }} onOk={() => void advance()} confirmLoading={busy}>
      <p>{phase === 3 ? "This completes the project. The team can still access its work and feedback." : "Confirm that you and your team are ready to start the next phase."}</p>
      {failure && <Alert type="error" title={failure} />}
    </Modal>
  </section>;
};
