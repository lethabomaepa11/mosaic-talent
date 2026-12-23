"use client";
import { useContext, useMemo, useReducer, type PropsWithChildren } from "react";
import { isAxiosError } from "axios";
import { getAxiosInstance } from "@/utils/axiosInstance";
import { normalizeProfile } from "../developer-provider/normalizers";
import type { IDeveloperProfile } from "../developer-provider/context";
import type { IProjectJoinLoadWarning } from "../project-provider/context";
import type { ProjectJoinRequest } from "@/lib/projectAdmission";
import { buildError, buildPending, buildSuccess, buildInvitations, buildInvitationHandled } from "./actions";
import { BuildActionContext, BuildStateContext, INITIAL_STATE, type BuildActions, type Contribution, type BuildInvitation, type IndustryScenario } from "./context";
import { BuildReducer } from "./reducer";
import { normalizeBuild, type BuildEnvelope } from "./normalizers";
const endpoint = "/api/services/app/BuildJourney";
const projects = "/api/services/app/DeveloperProject";
const planning = "/api/services/app/ProjectPlanning";
const quality = "/api/services/app/WorkItemQuality";

export const BuildProvider = ({ children }: PropsWithChildren) => {
  const [state, dispatch] = useReducer(BuildReducer, INITIAL_STATE);
  const actions = useMemo<BuildActions>(() => {
    const api = getAxiosInstance();
    const run = async <T,>(operation: () => Promise<T>): Promise<T> => {
      dispatch(buildPending());
      try { const value = await operation(); dispatch(buildSuccess({})); return value; }
      catch (error) {
        const message = isAxiosError(error) ? error.response?.data?.error?.message || "We could not load this. Please try again."
          : error instanceof Error ? error.message : "Something went wrong. Please try again.";
        dispatch(buildError(message)); throw new Error(message);
      }
    };
    const loadBuild = async (projectId: string) => {
      const response = await api.get(`${endpoint}/GetBuild`, { params: { projectId } });
      const selected = normalizeBuild(response.data.result);
      dispatch(buildSuccess({ selected })); return selected;
    };
    const update = (name: string, data: unknown) => run(async () => {
      const response = await api.post(`${endpoint}/${name}`, data);
      const selected = normalizeBuild(response.data.result);
      dispatch(buildSuccess({ selected })); return selected;
    });
    const loadInvitations = async () => {
      const response = await api.get(`${endpoint}/GetMyInvitations`);
      dispatch(buildInvitations(response.data.result as BuildInvitation[]));
    };
    return {
      loadInvitations,
      inviteMember: (projectId, userName) => run(async () => {
        await api.post(`${endpoint}/InviteMember`, { projectId, userName });
      }),
      declineInvite: (projectId, inviteId) => run(async () => {
        await api.post(`${projects}/RejectProjectInvite`, { projectId, inviteId });
        dispatch(buildInvitationHandled(inviteId));
        await loadInvitations().catch(() => undefined);
      }),
      loadHome: () => run(async () => {
        const response = await api.get(`${endpoint}/GetHome`);
        const result = response.data.result as { profile: IDeveloperProfile; developerId: string; firstContributionAtUtc?: string | null; myProjects: BuildEnvelope[]; openProjects: BuildEnvelope[] };
        dispatch(buildSuccess({ profile: normalizeProfile(result.profile), developerId: result.developerId, firstContributionAtUtc: result.firstContributionAtUtc,
          mine: result.myProjects.map(normalizeBuild), teams: result.openProjects.map(normalizeBuild) }));
      }),
      loadBuild: (projectId) => run(() => loadBuild(projectId)),
      loadContributions: () => run(async () => {
        const response = await api.get(`${endpoint}/GetMyContributions`);
        dispatch(buildSuccess({ contributions: response.data.result as Contribution[] }));
      }),
      createBuild: (input) => update("CreateBuild", input),
      loadIndustryScenarios: () => run(async () => {
        const response = await api.get(`${endpoint}/GetIndustryScenarios`);
        return response.data.result as IndustryScenario[];
      }),
      generateIndustryScenario: (context, refinement, previousScenario) => run(async () => {
        const response = await api.post(`${endpoint}/GenerateIndustryScenario`, { context, refinement, previousScenario }, { timeout: 90_000 });
        return response.data.result as IndustryScenario;
      }),
      startIndustryScenario: (input) => update("StartIndustryScenario", input),
      advanceIndustryScenario: (projectId, expectedPhase) => update("AdvanceIndustryScenario", { projectId, expectedPhase }),
      saveMemberOnboarding: (input) => update("SaveMemberOnboarding", input),
      createTask: async (input) => { await update("CreateTask", input); },
      claimTask: async (projectId, taskId) => { await update("ClaimTask", { projectId, taskId }); },
      setTaskStatus: async (projectId, taskId, status) => { await update("SetTaskStatus", { projectId, taskId, status }); },
      loadWorkItemDetails: (projectId, workItemId) => run(async () => {
        const response = await api.get(`${endpoint}/GetWorkItemDetails`, { params: { projectId, workItemId } });
        return response.data.result;
      }),
      updateWorkItem: async (input) => { await update("UpdateWorkItem", input); },
      loadPlanningWorkspace: projectId => run(async () => (await api.get(`${planning}/GetWorkspace`, { params: { projectId } })).data.result),
      askAiBusinessAnalyst: (projectId, requestId, question) => run(async () => (await api.post(`${planning}/AskAiBusinessAnalyst`, { projectId, requestId, question })).data.result),
      askPlanningQuestion: (projectId, question) => run(async () => (await api.post(`${planning}/AskQuestion`, { projectId, question })).data.result),
      answerPlanningQuestion: (projectId, questionId, expectedVersion, answer) => run(async () => (await api.post(`${planning}/AnswerQuestion`, { projectId, questionId, expectedVersion, answer })).data.result),
      submitPlanningRevision: input => run(async () => {
        const response = await api.post(`${planning}/SubmitRevision`, input);
        await loadBuild(input.projectId).catch(() => undefined);
        return response.data.result;
      }),
      loadQualityWorkspace: (projectId, workItemId) => run(async () => (await api.get(`${quality}/GetWorkspace`, { params: { projectId, workItemId } })).data.result),
      reportDefect: input => run(async () => {
        const response = await api.post(`${quality}/ReportDefect`, input);
        await loadBuild(input.projectId).catch(() => undefined);
        return response.data.result;
      }),
      defineAcceptanceTest: input => run(async () => (await api.post(`${quality}/DefineAcceptanceTest`, input)).data.result),
      markDefectReady: (projectId, workItemId, expectedVersion) => run(async () => {
        await api.post(`${quality}/MarkDefectReady`, { projectId, workItemId, expectedVersion });
        await loadBuild(projectId).catch(() => undefined);
      }),
      recordTestRun: input => run(async () => {
        const response = await api.post(`${quality}/RecordTestRun`, input);
        await loadBuild(input.projectId).catch(() => undefined);
        return response.data.result;
      }),
      joinBuild: (projectId, confirmed = false, professionalRole) => run(async () => {
        if (!confirmed) {
          const response = await api.get(`${projects}/GetJoinProjectLoadWarning`, { params: { projectId } });
          const warning = response.data.result as IProjectJoinLoadWarning;
          if (warning.shouldWarn) return warning;
        }
        await api.post(`${projects}/JoinProject`, { projectId, confirmHighWorkload: confirmed, ...(professionalRole !== undefined ? { professionalRole } : {}) });
        await loadBuild(projectId); return undefined;
      }),
      acceptInvite: (projectId, inviteId, professionalRole) => run(async () => {
        await api.post(`${projects}/AcceptProjectInvite`, { projectId, inviteId, ...(professionalRole !== undefined ? { professionalRole } : {}) }); await loadBuild(projectId);
      }),
      setMyProfessionalRole: (projectId, professionalRole) => run(async () => {
        await api.post(`${projects}/SetMyProfessionalRole`, { projectId, professionalRole }); await loadBuild(projectId);
      }),
      requestJoin: (projectId, professionalRole, confirmed = false) => run(async () => {
        if (!confirmed) {
          const response = await api.get(`${projects}/GetJoinProjectLoadWarning`, { params: { projectId } });
          const warning = response.data.result as IProjectJoinLoadWarning;
          if (warning.shouldWarn) return warning;
        }
        await api.post(`${projects}/RequestJoin`, { projectId, professionalRole, confirmHighWorkload: confirmed });
        await loadBuild(projectId); return undefined;
      }),
      loadJoinRequests: async (projectId) => {
        const response = await api.get(`${projects}/GetJoinRequests`, { params: { projectId } });
        return Array.isArray(response.data.result) ? response.data.result as ProjectJoinRequest[] : [];
      },
      loadMyJoinRequests: async () => {
        const response = await api.get(`${projects}/GetMyJoinRequests`);
        return Array.isArray(response.data.result) ? response.data.result as ProjectJoinRequest[] : [];
      },
      reviewJoinRequest: (projectId, requestId, approve, reason) => run(async () => {
        await api.post(`${projects}/ReviewJoinRequest`, { projectId, requestId, approve, reason }); await loadBuild(projectId);
      }),
      withdrawJoinRequest: (projectId, requestId, refreshBuild = true) => run(async () => {
        await api.post(`${projects}/WithdrawJoinRequest`, { projectId, requestId });
        if (refreshBuild) await loadBuild(projectId);
      }),
      setAdmissionPolicy: (projectId, admissionPolicy) => run(async () => {
        await api.post(`${projects}/SetAdmissionPolicy`, { projectId, admissionPolicy }); await loadBuild(projectId);
      }),
    };
  }, []);
  return <BuildStateContext.Provider value={state}><BuildActionContext.Provider value={actions}>{children}</BuildActionContext.Provider></BuildStateContext.Provider>;
};
export const useBuildState = () => useContext(BuildStateContext);
export const useBuildActions = () => {
  const actions = useContext(BuildActionContext);
  if (!actions) throw new Error("BuildProvider is required.");
  return actions;
};
