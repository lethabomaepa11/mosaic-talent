"use client";

import { useState } from "react";
import { Alert, Button, Select } from "antd";
import { ADMISSION_POLICIES, type AdmissionPolicy } from "@/lib/projectAdmission";
import { useBuildActions } from "@/providers/build-provider";
import type { BuildProject } from "@/providers/build-provider/context";
import { useJourneyStyles } from "@/components/journey/styles";

export const AdmissionSettings = ({ project }: { project: BuildProject }) => {
  const [chosen, setChosen] = useState<AdmissionPolicy>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const { setAdmissionPolicy } = useBuildActions();
  const { styles } = useJourneyStyles();
  const current = project.admissionPolicy ?? (project.isPublic ? 0 : 2);
  const save = async () => {
    if (chosen == null || chosen === current || busy) return;
    setBusy(true); setFailure("");
    try { await setAdmissionPolicy(project.id, chosen); setChosen(undefined); }
    catch (error) { setFailure(error instanceof Error ? error.message : "Could not update the joining policy."); }
    finally { setBusy(false); }
  };
  return <section className={styles.panel} aria-label="Project admission policy">
    <h3 className={styles.sectionTitle}>How people join</h3>
    <div className={styles.stack}>
      <Select aria-label="Project admission policy" virtual={false} value={chosen ?? current} onChange={setChosen}
        options={ADMISSION_POLICIES.map(option => ({ ...option, disabled: project.type === "personal" && option.value !== 2 }))} />
      <p className={styles.small}>Automatic and approval-required projects appear in Explore. Invitation-only projects are private.</p>
      <div className={styles.row}><Button loading={busy} disabled={chosen == null || chosen === current} onClick={() => void save()}>Save joining policy</Button></div>
      {failure && <Alert type="error" title={failure} />}
    </div>
  </section>;
};
