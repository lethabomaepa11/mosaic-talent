import { describe, expect, it } from "vitest";
import { firstContributionGuide } from "../firstContributionGuide";
import type { IDeveloperProfile } from "@/providers/developer-provider/context";
import type { BuildProject } from "@/providers/build-provider/context";
import type { ProfessionalRole } from "@/lib/careerRoles";

const profile: IDeveloperProfile = { githubUsername: "", studyLevel: 1, skills: [], goals: [], hasCompletedOnboarding: true };
const project = (role: ProfessionalRole, assigned = true): BuildProject => ({
  id: "project-1", title: "Inventory", description: "", problemStatement: "", status: "open", isPublic: false,
  difficulty: "beginner", estimatedHoursPerWeek: 4, workloadScore: 0, skills: [], type: "group",
  ownerId: "owner", createdAt: "2026-12-23T09:00Z", purpose: 0, firstOutcome: "", teamTimeZone: "",
  isMember: true, canManage: false, currentDeveloperId: "me", members: [{ id: "me", name: "Learner", avatar: "", role: "member", professionalRole: role }],
  tasks: [{ id: "task-1", title: "First work item", status: "todo", assignedMemberId: assigned ? "me" : undefined, isStarterTask: true, acceptanceCriteria: "Verify output" }],
});

describe("first contribution tutorial", () => {
  it("uses actual profile and project membership to establish the first steps", () => {
    expect(firstContributionGuide({ ...profile, hasCompletedOnboarding: false }, [], "me").index).toBe(0);
    expect(firstContributionGuide(profile, [], "me").index).toBe(1);
    expect(firstContributionGuide(profile, [project(2, false)], "me")).toMatchObject({ index: 2, href: "/app/build/project-1?tab=board" });
  });

  it("directs each professional role to their contribution workflow", () => {
    expect(firstContributionGuide(profile, [project(1)], "me")).toMatchObject({ index: 3, href: "/app/build/project-1?tab=planning" });
    expect(firstContributionGuide(profile, [project(2)], "me")).toMatchObject({ index: 3, href: "/app/build/project-1?tab=work&task=task-1" });
    expect(firstContributionGuide(profile, [project(3)], "me")).toMatchObject({ index: 3, href: "/app/build/project-1?tab=board&task=task-1&quality=1" });
  });

  it("requires team onboarding when applicable and marks the milestone only with contribution evidence", () => {
    const joining = { ...project(2), memberOnboarding: { reviewedProjectBrief: false, reviewedTeam: false, reviewedResources: false, acceptedProfessionalRole: false } };
    expect(firstContributionGuide(profile, [joining], "me", null)).toMatchObject({ index: 2, href: "/app/build/project-1?tab=onboarding" });
    expect(firstContributionGuide(profile, [project(2)], "me", null).index).toBe(3);
    expect(firstContributionGuide(profile, [], "me", "2026-12-23T12:00:00Z").index).toBe(4);
  });
});
