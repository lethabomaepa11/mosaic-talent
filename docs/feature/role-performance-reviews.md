# Role-based performance reviews

Completed project members can open the Performance reviews tab in the workspace. Reviews use the server-defined rubric version 2026.1 for Business Analysts, Software Developers and QA Testers. Five shared dimensions cover business understanding, judgement, communication, ownership/adaptability and quality, plus two role-specific dimensions.

Each scored dimension requires one or more existing contribution entries from the reviewed person on the same project. Missing evidence is unassessed. A score of zero represents an assessed unacceptable outcome. The scale is 0 unacceptable, 1 needs substantial support, 2 developing, 3 meets expectations, 4 exceeds expectations and 5 exceptional.

A project teammate can submit one review per reviewed member. The review is private to its author and recipient, with project membership and tenant checks on all endpoints. A reviewer can revise their review. Version checks reject stale revisions and a unique database index prevents duplicate review records. The reviewee can respond, request correction or withdraw a dispute. A reviewer revision does not silently clear a reviewee's dispute.

For a rubric, each dimension is the arithmetic mean of non-disputed human scores, rounded to two decimals. Disputed evidence is counted separately. The overall rating is the equally weighted mean of dimension scores only when every dimension is assessed. AI does not submit ratings. Legacy peer review ratings and reward points remain available independently.

The review uses existing work evidence for completed projects and scenarios. More granular task links and structured QA defect evidence remain tracked under #157.

## Migration

The RolePerformanceReviews migration is generated and committed with this feature. The repository-pinned EF tool is restored from the aspnet-core directory:

```powershell
dotnet tool restore
dotnet restore src/MosaicTalent.Web.Host/MosaicTalent.Web.Host.csproj
dotnet tool run dotnet-ef migrations add RolePerformanceReviews --project src/MosaicTalent.EntityFrameworkCore --startup-project src/MosaicTalent.Web.Host
```

The migration creates the performance review table and its indexes. The Oracle deployment applies committed migration files before promoting the API.
