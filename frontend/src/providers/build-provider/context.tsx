"use client";
import { createContext } from "react";
import type { IDeveloperProfile } from "../developer-provider/context";
import type { IProject, IProjectTask, IProjectJoinLoadWarning, ProjectStarterTask } from "../project-provider/context";
import type { ProfessionalRole, ProjectRolePlan } from "@/lib/careerRoles";
import type { AdmissionPolicy, ProjectJoinRequest } from "@/lib/projectAdmission";
import type { PlanningAiMessage, PlanningQuestion, PlanningRevision, PlanningWorkspace, SubmitPlanningRevision } from "./planning";
import type { AcceptanceTest, DefineAcceptanceTest, DefectState, QualityWorkspace, RecordTestRun, ReportDefect, TestRun } from "./quality";

export interface BuildTask extends IProjectTask { isStarterTask: boolean; acceptanceCriteria: string; professionalRole?: ProfessionalRole; affectedWorkItemId?: string; defectState?: DefectState | null; }
export interface MemberOnboarding {
  reviewedProjectBrief: boolean; reviewedTeam: boolean; reviewedResources: boolean; acceptedProfessionalRole: boolean;
  firstTaskId?: string | null; completedAtUtc?: string | null;
}
export interface SaveMemberOnboarding extends Omit<MemberOnboarding, "completedAtUtc"> { projectId: string; complete: boolean; }
export interface IndustryScenario {
  key: string; title: string; brief: string; stakeholderFacts: string[];
  expectedOutcomes: string[]; roleSlots: string[]; starterTasks: ProjectStarterTask[];
}
export interface IndustryScenarioProgress {
  scenario: IndustryScenario; planningOnly: boolean; phase: number;
}
export interface StartIndustryScenario {
  scenarioKey: string; scenario: IndustryScenario; solo: boolean; planningOnly: boolean; isPublic: boolean;
  professionalRole: ProfessionalRole;
  admissionPolicy?: AdmissionPolicy;
}
export interface BuildProject extends Omit<IProject, "tasks"> {
  purpose: number; firstOutcome: string; teamTimeZone: string; isMember: boolean;
  canManage: boolean; currentDeveloperId: string; pendingInviteId?: string; tasks: BuildTask[];
  canManageWorkItems?: boolean; hasPlanningEvidence?: boolean;
  industryScenario?: IndustryScenarioProgress;
  memberOnboarding?: MemberOnboarding;
}
export interface Contribution {
  id: string; projectId: string; projectTitle: string; title: string; summary: string;
  evidenceUrl: string; createdAt: string; reviewCount: number;
}
export interface BuildInvitation { id: string; projectId: string; projectTitle: string; estimatedHoursPerWeek: number; }
export interface BuildState {
  isPending: boolean; error: string; profile?: IDeveloperProfile; developerId: string;
  firstContributionAtUtc?: string | null;
  mine: BuildProject[]; teams: BuildProject[]; selected?: BuildProject; contributions: Contribution[];
  invitations: BuildInvitation[];
}
export interface CreateBuild {
  title: string; problemStatement: string; description: string; firstOutcome?: string;
  purpose?: number; teamTimeZone?: string; estimatedHoursPerWeek: number; difficulty: number;
  isPublic: boolean; skills: string[]; githubRepo?: string;
  createStarterTask?: boolean;
  starterTasks?: ProjectStarterTask[];
  professionalRole?: ProfessionalRole;
  rolePlan?: ProjectRolePlan;
  admissionPolicy?: AdmissionPolicy;
}
export interface CreateBuildTask { projectId: string; title: string; description?: string; acceptanceCriteria?: string; isStarterTask: boolean; professionalRole?: ProfessionalRole; }
export interface WorkItemHistory { id: string; field: string; actorName: string; previousValue?: string | null; newValue?: string | null; occurredAtUtc: string; }
export interface WorkItemEvidence { id: string; title: string; evidenceUrl: string; authorName: string; createdAt: string; }
export interface WorkItemDetails { id: string; version?: string | null; createdAt: string; lastModifiedAt?: string | null; canEdit: boolean; history: WorkItemHistory[]; evidence: WorkItemEvidence[]; }
export interface UpdateWorkItem extends CreateBuildTask { workItemId: string; expectedVersion?: string | null; }
export interface BuildActions {
  loadHome(): Promise<void>;
  loadInvitations(): Promise<void>;
  inviteMember(projectId: string, userName: string): Promise<void>;
  declineInvite(projectId: string, inviteId: string): Promise<void>;
  loadBuild(projectId: string): Promise<BuildProject>;
  loadContributions(): Promise<void>;
  createBuild(input: CreateBuild): Promise<BuildProject>;
  loadIndustryScenarios(): Promise<IndustryScenario[]>;
  generateIndustryScenario(context: string, refinement?: string, previousScenario?: IndustryScenario): Promise<IndustryScenario>;
  startIndustryScenario(input: StartIndustryScenario): Promise<BuildProject>;
  advanceIndustryScenario(projectId: string, expectedPhase: number): Promise<BuildProject>;
  saveMemberOnboarding(input: SaveMemberOnboarding): Promise<BuildProject>;
  createTask(input: CreateBuildTask): Promise<void>;
  claimTask(projectId: string, taskId: string): Promise<void>;
  setTaskStatus(projectId: string, taskId: string, status: string): Promise<void>;
  loadWorkItemDetails(projectId: string, workItemId: string): Promise<WorkItemDetails>;
  updateWorkItem(input: UpdateWorkItem): Promise<void>;
  loadPlanningWorkspace(projectId: string): Promise<PlanningWorkspace>;
  askAiBusinessAnalyst(projectId: string, requestId: string, question: string): Promise<PlanningAiMessage>;
  askPlanningQuestion(projectId: string, question: string): Promise<PlanningQuestion>;
  answerPlanningQuestion(projectId: string, questionId: string, expectedVersion: string, answer: string): Promise<PlanningQuestion>;
  submitPlanningRevision(input: SubmitPlanningRevision): Promise<PlanningRevision>;
  loadQualityWorkspace(projectId: string, workItemId: string): Promise<QualityWorkspace>;
  reportDefect(input: ReportDefect): Promise<string>;
  defineAcceptanceTest(input: DefineAcceptanceTest): Promise<AcceptanceTest>;
  markDefectReady(projectId: string, workItemId: string, expectedVersion?: string | null): Promise<void>;
  recordTestRun(input: RecordTestRun): Promise<TestRun>;
  joinBuild(projectId: string, confirmed?: boolean, professionalRole?: ProfessionalRole): Promise<IProjectJoinLoadWarning | undefined>;
  acceptInvite(projectId: string, inviteId: string, professionalRole?: ProfessionalRole): Promise<void>;
  setMyProfessionalRole(projectId: string, professionalRole: ProfessionalRole): Promise<void>;
  requestJoin(projectId: string, professionalRole: ProfessionalRole, confirmed?: boolean): Promise<IProjectJoinLoadWarning | undefined>;
  loadJoinRequests(projectId: string): Promise<ProjectJoinRequest[]>;
  loadMyJoinRequests(): Promise<ProjectJoinRequest[]>;
  reviewJoinRequest(projectId: string, requestId: string, approve: boolean, reason?: string): Promise<void>;
  withdrawJoinRequest(projectId: string, requestId: string, refreshBuild?: boolean): Promise<void>;
  setAdmissionPolicy(projectId: string, admissionPolicy: AdmissionPolicy): Promise<void>;
}
export const INITIAL_STATE: BuildState = { isPending: false, error: "", developerId: "", mine: [], teams: [], contributions: [], invitations: [] };
export const BuildStateContext = createContext<BuildState>(INITIAL_STATE);
export const BuildActionContext = createContext<BuildActions | null>(null);
