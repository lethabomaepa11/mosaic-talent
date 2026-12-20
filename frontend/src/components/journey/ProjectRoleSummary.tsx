"use client";

import { Alert, Tag } from "antd";
import { professionalRoleLabel, type ProjectRoleSlot } from "@/lib/careerRoles";
import { useJourneyStyles } from "./styles";

export const ProjectRoleSummary = ({ slots, detailed = false, isPersonal = false }: { slots?: ProjectRoleSlot[]; detailed?: boolean; isPersonal?: boolean }) => {
  const { styles } = useJourneyStyles();
  if (!slots?.length || isPersonal) return null;
  const planned = slots.filter(slot => slot.capacity != null);
  const needs = planned.filter(slot => slot.capacity! > slot.assigned);
  const missing = planned.length === 0 && slots.some(slot => slot.assigned > 0) ? slots.filter(slot => slot.assigned === 0) : [];
  return <div className={styles.stack} aria-label="Team role balance">
    <div className={styles.row}>{slots.map(slot => <Tag key={slot.role}>{professionalRoleLabel(slot.role)}: {slot.assigned}{slot.capacity != null && `/${slot.capacity}`}</Tag>)}</div>
    {detailed && needs.length > 0 && <Alert type="info" showIcon title={`Team needs ${needs.map(slot => `${slot.capacity! - slot.assigned} ${professionalRoleLabel(slot.role)}${slot.capacity! - slot.assigned === 1 ? "" : "s"}`).join(", ")}`} />}
    {detailed && missing.length > 0 && <Alert type="info" showIcon title={`Consider adding ${missing.map(slot => professionalRoleLabel(slot.role)).join(" and ")}`} description="These roles are not represented yet. The right team balance depends on the work." />}
    {!detailed && needs.length > 0 && <p className={styles.small}>Recruiting {needs.map(slot => professionalRoleLabel(slot.role)).join(", ")}</p>}
  </div>;
};
