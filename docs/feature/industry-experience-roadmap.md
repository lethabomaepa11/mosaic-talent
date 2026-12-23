# Mosaic Talent industry experience roadmap

Planning snapshot. The goal is to help learners practise how a software company works, improve judgement through real evidence and receive an industry readiness report. The initial inventory scenario has expanded into dynamic enterprise scenarios with deliberately vague requirements.

## MVP 2 – Industry experience and readiness

Initial roles are Business Analyst, Software Developer and QA Tester. Users can work alone with an AI BA, form a group, or join a team already underway. A planning-only participant can finish the scenario by submitting and reviewing design evidence. Implementation is encouraged.

### Implementation order

| Order | Issue | Dependencies / outcome |
| --- | --- | --- |
| 1 | [#152 AI-generated projects and repair challenges](https://github.com/lethabomaepa11/mosaic-talent/issues/152), [#169 Explore](https://github.com/lethabomaepa11/mosaic-talent/issues/169) | Deployed via [PR #170](https://github.com/lethabomaepa11/mosaic-talent/pull/170). AI provider reliability improved in [#193](https://github.com/lethabomaepa11/mosaic-talent/pull/193); authenticated end-to-end pilot evidence remains pending. |
| 2 | [#153 Inventory scenario and lifecycle](https://github.com/lethabomaepa11/mosaic-talent/issues/153) | Deployed with dynamic scenario generation via [#187](https://github.com/lethabomaepa11/mosaic-talent/pull/187). |
| 3 | [#154 Professional roles and onboarding](https://github.com/lethabomaepa11/mosaic-talent/issues/154) | Deployed via [#177](https://github.com/lethabomaepa11/mosaic-talent/pull/177) and [#181](https://github.com/lethabomaepa11/mosaic-talent/pull/181). Career aspirations, role selection, role slots and balance feedback are available. |
| 4 | [#155 Join an existing team and onboard](https://github.com/lethabomaepa11/mosaic-talent/issues/155) | Deployed via [#177](https://github.com/lethabomaepa11/mosaic-talent/pull/177) and [#181](https://github.com/lethabomaepa11/mosaic-talent/pull/181). Per-member checklist and role-appropriate first work item are available. |
| 5 | [#156 Requirements and planning submissions](https://github.com/lethabomaepa11/mosaic-talent/issues/156) | [PR #202](https://github.com/lethabomaepa11/mosaic-talent/pull/202) merged into dev: versioned artifacts, clarifications, decisions, BA backlog management and design-only completion. |
| 6 | [#157 Tasks, defects and contribution evidence](https://github.com/lethabomaepa11/mosaic-talent/issues/157) | Work Items and change history deployed in [#199](https://github.com/lethabomaepa11/mosaic-talent/pull/199). Structured QA defects, acceptance tests, test runs and verification merged into dev in [#203](https://github.com/lethabomaepa11/mosaic-talent/pull/203). |
| 7 | [#158 Workplace reviews and 0–5 ratings](https://github.com/lethabomaepa11/mosaic-talent/issues/158) | Deployed in [#200](https://github.com/lethabomaepa11/mosaic-talent/pull/200): evidence-backed human ratings, private feedback and disputes. |
| 8 | [#159 Career progression rewards](https://github.com/lethabomaepa11/mosaic-talent/issues/159) | Deployed in [#190](https://github.com/lethabomaepa11/mosaic-talent/pull/190): progression milestones, targeted next actions and mentor eligibility. |
| 9 | [#160 Industry readiness report](https://github.com/lethabomaepa11/mosaic-talent/issues/160) | Deployed in [#200](https://github.com/lethabomaepa11/mosaic-talent/pull/200): private reports and selected evidence PDF export. |
| 10 | [#161 AI BA for unmatched participants](https://github.com/lethabomaepa11/mosaic-talent/issues/161) | On-demand conversation and explicit planning proposals merged into dev in [#207](https://github.com/lethabomaepa11/mosaic-talent/pull/207). |
| 11 | [#206 Enterprise scenario prompts and refinement](https://github.com/lethabomaepa11/mosaic-talent/issues/206) | Owner prioritised custom domains and iterative refinement. Merged into dev in [#208](https://github.com/lethabomaepa11/mosaic-talent/pull/208). |
| 12 | [#205 Passwordless sign-in](https://github.com/lethabomaepa11/mosaic-talent/issues/205) | [PR #209](https://github.com/lethabomaepa11/mosaic-talent/pull/209) open. Existing users can request a single-use email OTP. Production mailbox verification remains pending. |
| 13 | [#204 First contribution tutorial](https://github.com/lethabomaepa11/mosaic-talent/issues/204) | Implemented: role-aware next actions, resumable guide and completion based on real contribution evidence. |
| 14 | [#162 Pilot and retention measurement](https://github.com/lethabomaepa11/mosaic-talent/issues/162) | Release gate for the complete human-team and solo AI-assisted journeys. Set analytics baselines before growth. |

### Reuse existing capabilities

Admission policy, tracked in [#171](https://github.com/lethabomaepa11/mosaic-talent/issues/171), is an additional MVP requirement before team onboarding. Any project should support automatic public joining, public joining with owner or Lead approval, and private invitation-only participation. Existing membership and invitations supply the authority model; pending applicants must not receive private workspace access, and capacity, eligibility and concurrent decisions must be checked.

The #171 admission policies and join-request workflow were deployed with the scenario, role and team onboarding changes in #177 and #181.

The independent positioning and graphics work in [#172](https://github.com/lethabomaepa11/mosaic-talent/issues/172) was deployed via [PR #174](https://github.com/lethabomaepa11/mosaic-talent/pull/174). Public and workspace copy serves aspiring Business Analysts, QA Testers, Software Developers and people exploring technology careers. Role-balance feedback uses the team's chosen role slots and current membership rather than a fixed universal staffing ratio.

Oracle migration-first deployment is tracked in [#173](https://github.com/lethabomaepa11/mosaic-talent/issues/173). [PR #175](https://github.com/lethabomaepa11/mosaic-talent/pull/175) includes the tested migration-first script and CI regression harness. The VM script is installed. [Release #201](https://github.com/lethabomaepa11/mosaic-talent/pull/201) passed Oracle deployment, and the Work Items and Role Performance Reviews migration IDs were verified in the production database history.

- BuildJourney and private projects – membership, consent-based invitations, project wiki/resources, claimable tasks and contribution evidence.
- Project spec and task generation – existing Groq-backed generation, deduplication and repair draft work in #152.
- Developer onboarding and learning paths – skills, goals, availability, profile and contextual suggestions.
- PeerReview and teamwork rating – project-scoped reviews, system-managed scores and AI feedback.
- Gamification – progression levels, badges and a reward ledger with unique event keys.
- Portfolio and profile – contribution history and user-controlled presentation of work.

Issues #129 and #130 remain open with existing implementation history. Verify those foundations during #162 and resolve any genuine remaining blockers before treating the new release as ready. The retired standalone AI Simulator (#93) is historical context; new AI participants belong inside the project workflow.

### Measurement design

Use evidence-linked dimensions common across roles (business understanding, judgement, communication, quality, adaptability, ownership) plus role-specific dimensions. A final rating is 0–5, using a documented, versioned rubric. Suggested anchors: 0 unacceptable evaluated outcome, 1 needs substantial support, 2 developing, 3 meets expectations, 4 exceeds expectations, 5 exceptional. Missing or insufficient evidence stays unassessed. Separate competency ratings from reward points. Show human and AI feedback provenance and allow the user to respond to disputed feedback.

The report should show the role, scenario, reviewed contributions, rubric, rating, skill gaps, and practical next steps. It records demonstrated performance in simulations and does not certify employment suitability.

### Proposed release gate and retention metrics

Run at least one multidisciplinary team and one unmatched solo participant through onboarding, planning, delivery or design-only completion, review, reward and report. Require the full journey to work with the real backend, mobile and desktop, role permissions and reliable persistence. Generate, review and test migrations with approved schema changes. The Oracle workflow applies committed migrations before API promotion.

Measure activation (first useful contribution or reviewed planning submission / eligible new users), onboarding completion, median time to first contribution, review and report completion, D7/D30 returning users (cohort denominator), repeat scenario starts, and completion of a recommended improvement task. Establish pilot baselines before committing numerical retention targets. Track AI use and operating cost alongside usage. Use meaningful milestones, not notification volume, as the retention objective.

## Phase 2 – AI colleagues and repeated practice

- [#163 Scheduled AI colleagues](https://github.com/lethabomaepa11/mosaic-talent/issues/163) – durable, bounded delivery of requirements and changes; quiet hours, timezone, acknowledgement and duplicate-safe jobs.
- [#164 AI QA teammate](https://github.com/lethabomaepa11/mosaic-talent/issues/164) – grounded defect reports and reproducible acceptance tests; execution only when supported by a bounded isolated runner.
- [#165 Weekly development plans](https://github.com/lethabomaepa11/mosaic-talent/issues/165) – personalised practice based on verified gaps, availability and feedback.

## Phase 3 – Career progression and employer evidence

- [#166 Scenario catalog, advanced roles and mentoring](https://github.com/lethabomaepa11/mosaic-talent/issues/166) – additional ERP contexts, architects/project managers and evidence-based leadership opportunities.
- [#167 Employer-facing evidence and interview preparation](https://github.com/lethabomaepa11/mosaic-talent/issues/167) – selective export, revocable sharing and interview prompts grounded in the user's own work.

Progress through each phase after validating the previous milestone. No calendar estimates have been assigned until issue-level scope and migration dependencies are confirmed.

GitHub tracking issue: [#168](https://github.com/lethabomaepa11/mosaic-talent/issues/168).
