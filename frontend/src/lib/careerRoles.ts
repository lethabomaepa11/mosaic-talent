export type ProfessionalRole = 1 | 2 | 3;
export type CareerAspiration = 0 | ProfessionalRole;

export const PROFESSIONAL_ROLES = [
  { value: 1 as const, label: "Business Analyst", description: "Clarify requirements and business rules." },
  { value: 2 as const, label: "Software Developer", description: "Design and implement the agreed solution." },
  { value: 3 as const, label: "QA Tester", description: "Test behaviour and document defects." },
];

export const CAREER_ASPIRATIONS = [{ value: 0 as const, label: "Open to anything" }, ...PROFESSIONAL_ROLES];

export interface ProjectRoleSlot { role: ProfessionalRole; capacity?: number | null; assigned: number; }
export interface ProjectRolePlan { businessAnalyst: number; softwareDeveloper: number; qualityAssurance: number; }

export const professionalRoleLabel = (role?: ProfessionalRole | null) => PROFESSIONAL_ROLES.find(item => item.value === role)?.label ?? "Role not selected";

export const roleOptions = (slots?: ProjectRoleSlot[]) => PROFESSIONAL_ROLES.map(role => {
  const slot = slots?.find(item => item.role === role.value);
  const available = slot?.capacity != null ? Math.max(0, slot.capacity - slot.assigned) : undefined;
  return { value: role.value, label: available === undefined ? role.label : `${role.label} (${available} available)`, disabled: available === 0 };
});
