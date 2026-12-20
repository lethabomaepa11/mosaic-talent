import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BuildProvider, useBuildActions, useBuildState } from "..";
import type { IndustryScenario } from "../context";
import { normalizeBuild } from "../normalizers";
const api=vi.hoisted(()=>({get:vi.fn(),post:vi.fn()}));
vi.mock("@/utils/axiosInstance",()=>({getAxiosInstance:()=>api}));
const envelope={project:{id:"build-1",title:"A useful thing",skills:[],tasks:[{id:"task-1",title:"First task",status:"todo"}],members:[]},purpose:2,firstOutcome:"A usable prototype",taskDetails:[{id:"task-1",isStarterTask:true,acceptanceCriteria:"A person can try it"}]};
const ok=(result:unknown)=>({data:{result}});
const setup=()=>renderHook(()=>({actions:useBuildActions(),state:useBuildState()}),{wrapper:BuildProvider});
beforeEach(()=>{vi.resetAllMocks();api.get.mockResolvedValue(ok(envelope));api.post.mockResolvedValue(ok(envelope));});
afterEach(cleanup);
describe("Build journey provider",()=>{
  it("loads profile, private memberships, and open teams through one provider action",async()=>{
    api.get.mockResolvedValue(ok({profile:{skills:["React"],goals:[],weeklyHours:4},developerId:"dev-1",myProjects:[envelope],openProjects:[]}));
    const {result}=setup();await act(()=>result.current.actions.loadHome());
    expect(result.current.state).toMatchObject({isPending:false,developerId:"dev-1",profile:{weeklyHours:4},mine:[{id:"build-1",purpose:2}],teams:[]});
  });
  it("enriches tasks without inventing details on legacy tasks",()=>{
    const build=normalizeBuild(envelope as unknown as Parameters<typeof normalizeBuild>[0]);
    expect(build.tasks[0]).toMatchObject({isStarterTask:true,acceptanceCriteria:"A person can try it"});
    expect(normalizeBuild({project:{...envelope.project,tasks:undefined}} as unknown as Parameters<typeof normalizeBuild>[0]).tasks).toEqual([]);
  });
  it("loads a build and preserves it after a failed refresh",async()=>{
    const {result}=setup();await act(()=>result.current.actions.loadBuild("build-1"));api.get.mockRejectedValue(new Error("offline"));
    await act(async()=>{await expect(result.current.actions.loadBuild("build-1")).rejects.toThrow("offline");});
    expect(result.current.state).toMatchObject({selected:{id:"build-1"},error:"offline",isPending:false});
  });
  it("loads the current developer’s contribution history",async()=>{
    api.get.mockResolvedValue(ok([{id:"entry-1",reviewCount:2}]));const {result}=setup();await act(()=>result.current.actions.loadContributions());
    expect(result.current.state.contributions).toEqual([{id:"entry-1",reviewCount:2}]);
  });
  const commands=[
    ["createBuild","CreateBuild",{title:"Build",purpose:2}],
    ["createTask","CreateTask",{projectId:"build-1",title:"Task",isStarterTask:true}],
    ["claimTask","ClaimTask",{projectId:"build-1",taskId:"task-1"}],
    ["setTaskStatus","SetTaskStatus",{projectId:"build-1",taskId:"task-1",status:"done"}],
  ] as const;
  it.each(commands)("handles %s success and failure without losing the build",async(name,endpoint,input)=>{
    const {result}=setup();
    const invoke=()=>name==="createBuild"?result.current.actions.createBuild(input as Parameters<typeof result.current.actions.createBuild>[0]):name==="createTask"?result.current.actions.createTask(input as Parameters<typeof result.current.actions.createTask>[0]):name==="claimTask"?result.current.actions.claimTask("build-1","task-1"):result.current.actions.setTaskStatus("build-1","task-1","done");
    await act(async()=>{await invoke();});expect(api.post).toHaveBeenCalledWith(`/api/services/app/BuildJourney/${endpoint}`,input);expect(result.current.state.selected?.id).toBe("build-1");
    api.post.mockRejectedValue(new Error("not saved"));await act(async()=>{await expect(invoke()).rejects.toThrow("not saved");});expect(result.current.state.selected?.id).toBe("build-1");
  });
  it("shows the real workload warning before joining and sends explicit consent",async()=>{
    api.get.mockResolvedValueOnce(ok({shouldWarn:true,message:"You have other commitments"})).mockResolvedValue(ok(envelope));
    const {result}=setup();await act(async()=>{expect((await result.current.actions.joinBuild("build-1"))?.shouldWarn).toBe(true);});expect(api.post).not.toHaveBeenCalled();
    await act(()=>result.current.actions.joinBuild("build-1",true));expect(api.post).toHaveBeenCalledWith("/api/services/app/DeveloperProject/JoinProject",{projectId:"build-1",confirmHighWorkload:true});
  });
  it("joins without a workload warning and propagates denied joins",async()=>{
    api.get.mockResolvedValueOnce(ok({shouldWarn:false})).mockResolvedValue(ok(envelope));const {result}=setup();await act(()=>result.current.actions.joinBuild("build-1"));
    expect(result.current.state.selected?.id).toBe("build-1");api.post.mockRejectedValue(new Error("full"));await act(async()=>{await expect(result.current.actions.joinBuild("build-1",true)).rejects.toThrow("full");});
  });
  it("accepts invitations explicitly and handles refusal",async()=>{
    const {result}=setup();await act(()=>result.current.actions.acceptInvite("build-1","invite-1"));expect(api.post).toHaveBeenCalledWith("/api/services/app/DeveloperProject/AcceptProjectInvite",{projectId:"build-1",inviteId:"invite-1"});
    api.post.mockRejectedValue(new Error("expired"));await act(async()=>{await expect(result.current.actions.acceptInvite("build-1","invite-1")).rejects.toThrow("expired");});
  });
  it("loads the scenario catalog and persists launch and phase updates through the backend", async () => {
    const scenario: IndustryScenario = {
      key: "ai-scenario-1", title: "Enterprise rollout", brief: "Teams need to coordinate a complex service rollout.",
      roleSlots: ["Business Analyst", "Software Developer", "QA Tester"],
      stakeholderFacts: ["Operations requires uninterrupted service.", "Finance needs auditable changes.", "Support needs a clear escalation path."],
      expectedOutcomes: ["Document rollout risks and ownership.", "Define measurable readiness criteria.", "Test the recovery process."],
      starterTasks: [{ title: "Map rollout needs", description: "Document constraints and owners.", acceptanceCriteria: "Risks and owners are reviewed.", professionalRole: 1 }],
    };
    api.get.mockResolvedValueOnce(ok([scenario]));
    const progress = { scenario, planningOnly: true, phase: 0 };
    api.post.mockResolvedValueOnce(ok({ ...envelope, industryScenario: progress }));
    api.post.mockResolvedValueOnce(ok({ ...envelope, industryScenario: { ...progress, phase: 1 } }));
    const { result } = setup();
    await act(async () => { expect(await result.current.actions.loadIndustryScenarios()).toEqual([scenario]); });
    expect(api.get).toHaveBeenCalledWith("/api/services/app/BuildJourney/GetIndustryScenarios");
    const input = { scenarioKey: scenario.key, scenario, solo: true, planningOnly: true, isPublic: false, professionalRole: 1 as const };
    await act(async () => { await result.current.actions.startIndustryScenario(input); });
    expect(api.post).toHaveBeenCalledWith("/api/services/app/BuildJourney/StartIndustryScenario", input);
    expect(result.current.state.selected?.industryScenario?.phase).toBe(0);
    await act(async () => { await result.current.actions.advanceIndustryScenario("build-1", 0); });
    expect(api.post).toHaveBeenCalledWith("/api/services/app/BuildJourney/AdvanceIndustryScenario", { projectId: "build-1", expectedPhase: 0 });
    expect(result.current.state.selected?.industryScenario?.phase).toBe(1);
    api.post.mockRejectedValue(new Error("phase changed"));
    await act(async () => { await expect(result.current.actions.advanceIndustryScenario("build-1", 1)).rejects.toThrow("phase changed"); });
    expect(result.current.state.selected?.industryScenario?.phase).toBe(1);
  });
  it("preserves explicit workload consent and the selected role when requesting admission", async () => {
    const { result } = setup();
    api.get.mockResolvedValueOnce(ok({ shouldWarn: true, message: "Check your commitments" })).mockResolvedValue(ok(envelope));
    await act(async () => { expect((await result.current.actions.requestJoin("build-1", 3))?.shouldWarn).toBe(true); });
    expect(api.post).not.toHaveBeenCalled();
    await act(async () => { await result.current.actions.requestJoin("build-1", 3, true); });
    expect(api.post).toHaveBeenCalledWith("/api/services/app/DeveloperProject/RequestJoin", { projectId: "build-1", professionalRole: 3, confirmHighWorkload: true });
    api.post.mockRejectedValueOnce(new Error("role filled"));
    await act(async () => { await expect(result.current.actions.requestJoin("build-1", 3, true)).rejects.toThrow("role filled"); });
  });
  it("saves the onboarding checklist through the backend and keeps updated progress", async () => {
    const { result } = setup();
    const progress = { reviewedProjectBrief: true, reviewedTeam: true, reviewedResources: true, acceptedProfessionalRole: true, firstTaskId: "task-1" };
    api.post.mockResolvedValueOnce(ok({ ...envelope, memberOnboarding: { ...progress, completedAtUtc: "2026-12-20" } }));
    await act(async () => { await result.current.actions.saveMemberOnboarding({ ...progress, projectId: "build-1", complete: true }); });
    expect(api.post).toHaveBeenCalledWith("/api/services/app/BuildJourney/SaveMemberOnboarding", { ...progress, projectId: "build-1", complete: true });
    expect(result.current.state.selected?.memberOnboarding?.completedAtUtc).toBe("2026-12-20");
    api.post.mockRejectedValueOnce(new Error("task unavailable"));
    await act(async () => { await expect(result.current.actions.saveMemberOnboarding({ ...progress, projectId: "build-1", complete: true })).rejects.toThrow("task unavailable"); });
    expect(result.current.state.selected?.memberOnboarding?.completedAtUtc).toBe("2026-12-20");
  });
});
