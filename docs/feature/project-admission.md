# Project admission and join requests

Projects support automatic public joining, public joining with owner or lead approval, and private invitation-only participation. The create form offers an admission choice when discovery is enabled, and owners or leads can update the policy in project settings. Older projects derive the policy from their existing visibility setting.

For an approval-required project, an applicant chooses an available professional role and confirms the time commitment before sending a request. A request does not create a membership. Owners and project leads see pending requests in the Team tab and can approve or decline with an optional decision note. Applicants see their request status on the project and Home, and can withdraw a pending application. Owners and applicants receive notifications using the existing notification service.

Approval rechecks eligibility, the professional role and total capacity, and the applicant's workload. If workload has increased beyond what the applicant confirmed, they need to withdraw and submit again. Invitations are explicit authorized offers and continue to support direct acceptance with a selected professional role. Approval-required projects reject direct join calls without an invitation. Private projects are invitation only. Changing admission policy affects future join attempts; outstanding requests can still be withdrawn or declined.

Requests maintain a single record for each project and applicant, with a unique database index and an optimistic status concurrency check. Project roster version checks coordinate concurrent admissions, policy changes and role reservations; a former teammate's soft-deleted membership is restored when they are admitted again. The role and authorization models remain separate.

## Migration dependency

The owner must generate and review a migration for `Project.AdmissionPolicy` and `ProjectJoinRequests` with its unique index, alongside the pending scenario and professional-role model changes. The deployment pipeline can apply committed migrations after the revised Oracle deploy script has been installed. No database migration command has been run by the agent.
