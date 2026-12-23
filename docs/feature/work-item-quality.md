# Work item quality and defect evidence

Members can open Quality from a work item's details drawer. Owners, project leads, Business Analysts and the current assignee can define reusable acceptance tests with a title, test steps and expected result. Any active project member can record an execution as Pass, Fail or Blocked, with observed results and an optional evidence link. Each execution preserves the tester's professional role and timestamp, and creates a linked contribution entry. Repeating a submission request does not create a second execution or contribution.

QA members, owners and project leads can report a defect against an existing work item. The defect appears as a separate work item with its original reproduction steps, expected and actual results, and the reporting member in the member-only Quality section. It is available for a developer to claim or a backlog manager to assign. The affected item links to its reported defects.

A developer who has been assigned a defect, or a project lead, marks its fix ready for retest. The defect remains in progress until an authorized QA member or project lead records a passing retest. In a group the verifier must be different from the repair assignee. A failed retest returns the defect for further work and a blocked retest remains awaiting verification. A solo project permits self-verification and records that provenance. Verified defects cannot be reopened through the ordinary status selector.

The work item history records test definitions, executions and defect state transitions. Result details, evidence links and historical runs remain visible to project members. Text-only test executions use a private link to the relevant quality workspace as their contribution evidence. Existing planning revisions and ordinary work items retain their data and behavior.

The additive `WorkItemQualityEvidence` migration creates the acceptance-test and test-run tables, and adds nullable defect metadata to existing work items. EF Core's compile-time relational package is aligned with the 10.0.16 runtime to resolve the existing claim-path type-load error. Claims use the work item's concurrency token within the same unit of work as their history entry, protecting simultaneous claims and allowing the existing integration-test provider to exercise the path.

The Oracle deployment applies this committed migration before promoting the API.
