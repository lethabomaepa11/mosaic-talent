import type { ProfessionalRole } from "./careerRoles";

export type AdmissionPolicy = 0 | 1 | 2;
export const ADMISSION_POLICIES = [
  { value: 0 as const, label: "Automatic joining" },
  { value: 1 as const, label: "Approval required" },
  { value: 2 as const, label: "Invitation only" },
];

export type JoinRequestStatus = 0 | 1 | 2 | 3;
export interface ProjectJoinRequest {
  id: string; projectId: string; projectTitle: string; developerId: string; applicantName?: string;
  professionalRole: ProfessionalRole; status: JoinRequestStatus; requestedAtUtc: string; decisionReason?: string;
}
export const joinRequestStatusLabel = (status: JoinRequestStatus) => ["Pending approval", "Approved", "Declined", "Withdrawn"][status];
export const admissionPolicyLabel = (policy?: AdmissionPolicy, isPublic = false) => ADMISSION_POLICIES.find(option => option.value === (policy ?? (isPublic ? 0 : 2)))?.label;
