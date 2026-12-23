using Abp.UI;
using Microsoft.EntityFrameworkCore;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using MosaicTalent.Services.WorkItemQualityService.DTO;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace MosaicTalent.Services.WorkItemQualityService;

public partial class WorkItemQualityAppService
{
    public async Task<Guid> ReportDefect(ReportDefectInput input)
    {
        var context = await GetContext(input);
        RequireRequestId(input.RequestId);
        var affected = context.Item;
        var existing = await _tasks.GetAll().FirstOrDefaultAsync(task => task.Id == input.RequestId && task.TenantId == affected.TenantId &&
            task.ProjectId == affected.ProjectId && task.AffectedWorkItemId == affected.Id && task.DefectReportedByDeveloperId == context.DeveloperId);
        if (existing != null) return existing.Id;
        if (!context.CanReport) throw new UserFriendlyException("A QA teammate or project lead can report a defect against an active work item.");
        var task = new ProjectTask
        {
            Id = input.RequestId, TenantId = affected.TenantId, ProjectId = affected.ProjectId,
            AffectedWorkItemId = affected.Id, DefectReportedByDeveloperId = context.DeveloperId,
            DefectState = WorkItemDefectState.Reported, ProfessionalRole = CareerRole.SoftwareDeveloper, Status = ProjectTaskStatus.Todo,
            Title = Required(input.Title, 3, 180, "Enter a defect title."),
            ReproductionSteps = Required(input.ReproductionSteps, 5, 2000, "Document reproducible steps."),
            ExpectedResult = Required(input.ExpectedResult, 5, 2000, "Describe the expected result."),
            ActualResult = Required(input.ActualResult, 5, 2000, "Describe the actual result."),
            WorkItemVersion = Guid.NewGuid(),
        };
        task.Description = "Review the linked defect details and reproduce the reported behavior.";
        task.AcceptanceCriteria = "Pass the defect retest against the recorded expected result.";
        await _tasks.InsertAsync(task);
        await _history.RecordAsync(task, context.DeveloperId, "Created", null, task.Title);
        await _history.RecordAsync(task, context.DeveloperId, "Defect reported", null, affected.Title);
        await _history.RecordAsync(affected, context.DeveloperId, "Linked defect reported", null, task.Title);
        await CurrentUnitOfWork.SaveChangesAsync();
        return task.Id;
    }

    public async Task<AcceptanceTestDto> DefineAcceptanceTest(DefineAcceptanceTestInput input)
    {
        var context = await GetContext(input);
        RequireRequestId(input.RequestId);
        var item = context.Item;
        var existing = await _tests.GetAll().FirstOrDefaultAsync(test => test.Id == input.RequestId && test.TenantId == item.TenantId &&
            test.ProjectId == item.ProjectId && test.WorkItemId == item.Id && test.AuthorDeveloperId == context.DeveloperId);
        if (existing != null) return Map(existing);
        if (!context.CanDefine) throw new UserFriendlyException("The assignee, business analyst or a project lead can define tests.");
        var test = new WorkItemAcceptanceTest
        {
            Id = input.RequestId, TenantId = item.TenantId, ProjectId = item.ProjectId, WorkItemId = item.Id, AuthorDeveloperId = context.DeveloperId,
            Title = Required(input.Title, 3, 140, "Enter an acceptance test title."),
            Steps = Required(input.Steps, 5, 2000, "Document the steps to run the test."),
            ExpectedResult = Required(input.ExpectedResult, 5, 2000, "Describe the expected result."),
        };
        await _tests.InsertAsync(test);
        await _history.RecordAsync(item, context.DeveloperId, "Acceptance test added", null, test.Title);
        await CurrentUnitOfWork.SaveChangesAsync();
        return Map(test);
    }

    public async Task MarkDefectReady(MarkDefectReadyInput input)
    {
        var context = await GetContext(input);
        VerifyVersion(context, input.ExpectedVersion);
        if (!context.CanMarkReady) throw new UserFriendlyException("Assign the defect and have the assignee or project lead mark the fix ready for retest.");
        await ChangeDefectState(context, WorkItemDefectState.AwaitingRetest);
        await _projectService.UpdateProjectTaskStatus(new UpdateProjectTaskStatusInput
        { ProjectId = context.Project.Id, TaskId = context.Item.Id, Status = "in-progress" });
    }

