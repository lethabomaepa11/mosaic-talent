# Professional roles and career aspirations

The onboarding account step and editable collaboration preferences ask which career interests the participant. Business Analyst, Software Developer, QA Tester and Open to anything are available. The preference is persisted on `DeveloperProfile` and included in AI project matching. Existing profiles default to Open to anything, and older callers that omit the preference keep their saved value.

Create Project lets the creator choose their professional role and optionally define a team plan with Business Analyst, Software Developer and QA Tester slots. Planned capacity includes the creator and totals two to eight people. Industry scenario teams start with one BA, two developers and one tester as the initial exercise plan. Solo scenarios have a chosen professional role but no staffing quota. The creator can choose a different model for ordinary projects. Role balance reflects actual filled and planned slots, and unstaffed roles are presented as opportunities. There is no universal required staffing ratio.

Joining a project or accepting an invitation requires a specific professional role, including when the member's aspiration is Open to anything. The central workspace join modal displays available slots, and AI matching prefers projects that have room for the desired role. Existing members can choose or change their own professional role from the Team tab. A professional role is separate from the project owner/Lead/Member permissions used for management.

The backend validates the role plan and admission capacity for direct joins, accepted invitations and role changes. The project's roster version is an optimistic concurrency token so concurrent admissions cannot both reserve a single remaining slot. Existing memberships without a role remain readable and can select one when ready. The old project-detail and AI comparison join actions route participants through the workspace's role-selection and workload confirmation flow.

## Migration dependency

The owner must generate and review a migration covering `DeveloperProfile.CareerAspiration`, `ProjectMember.ProfessionalRole`, and `Project.BusinessAnalystSlots`, `SoftwareDeveloperSlots`, `QualityAssuranceSlots` and `RoleRosterVersion`, together with the pending #153 scenario fields. The API and database must be updated together before live verification. No migration command was run by the agent.
