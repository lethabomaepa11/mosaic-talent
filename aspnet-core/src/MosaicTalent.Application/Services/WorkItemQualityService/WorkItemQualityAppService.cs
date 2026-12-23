using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.BuildJourneyService;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService;
using MosaicTalent.Services.WorkItemQualityService.DTO;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace MosaicTalent.Services.WorkItemQualityService;

[AbpAuthorize]
public partial class WorkItemQualityAppService : MosaicTalentAppServiceBase, IWorkItemQualityAppService
{
    private readonly IRepository<Developer, Guid> _developers;
    private readonly IRepository<Project, Guid> _projects;
    private readonly IRepository<ProjectMember, Guid> _members;
    private readonly IRepository<ProjectTask, Guid> _tasks;
    private readonly IRepository<WorkItemAcceptanceTest, Guid> _tests;
    private readonly IRepository<WorkItemTestRun, Guid> _runs;
    private readonly IRepository<ProjectProgressEntry, Guid> _entries;
    private readonly IDeveloperProjectAppService _projectService;
    private readonly WorkItemHistoryRecorder _history;
    private readonly IConfiguration _configuration;

    public WorkItemQualityAppService(IRepository<Developer, Guid> developers, IRepository<Project, Guid> projects,
        IRepository<ProjectMember, Guid> members, IRepository<ProjectTask, Guid> tasks,
        IRepository<WorkItemAcceptanceTest, Guid> tests, IRepository<WorkItemTestRun, Guid> runs,
        IRepository<ProjectProgressEntry, Guid> entries, IDeveloperProjectAppService projectService,
        WorkItemHistoryRecorder history, IConfiguration configuration)
    {
        _developers = developers; _projects = projects; _members = members; _tasks = tasks;
        _tests = tests; _runs = runs; _entries = entries; _projectService = projectService;
        _history = history; _configuration = configuration;
    }

    private sealed record Context(Project Project, ProjectTask Item, ProjectMember Member, Guid DeveloperId)
    {
        public bool Active => Project.Status == ProjectStatus.Open || Project.Status == ProjectStatus.InProgress;
        public bool Lead => Project.OwnerDeveloperId == DeveloperId || Member.Role == MemberRole.Lead;
        public bool Qa => Member.ProfessionalRole == CareerRole.QualityAssurance;
        public bool Own => Item.AssignedDeveloperId == DeveloperId;
        public bool Defect => Item.AffectedWorkItemId.HasValue;
        public bool CanReport => Active && !Defect && (Qa || Lead);
        public bool CanDefine => Active && (Lead || Own || Member.ProfessionalRole == CareerRole.BusinessAnalyst);
        public bool CanMarkReady => Active && Defect && Item.AssignedDeveloperId.HasValue && (Own || Lead) &&
            (Item.DefectState == WorkItemDefectState.Reported || Item.DefectState == WorkItemDefectState.RetestFailed);
        public bool CanRetest => Active && Defect && Item.DefectState == WorkItemDefectState.AwaitingRetest &&
            (Qa || Lead) && (!Own || Project.Type == ProjectType.Personal);
    }

    public async Task<WorkItemQualityWorkspaceDto> GetWorkspace(WorkItemInput input)
    {
        var context = await GetContext(input);
        var item = context.Item;
        var tests = await _tests.GetAll().Where(test => test.TenantId == item.TenantId && test.ProjectId == item.ProjectId && test.WorkItemId == item.Id)
            .OrderBy(test => test.CreationTime).ToListAsync();
        var runs = await _runs.GetAll().Where(run => run.TenantId == item.TenantId && run.ProjectId == item.ProjectId && run.WorkItemId == item.Id)
            .OrderByDescending(run => run.ExecutedAtUtc).ThenByDescending(run => run.Id).ToListAsync();
        var defects = await _tasks.GetAll().Where(task => task.TenantId == item.TenantId && task.ProjectId == item.ProjectId && task.AffectedWorkItemId == item.Id)
            .OrderByDescending(task => task.CreationTime).ToListAsync();
        DefectDetailsDto defect = null;
        if (context.Defect)
        {
            var affected = await _tasks.GetAll().FirstOrDefaultAsync(task => task.Id == item.AffectedWorkItemId && task.ProjectId == item.ProjectId && task.TenantId == item.TenantId);
            defect = new DefectDetailsDto
            {
                AffectedWorkItemId = item.AffectedWorkItemId.Value, AffectedTitle = affected?.Title ?? "Previous work item",
                ReportedByDeveloperId = item.DefectReportedByDeveloperId, State = item.DefectState ?? WorkItemDefectState.Reported,
                ReproductionSteps = item.ReproductionSteps, ExpectedResult = item.ExpectedResult, ActualResult = item.ActualResult
            };
        }
        return new WorkItemQualityWorkspaceDto
        {
            Version = item.WorkItemVersion, CanReportDefect = context.CanReport, CanDefineTest = context.CanDefine,
            CanRunTests = context.Active, CanMarkReady = context.CanMarkReady, CanRetest = context.CanRetest, Defect = defect,
            LinkedDefects = defects.Select(task => new LinkedDefectDto { Id = task.Id, Title = task.Title, State = task.DefectState ?? WorkItemDefectState.Reported }).ToList(),
            AcceptanceTests = tests.Select(Map).ToList(), TestRuns = runs.Select(Map).ToList(),
        };
    }

