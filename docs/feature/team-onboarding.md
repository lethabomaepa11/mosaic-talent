# Onboarding into an existing project team

A newly admitted team member receives a workspace Onboarding tab. This includes the current brief and milestone, team contacts and professional roles, shared resources and decisions, and the member's chosen role responsibilities. Members can save checklist progress and return to it later. Existing memberships retain their current project access and progress.

The final step selects an available first task appropriate to the member's role. Starter tasks with a matching role are listed first; unassigned general tasks remain available, and solo participants can take work across roles. The member can also choose a task already assigned to them. Completing the checklist validates membership, the accepted role, reviewed items and the selected task, then claims the task using the existing atomic task-claim operation and records completion. A task assigned elsewhere or an inappropriate role is rejected. Changing a professional role before onboarding is complete clears the accepted role and first task selection.

Task creators may optionally label a task for a Business Analyst, Software Developer or QA Tester. The industry scenario's starter tasks contain role labels and support a planning-only technical design task. Project progress, existing task assignments and shared resources stay intact when someone joins.

## Migration dependency

The owner must generate and review the combined migration for the `ProjectMember` checklist and completion fields and `ProjectTask.ProfessionalRole`, together with the scenario, career and admission model changes. The migration-first deployment workflow applies committed migrations after the revised Oracle script is installed. No migration commands were run by the agent.

From `aspnet-core` on `lethabo/feature/155-team-onboarding`, the owner can generate the migration with the following command.

```powershell
dotnet ef migrations add IndustryExperienceRolesAdmissionOnboarding --project src/MosaicTalent.EntityFrameworkCore --startup-project src/MosaicTalent.Web.Host
```

Review the generated migration and model snapshot. The migration compatibility test must pass before merging the changes.
