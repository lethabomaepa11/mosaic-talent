# Industry scenarios

From **Create project**, choose **Start industry scenario** to launch the versioned retail inventory management scenario. The scenario provides a vague business brief, stakeholder facts, measurable expected outcomes and role slots for a Business Analyst, Software Developer and QA Tester. Participants clarify requirements and choose their own technology and design approach.

Choose solo or team participation and planning-only or implementation. Solo workspaces are private. Team launches can be public or private. A planning-only workspace has requirements, technical design and review tasks with acceptance criteria. An implementation workspace replaces the technical design review with a delivery task. The tasks use the same board, resources, contribution evidence and project membership as an ordinary build.

The scenario progresses from Brief to Planning, Delivery (implementation only), Review and Completed. Only an owner or project lead can advance it. Completion uses the existing task completion and feedback workflow. The phase is persisted and checked against the caller's expected phase so a stale request cannot silently advance it again. Role slots describe the team's responsibilities and role onboarding is tracked in #154.

## Deployment dependency

The existing `Project` entity now has `ScenarioKey`, `ScenarioPlanningOnly` and `ScenarioPhase`. The owner must generate, review and apply the database migration before deploying this API version. Existing projects have no scenario identity and continue using the existing workspace flow. No migration command was executed by the agent.

The API exposes `GetIndustryScenarios`, `StartIndustryScenario` and `AdvanceIndustryScenario` on `BuildJourney`.