    private async Task<Context> GetContext(WorkItemInput input)
    {
        var tenant = AbpSession.TenantId ?? throw new UserFriendlyException("Tenant context is required.");
        var user = AbpSession.UserId ?? throw new UserFriendlyException("Sign in to continue.");
        if (input == null) throw new UserFriendlyException("Choose a work item.");
        var developer = await _developers.GetAll().FirstOrDefaultAsync(person => person.UserId == user)
            ?? throw new UserFriendlyException("Complete your profile first.");
        var member = await _members.GetAll().FirstOrDefaultAsync(person => person.ProjectId == input.ProjectId && person.TenantId == tenant && person.DeveloperId == developer.Id)
            ?? throw new UserFriendlyException("Project membership is required.");
        var project = await _projects.GetAll().FirstOrDefaultAsync(item => item.Id == input.ProjectId && item.TenantId == tenant)
            ?? throw new UserFriendlyException("Project not found.");
        var task = await _tasks.GetAll().FirstOrDefaultAsync(item => item.Id == input.WorkItemId && item.ProjectId == project.Id && item.TenantId == tenant)
            ?? throw new UserFriendlyException("Work item not found.");
        return new Context(project, task, member, developer.Id);
    }

    private static string Required(string value, int min, int max, string message)
    {
        var text = value?.Trim() ?? "";
        if (text.Length < min || text.Length > max) throw new UserFriendlyException(message);
        return text;
    }

    private static void RequireRequestId(Guid requestId)
    {
        if (requestId == Guid.Empty) throw new UserFriendlyException("A request identifier is required.");
    }

    private static void VerifyVersion(Context context, Guid? expectedVersion)
    {
        if (context.Item.WorkItemVersion != expectedVersion)
            throw new UserFriendlyException("This defect has changed. Refresh before continuing.");
    }

    private static string OptionalEvidenceUrl(string value)
    {
        var text = value?.Trim();
        if (string.IsNullOrEmpty(text)) return null;
        if (text.Length > 2048 || !Uri.TryCreate(text, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            throw new UserFriendlyException("Use an HTTP or HTTPS evidence link.");
        return text;
    }

    private string InternalEvidenceUrl(Guid projectId, Guid workItemId)
    {
        var root = _configuration["App:ClientRootAddress"] ?? "https://mosaictalent.co.za";
        if (!Uri.TryCreate(root, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp))
            root = "https://mosaictalent.co.za";
        return $"{root.TrimEnd('/')}/app/build/{projectId}?tab=board&task={workItemId}&quality=1";
    }

    private static AcceptanceTestDto Map(WorkItemAcceptanceTest test) => new()
    {
        Id = test.Id, AuthorDeveloperId = test.AuthorDeveloperId, Title = test.Title, Steps = test.Steps,
        ExpectedResult = test.ExpectedResult, CreatedAt = test.CreationTime,
    };

    private static TestRunDto Map(WorkItemTestRun run) => new()
    {
        Id = run.Id, AcceptanceTestId = run.AcceptanceTestId, TesterDeveloperId = run.TesterDeveloperId, TesterProfessionalRole = run.TesterProfessionalRole,
        ProgressEntryId = run.ProgressEntryId, Outcome = run.Outcome, IsSelfVerification = run.IsSelfVerification,
        ActualResult = run.ActualResult, EvidenceUrl = run.EvidenceUrl, ExecutedAtUtc = run.ExecutedAtUtc,
    };
}
