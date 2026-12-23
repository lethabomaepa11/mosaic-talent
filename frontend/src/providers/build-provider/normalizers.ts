import type { BuildProject, BuildTask, IndustryScenarioProgress, MemberOnboarding } from "./context";
import type { ProfessionalRole } from "@/lib/careerRoles";
import type { IProject } from "../project-provider/context";
import type { DefectState } from "./quality";

export interface BuildEnvelope {
  project: IProject; purpose?: number; firstOutcome?: string; teamTimeZone?: string;
  isMember?: boolean; canManage?: boolean; canManageWorkItems?: boolean; hasPlanningEvidence?: boolean; currentDeveloperId?: string; pendingInviteId?: string;
  taskDetails?: { id: string; isStarterTask?: boolean; acceptanceCriteria?: string; professionalRole?: ProfessionalRole; affectedWorkItemId?: string; defectState?: DefectState | null }[];
  industryScenario?: IndustryScenarioProgress;
  memberOnboarding?: MemberOnboarding;
}
export const normalizeBuild = (input: BuildEnvelope): BuildProject => ({
  ...input.project, skills: input.project.skills ?? [], members: input.project.members ?? [],
  purpose: Number(input.purpose ?? 0), firstOutcome: input.firstOutcome ?? "", teamTimeZone: input.teamTimeZone ?? "",
  isMember: input.isMember === true, canManage: input.canManage === true,
  canManageWorkItems: input.canManageWorkItems ?? input.canManage === true,
  hasPlanningEvidence: input.hasPlanningEvidence === true,
  currentDeveloperId: input.currentDeveloperId ?? "", pendingInviteId: input.pendingInviteId || undefined,
  industryScenario: input.industryScenario ?? undefined,
  memberOnboarding: input.memberOnboarding ?? undefined,
  tasks: (input.project.tasks ?? []).map((task): BuildTask => {
    const details = input.taskDetails?.find((entry) => entry.id === task.id);
    return { ...task, isStarterTask: details?.isStarterTask === true, acceptanceCriteria: details?.acceptanceCriteria ?? "", professionalRole: details?.professionalRole ?? undefined,
      affectedWorkItemId: details?.affectedWorkItemId ?? task.affectedWorkItemId ?? undefined, defectState: details?.defectState ?? task.defectState ?? undefined };
  }),
});
