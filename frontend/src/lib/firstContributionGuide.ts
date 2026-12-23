import type { IDeveloperProfile } from "@/providers/developer-provider/context";
import type { BuildProject } from "@/providers/build-provider/context";
import { complete } from "./buildJourney";

export const guideSteps = ["Complete your profile", "Start or join a project", "Get ready to contribute", "Share your first evidence"];

export function firstContributionGuide(profile: IDeveloperProfile, projects: BuildProject[], developerId: string, firstContributionAtUtc?: string | null) {
  const active = projects.filter(project => project.isMember && !complete(project.status));
  const project = active.find(item => item.tasks.some(task => task.assignedMemberId === developerId)) ?? active[0];
  const selectedRole = project?.members.find(member => member.id === developerId)?.professionalRole;
  const role = selectedRole ?? profile.careerAspiration;
  const assignedTask = project?.tasks.find(task => task.assignedMemberId === developerId && task.status !== "done")
    ?? project?.tasks.find(task => task.assignedMemberId === developerId);
  const workspace = project ? `/app/build/${project.id}` : "/app/work";
  const planning = role === 1 || project?.industryScenario?.planningOnly === true;
  const taskLink = assignedTask ? `&task=${assignedTask.id}` : "";

  if (firstContributionAtUtc) return { index: 4, title: "Your first contribution is recorded", description: "Your evidence is now part of your Mosaic Talent progress. Keep improving it through feedback.", href: "/app/profile", action: "See your progress" };
  if (!profile.hasCompletedOnboarding) return { index: 0, title: "Complete your profile", description: "Choose your career aspiration and share the skills and goals that help you find suitable projects.", href: "/app/build-profile", action: "Complete profile" };
  if (!project) return { index: 1, title: "Find your first project", description: "Join a team through Explore or start your own enterprise scenario. Pick a role that you want to practise.", href: "/app/explore", action: "Explore projects", secondaryHref: "/app/projects/create", secondaryAction: "Start a project" };
  if (!selectedRole) return { index: 2, title: "Choose your project role", description: "Open the Team section and select the professional role you want to practise in this project.", href: `${workspace}?tab=team`, action: "Choose role" };
  if (project.memberOnboarding && !project.memberOnboarding.completedAtUtc) return { index: 2, title: "Meet your team and get onboarded", description: "Read the brief, review team resources, confirm your role and choose a suitable first work item.", href: `${workspace}?tab=onboarding`, action: "Open team onboarding" };
  if (!planning && !assignedTask) return { index: 2, title: "Choose a work item", description: role === 3 ? "Choose a test or verification item, read its acceptance criteria and record expected outcomes." : "Choose or claim a starter work item. Read its description and acceptance criteria before starting.", href: `${workspace}?tab=board`, action: "Open work items" };
  if (planning) return { index: 3, title: "Submit your first plan", description: "In Planning, clarify requirements and document your assumptions, decisions and acceptance tests. Submit a reviewable planning artifact.", href: `${workspace}?tab=planning`, action: "Open planning" };
  if (role === 3) return { index: 3, title: "Record your first QA result", description: "Open the work item, use Tests & defects to record the outcome and attach useful evidence. Report a defect if the behaviour differs from the requirements.", href: `${workspace}?tab=board${taskLink}&quality=1`, action: "Open quality checks" };
  return { index: 3, title: "Share your first contribution", description: "Complete a useful change, record what you achieved and link the evidence in Work & feedback. Include a reflection on what you learned.", href: `${workspace}?tab=work${taskLink}`, action: "Record contribution" };
}