    public async Task<TestRunDto> RecordTestRun(RecordTestRunInput input)
    {
        var context = await GetContext(input);
        RequireRequestId(input.RequestId);
        var item = context.Item;
        var existing = await _runs.GetAll().FirstOrDefaultAsync(run => run.Id == input.RequestId && run.TenantId == item.TenantId &&
            run.ProjectId == item.ProjectId && run.WorkItemId == item.Id && run.TesterDeveloperId == context.DeveloperId);
        if (existing != null) return Map(existing);
        if (!context.Active || !input.Outcome.HasValue || !Enum.IsDefined(input.Outcome.Value))
            throw new UserFriendlyException("Choose a valid test outcome in an active project.");
        var retest = !input.AcceptanceTestId.HasValue;
        string testTitle, expected;
        if (retest)
        {
            VerifyVersion(context, input.ExpectedVersion);
            if (!context.CanRetest) throw new UserFriendlyException("The fix must be ready for an independent QA or lead retest.");
            testTitle = "Defect retest";
            expected = item.ExpectedResult;
        }
        else
        {
            var test = await _tests.GetAll().FirstOrDefaultAsync(test => test.Id == input.AcceptanceTestId.Value && test.TenantId == item.TenantId &&
                test.ProjectId == item.ProjectId && test.WorkItemId == item.Id) ?? throw new UserFriendlyException("Acceptance test not found for this work item.");
            testTitle = test.Title;
            expected = test.ExpectedResult;
        }
        var run = new WorkItemTestRun
        {
            Id = input.RequestId, TenantId = item.TenantId, ProjectId = item.ProjectId, WorkItemId = item.Id, AcceptanceTestId = input.AcceptanceTestId,
            TesterDeveloperId = context.DeveloperId, TesterProfessionalRole = context.Member.ProfessionalRole, ProgressEntryId = Guid.NewGuid(), Outcome = input.Outcome.Value, IsSelfVerification = context.Own,
            ActualResult = Required(input.ActualResult, 5, 2000, "Document the observed result."),
            EvidenceUrl = OptionalEvidenceUrl(input.EvidenceUrl), ExecutedAtUtc = DateTime.UtcNow,
        };
        var reflection = $"Outcome: {run.Outcome}. Expected: {expected}";
        var evidence = new ProjectProgressEntry
        {
            Id = run.ProgressEntryId, TenantId = item.TenantId, ProjectId = item.ProjectId, WorkItemId = item.Id, DeveloperId = context.DeveloperId,
            Title = $"{testTitle} ({run.Outcome})", Summary = run.ActualResult,
            EvidenceUrl = run.EvidenceUrl ?? InternalEvidenceUrl(item.ProjectId, item.Id),
            SelfReview = reflection.Substring(0, Math.Min(reflection.Length, 2000)),
        };
        await _entries.InsertAsync(evidence);
        await _runs.InsertAsync(run);
        await _history.RecordAsync(item, context.DeveloperId, retest ? "Defect retest" : "Acceptance test result", null, $"{testTitle}: {run.Outcome}");
        if (retest && run.Outcome != WorkItemTestOutcome.Blocked)
            await ChangeDefectState(context, run.Outcome == WorkItemTestOutcome.Pass ? WorkItemDefectState.Verified : WorkItemDefectState.RetestFailed);
        await CurrentUnitOfWork.SaveChangesAsync();
        if (retest && run.Outcome == WorkItemTestOutcome.Pass)
            await _projectService.UpdateProjectTaskStatus(new UpdateProjectTaskStatusInput { ProjectId = item.ProjectId, TaskId = item.Id, Status = "done" });
        return Map(run);
    }

    private async Task ChangeDefectState(Context context, WorkItemDefectState state)
    {
        var item = context.Item;
        await _history.RecordAsync(item, context.DeveloperId, "Defect state", item.DefectState?.ToString(), state.ToString());
        item.DefectState = state;
        item.WorkItemVersion = Guid.NewGuid();
        await CurrentUnitOfWork.SaveChangesAsync();
    }
}
