"use client";

import { useRef, useState } from "react";
import { Alert, Button, Checkbox, Collapse, Input, Modal, Radio, Select, Skeleton, Typography } from "antd";
import { Building2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useBuildActions } from "@/providers/build-provider";
import type { IndustryScenario } from "@/providers/build-provider/context";
import { useStyles } from "./style";
import { PROFESSIONAL_ROLES, type ProfessionalRole } from "@/lib/careerRoles";
import type { AdmissionPolicy } from "@/lib/projectAdmission";

export const IndustryScenarioLaunch = () => {
  const [open, setOpen] = useState(false);
  const [scenario, setScenario] = useState<IndustryScenario>();
  const [context, setContext] = useState("");
  const [refinement, setRefinement] = useState("");
  const [solo, setSolo] = useState(true);
  const [planningOnly, setPlanningOnly] = useState(true);
  const [isPublic, setIsPublic] = useState(false);
  const [admissionPolicy, setAdmissionPolicy] = useState<AdmissionPolicy>(0);
  const [professionalRole, setProfessionalRole] = useState<ProfessionalRole>();
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [failure, setFailure] = useState("");
  const inFlight = useRef(false);
  const router = useRouter();
  const { styles } = useStyles();
  const { loadIndustryScenarios, generateIndustryScenario, startIndustryScenario } = useBuildActions();

  const loadScenario = async (refine = false) => {
    if (inFlight.current || loading) return;
    inFlight.current = true; setLoading(true); setFailure("");
    try {
      const draft = context.trim() || refine
        ? await generateIndustryScenario(context.trim(), refine ? refinement.trim() : undefined, refine ? scenario : undefined)
        : (await loadIndustryScenarios())[0];
      if (!draft) throw new Error("No industry scenarios are available yet.");
      setScenario(draft); setRefinement("");
    } catch (error) { setFailure(error instanceof Error ? error.message : "Could not load the scenario."); }
    finally { setLoading(false); inFlight.current = false; }
  };

  const start = async () => {
    if (!scenario || !professionalRole || inFlight.current) return;
    inFlight.current = true; setStarting(true); setFailure("");
    try {
      const project = await startIndustryScenario({ scenarioKey: scenario.key, scenario, solo, planningOnly, isPublic: !solo && isPublic, professionalRole, admissionPolicy: !solo && isPublic ? admissionPolicy : 2 });
      setOpen(false);
      router.push(`/app/build/${project.id}?tab=overview`);
    } catch (error) { setFailure(error instanceof Error ? error.message : "Could not start the scenario."); }
    finally { setStarting(false); inFlight.current = false; }
  };

  return <>
    <Button icon={<Building2 size={16} />} onClick={() => setOpen(true)}>Start industry scenario</Button>
    <Modal title="Practice an enterprise scenario" open={open} onCancel={() => { if (!starting && !loading) setOpen(false); }}
      onOk={() => void start()} okText="Launch scenario" confirmLoading={starting} okButtonProps={{ disabled: loading || !scenario || !professionalRole }}>
      <div className={styles.scenarioDialog}>
        <div className={styles.sectionField}>
          <label htmlFor="enterprise-context">What enterprise would you like to model? (optional)</label>
          <Input.TextArea id="enterprise-context" maxLength={1600} rows={3} value={context} disabled={loading || starting}
            placeholder="E.g. A fintech lender processing loan applications, with manual review, fraud checks and audit requirements."
            onChange={event => setContext(event.target.value)} />
          <Button type={scenario ? "default" : "primary"} loading={loading && !scenario} disabled={loading || starting} onClick={() => void loadScenario()}>
            {scenario ? "Generate new draft" : "Generate scenario"}
          </Button>
        </div>
        {loading && !scenario && <Skeleton active />}
        {scenario && <div className={styles.sectionField}>
        <Typography.Title level={4}>{scenario.title}</Typography.Title>
        <Typography.Paragraph>{scenario.brief}</Typography.Paragraph>
        <Collapse items={[
          { key: "facts", label: "Stakeholder facts", children: <ul>{scenario.stakeholderFacts.map((fact, index) => <li key={index}>{fact}</li>)}</ul> },
          { key: "outcomes", label: "Expected outcomes", children: <ul>{scenario.expectedOutcomes.map((outcome, index) => <li key={index}>{outcome}</li>)}</ul> },
          { key: "work", label: "Starter work items", children: <ul>{scenario.starterTasks.map((task, index) => <li key={index}><strong>{task.title}</strong><p>{task.description}</p><p>{task.acceptanceCriteria}</p></li>)}</ul> },
        ]} />
        <div className={styles.sectionField}>
          <label htmlFor="enterprise-refinement">Refine this draft</label>
          <Input.TextArea id="enterprise-refinement" maxLength={1600} rows={3} value={refinement} disabled={loading || starting}
            onChange={event => setRefinement(event.target.value)} placeholder="E.g. Add regulatory reporting and an approval workflow for high-risk loans." />
          <Button loading={loading} disabled={loading || starting || !refinement.trim()} onClick={() => void loadScenario(true)}>Refine scenario</Button>
        </div>
        <fieldset className={styles.scenarioChoices}><legend>Participation</legend>
          <Radio.Group value={solo ? "solo" : "team"} onChange={event => setSolo(event.target.value === "solo")}>
            <Radio value="solo">Solo</Radio><Radio value="team">Team</Radio>
          </Radio.Group>
          {!solo && <Checkbox checked={isPublic} onChange={event => setIsPublic(event.target.checked)}>Allow people to find and join this team</Checkbox>}
          {!solo && isPublic && <Radio.Group aria-label="Join policy" value={admissionPolicy} onChange={event => setAdmissionPolicy(event.target.value)}><Radio value={0}>Automatic joining</Radio><Radio value={1}>Owner or lead approval</Radio></Radio.Group>}
        </fieldset>
        <fieldset className={styles.scenarioChoices}><legend>Pathway</legend>
          <Radio.Group value={planningOnly ? "planning" : "implementation"} onChange={event => setPlanningOnly(event.target.value === "planning")}>
            <Radio value="planning">Planning only</Radio><Radio value="implementation">Plan and implement</Radio>
          </Radio.Group>
        </fieldset>
        <Typography.Text strong>Team roles</Typography.Text>
        <Typography.Paragraph>{scenario.roleSlots.join(" · ")}</Typography.Paragraph>
        <label htmlFor="scenario-professional-role">Your professional role</label>
        <Select id="scenario-professional-role" aria-label="Your professional role" virtual={false} options={PROFESSIONAL_ROLES} value={professionalRole} onChange={setProfessionalRole} placeholder="Choose a role" />
      </div>}
      {failure && <Alert type="error" title={failure} description={scenario ? "Your previous draft remains available." : undefined} />}
      </div>
    </Modal>
  </>;
};
