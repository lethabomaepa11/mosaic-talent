# Dynamic industry scenarios

From **Create project**, choose **Start industry scenario**, enter optional context and select **Generate scenario**. The old retail inventory brief is used only as a writing-quality example in the model prompt; it is not returned as a hardcoded scenario. Generated scenarios include a realistic brief, stakeholder facts, expected outcomes, the supported team roles and three scenario-specific starter tasks.

For general generation when both providers are configured, Gemini drafts a scenario and Groq reviews and refines it. If only one provider is configured, it generates the scenario alone. A failed or invalid Groq refinement preserves a valid Gemini draft; if neither provider can produce valid content, the API reports an error instead of falling back to fixed content.

Choose solo or team participation and planning-only or implementation. Solo workspaces are private. Team launches can be public or private. The scenario progresses from Brief to Planning, Delivery (implementation only), Review and Completed. Only an owner or project lead can advance it. Completion uses the existing task completion and feedback workflow. The phase is persisted and checked against the caller's expected phase so a stale request cannot silently advance it again. Role slots describe the team's responsibilities and role onboarding is tracked in #154.

## Configuration

Set `Gemini__ApiKey` to enable Gemini. `Gemini__Model` is optional and defaults to `gemini-3.1-flash-lite`. Existing `Groq__ApiKey` and optional `Groq__Model` settings enable Groq, which defaults to `openai/gpt-oss-20b`. Either provider may be used alone.

The 20 December 2026 Oracle incident confirmed that the previous Gemini model timed out and the old Groq default was unavailable. The replacement models returned valid scenarios from Oracle in approximately 2–3 seconds each. Both clients send the descriptive MosaicTalent/1.0 user agent. A valid Gemini draft remains available when Groq review fails, and an unavailable Gemini provider can fall through to Groq. Credentials are supplied through deployment environment variables.

## Deployment dependency

The project stores the scenario JSON and lifecycle phase. The existing migration is applied by the Oracle migration-first deployment workflow. Projects without stored JSON still use their persisted project fields. The API exposes GetIndustryScenarios, GenerateIndustryScenario, StartIndustryScenario and AdvanceIndustryScenario on BuildJourney.

## Custom prompts and refinement

Before generating an enterprise scenario, the participant can describe the business domain, operating constraints and learning goals in up to 1,600 characters. Leaving the field empty generates a general scenario. The draft exposes stakeholder facts, expected outcomes and starter work items before launch.

A refinement supplies the current validated draft and a new instruction to the generator. Directed generation uses Gemini first with Groq as a fallback, preserving the existing draft if no suitable result is returned. Only launching the selected draft creates a project. No schema migration is required.
