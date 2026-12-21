# Project work items

The project Work items tab uses the existing project task entities and identifiers. All work items, My work items and Unassigned are direct tabs. Board and List presentations share the same scope and existing assignment/status actions. Selecting an item opens a responsive detail panel, including a direct URL using the existing board/task query parameters.

The detail panel exposes description, acceptance criteria, status, professional role, assignment, dates and linked contribution evidence. Owners, project leads and the current assignee can edit the item while the project is active. A project member can claim an available item or share linked work. Completed projects remain viewable. History and contribution evidence require project membership.

New work item history records capture the actor, UTC timestamp, field and previous/new value. Creation, AI-generated items, claim, reassignment, status changes, editable details and linked evidence produce history entries. No-op updates avoid duplicate records. Existing items keep their original creation and modification dates without fabricated historical events. A concurrency token rejects stale detail edits and protects history consistency during competing tracked writes.

Work evidence submitted from a work item is linked to that item. The server verifies that the item belongs to the same project before accepting the contribution. This is the first task-level evidence component of #157. The visual label changes do not rename existing API endpoints or database tables.

On phones, a labelled project-section selector replaces the desktop navigation tabs. The selected section follows the existing URL, and work item actions remain directly accessible. Desktop and tablet layouts retain the project tabs.

## Migration

The WorkItemHistoryAndEvidence migration is committed. For future schema changes, restore the project-local EF 10.0.16 tool and startup project dependencies from aspnet-core:

```powershell
dotnet tool restore
dotnet restore src/MosaicTalent.Web.Host/MosaicTalent.Web.Host.csproj
dotnet tool run dotnet-ef migrations add WorkItemHistoryAndEvidence --project src/MosaicTalent.EntityFrameworkCore --startup-project src/MosaicTalent.Web.Host
```

Existing records require no backfill. Oracle applies the committed migration before deployment.
