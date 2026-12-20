"use client";

import { useRef, useState } from "react";
import { Alert, Button, Checkbox, Modal, Radio, Select, Skeleton, Typography } from "antd";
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
  const { loadIndustryScenarios, startIndustryScenario } = useBuildActions();

  const loadScenario = async () => {
    setOpen(true); setLoading(true); setFailure("");
    try {
      const scenarios = await loadIndustryScenarios();
      setScenario(scenarios[0]);
      if (!scenarios.length) setFailure("No industry scenarios are available yet.");
    } catch (error) { setFailure(error instanceof Error ? error.message : "Could not load the scenario."); }
    finally { setLoading(false); }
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
    <Button icon={<Building2 size={16} />} onClick={() => void loadScenario()}>Start industry scenario</Button>
    <Modal title="Practice an enterprise scenario" open={open} onCancel={() => { if (!starting) setOpen(false); }}
      onOk={() => void start()} okText="Launch scenario" confirmLoading={starting} okButtonProps={{ disabled: loading || !scenario || !professionalRole }}>
      {loading ? <Skeleton active /> : scenario && <div className={styles.sectionField}>
        <Typography.Title level={4}>{scenario.title}</Typography.Title>
        <Typography.Paragraph>{scenario.brief}</Typography.Paragraph>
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
      {failure && <Alert type="error" title={failure} action={!scenario ? <Button size="small" onClick={() => void loadScenario()}>Retry</Button> : undefined} />}
    </Modal>
  </>;
};
