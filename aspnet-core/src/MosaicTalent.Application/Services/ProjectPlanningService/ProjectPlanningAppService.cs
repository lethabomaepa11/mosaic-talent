using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.AiService;
using MosaicTalent.Services.ProjectPlanningService.DTO;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace MosaicTalent.Services.ProjectPlanningService;

[AbpAuthorize]
public partial class ProjectPlanningAppService : MosaicTalentAppServiceBase, IProjectPlanningAppService
{
    private readonly IRepository<Developer, Guid> _developers;
    private readonly IRepository<Project, Guid> _projects;
    private readonly IRepository<ProjectMember, Guid> _members;
    private readonly IRepository<ProjectPlanningQuestion, Guid> _questions;
    private readonly IRepository<ProjectPlanningRevision, Guid> _revisions;
    private readonly IRepository<ProjectProgressEntry, Guid> _entries;
    private readonly IConfiguration _configuration;
    private int Tenant => AbpSession.TenantId ?? throw new UserFriendlyException("Tenant context is required.");

    public ProjectPlanningAppService(IRepository<Developer, Guid> developers, IRepository<Project, Guid> projects,
        IRepository<ProjectMember, Guid> members, IRepository<ProjectPlanningQuestion, Guid> questions,
        IRepository<ProjectPlanningRevision, Guid> revisions, IRepository<ProjectProgressEntry, Guid> entries,
        IConfiguration configuration, IRepository<ProjectPlanningAiMessage, Guid> aiMessages,
        IGeminiChatService gemini, IGroqChatService groq)
    {
        _developers = developers; _projects = projects; _members = members; _questions = questions;
        _revisions = revisions; _entries = entries; _configuration = configuration;
        _aiMessages = aiMessages; _gemini = gemini; _groq = groq;
    }

    public async Task<PlanningWorkspaceDto> GetWorkspace(Guid projectId)
    {
        var developerId = await CurrentDeveloperId();
        var project = await EnsureMember(projectId, developerId);
        var questions = await _questions.GetAll().Where(question => question.TenantId == Tenant && question.ProjectId == projectId)
            .OrderByDescending(question => question.CreationTime).ToListAsync();
        var revisions = await _revisions.GetAll().Where(revision => revision.TenantId == Tenant && revision.ProjectId == projectId)
            .OrderByDescending(revision => revision.CreationTime).ThenByDescending(revision => revision.RevisionNumber).ToListAsync();
        var workspace = new PlanningWorkspaceDto { CanContribute = IsActive(project), Questions = questions.Select(Map).ToList(), Revisions = revisions.Select(Map).ToList() };
        workspace.AiBusinessAnalystAvailable = IsSoloScenario(project, developerId);
        if (workspace.AiBusinessAnalystAvailable)
            workspace.AiMessages = (await AiConversation(projectId, developerId).OrderBy(message => message.CreationTime).ToListAsync()).Select(MapAi).ToList();
        return workspace;
    }

    public async Task<PlanningQuestionDto> AskQuestion(AskPlanningQuestionInput input)
    {
        var developerId = await CurrentDeveloperId();
        var project = await EnsureMember(input.ProjectId, developerId);
        EnsureActive(project);
        var question = new ProjectPlanningQuestion
        {
            TenantId = Tenant, ProjectId = project.Id, AskedByDeveloperId = developerId,
            Question = Required(input.Question, 5, 2000, "Write a clear requirement question."), Version = Guid.NewGuid(),
        };
        await _questions.InsertAsync(question);
        await CurrentUnitOfWork.SaveChangesAsync();
        return Map(question);
    }

    public async Task<PlanningQuestionDto> AnswerQuestion(AnswerPlanningQuestionInput input)
    {
        var developerId = await CurrentDeveloperId();
        var project = await EnsureMember(input.ProjectId, developerId);
        EnsureActive(project);
        var question = await _questions.GetAll().SingleOrDefaultAsync(item => item.Id == input.QuestionId && item.ProjectId == project.Id && item.TenantId == Tenant)
            ?? throw new UserFriendlyException("Question not found in this project.");
        if (question.Version != input.ExpectedVersion || question.AnsweredByDeveloperId.HasValue)
            throw new UserFriendlyException("This question has already changed. Refresh to see the answer.");
        question.Answer = Required(input.Answer, 5, 2000, "Provide a useful clarification.");
        question.AnsweredByDeveloperId = developerId;
        question.AnsweredAtUtc = DateTime.UtcNow;
        question.Version = Guid.NewGuid();
        await CurrentUnitOfWork.SaveChangesAsync();
        return Map(question);
    }

    public async Task<PlanningRevisionDto> SubmitRevision(SubmitPlanningRevisionInput input)
    {
        var developerId = await CurrentDeveloperId();
        var project = await EnsureMember(input.ProjectId, developerId);
        if (input.RequestId == Guid.Empty) throw new UserFriendlyException("A submission request identifier is required.");
        var previousRequest = await _revisions.GetAll().FirstOrDefaultAsync(item => item.Id == input.RequestId && item.TenantId == Tenant && item.ProjectId == project.Id && item.AuthorDeveloperId == developerId);
        if (previousRequest != null) return Map(previousRequest);
        EnsureActive(project);

        if (input.SourceAiMessageId.HasValue)
        {
            if (!IsSoloScenario(project, developerId) || !await AiConversation(project.Id, developerId).AnyAsync(message =>
                message.Id == input.SourceAiMessageId && !message.Failed &&
                (message.ProposedRequirements != null || message.ProposedAcceptanceTests != null)))
                throw new UserFriendlyException("Select an available AI proposal from this project.");
        }

        ProjectPlanningRevision previous = null;
        if (input.PreviousRevisionId.HasValue)
        {
            previous = await _revisions.GetAll().FirstOrDefaultAsync(item => item.Id == input.PreviousRevisionId.Value && item.TenantId == Tenant && item.ProjectId == project.Id && item.AuthorDeveloperId == developerId)
                ?? throw new UserFriendlyException("Only the planning author can submit another version.");
            if (await _revisions.GetAll().AnyAsync(item => item.TenantId == Tenant && item.ProjectId == project.Id && item.PlanId == previous.PlanId && item.RevisionNumber > previous.RevisionNumber))
                throw new UserFriendlyException("A more recent version exists. Refresh before revising.");
        }

        var revision = new ProjectPlanningRevision
        {
            Id = input.RequestId, TenantId = Tenant, ProjectId = project.Id, AuthorDeveloperId = developerId,
            PlanId = previous?.PlanId ?? input.RequestId, PreviousRevisionId = previous?.Id, RevisionNumber = (previous?.RevisionNumber ?? 0) + 1,
            SourceAiMessageId = input.SourceAiMessageId,
            ProgressEntryId = Guid.NewGuid(), Title = Required(input.Title, 3, 140, "Enter a planning title."),
            Requirements = Required(input.Requirements, 10, 3000, "Document the requirements."),
            Assumptions = Optional(input.Assumptions, 3000), DomainModel = Optional(input.DomainModel, 3000),
            ArchitectureDecisions = Optional(input.ArchitectureDecisions, 3000),
            AcceptanceTests = Required(input.AcceptanceTests, 10, 3000, "Describe verifiable acceptance tests."),
            ArtifactUrl = ArtifactUrl(input.ArtifactUrl), SelfReview = Required(input.SelfReview, 10, 2000, "Reflect on the planning decisions."),
        };
        var evidence = new ProjectProgressEntry
        {
            Id = revision.ProgressEntryId, TenantId = Tenant, ProjectId = project.Id, DeveloperId = developerId,
            Title = $"{revision.Title} (v{revision.RevisionNumber})", Summary = revision.Requirements,
            EvidenceUrl = EvidenceUrl(project.Id, revision.Id), SelfReview = revision.SelfReview,
        };
        await _entries.InsertAsync(evidence);
        await _revisions.InsertAsync(revision);
        await CurrentUnitOfWork.SaveChangesAsync();
        return Map(revision);
    }

    private async Task<Guid> CurrentDeveloperId()
    {
        var userId = AbpSession.UserId ?? throw new UserFriendlyException("Sign in to continue.");
        return (await _developers.GetAll().FirstOrDefaultAsync(developer => developer.UserId == userId))?.Id
            ?? throw new UserFriendlyException("Complete your profile first.");
    }

    private async Task<Project> EnsureMember(Guid projectId, Guid developerId)
    {
        var project = await _projects.GetAll().FirstOrDefaultAsync(item => item.Id == projectId && item.TenantId == Tenant);
        if (project == null || !await _members.GetAll().AnyAsync(member => member.ProjectId == projectId && member.TenantId == Tenant && member.DeveloperId == developerId))
            throw new UserFriendlyException("Project membership is required.");
        return project;
    }

    private static bool IsActive(Project project) => project.Status == ProjectStatus.Open || project.Status == ProjectStatus.InProgress;
    private static void EnsureActive(Project project)
    {
        if (!IsActive(project)) throw new UserFriendlyException("Completed projects are read-only.");
    }

    private static string Required(string value, int minimum, int maximum, string message)
    {
        var text = value?.Trim() ?? string.Empty;
        if (text.Length < minimum || text.Length > maximum) throw new UserFriendlyException(message);
        return text;
    }

    private static string Optional(string value, int maximum)
    {
        var text = value?.Trim();
        if (text?.Length > maximum) throw new UserFriendlyException("Planning details are too long.");
        return string.IsNullOrWhiteSpace(text) ? null : text;
    }

    private static string ArtifactUrl(string value)
    {
        var link = Optional(value, 2048);
        if (link != null && (!Uri.TryCreate(link, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp)))
            throw new UserFriendlyException("Use an HTTP or HTTPS link to a planning artifact.");
        return link;
    }

    private string EvidenceUrl(Guid projectId, Guid revisionId)
    {
        var root = _configuration["App:ClientRootAddress"] ?? "https://mosaictalent.co.za";
        if (!Uri.TryCreate(root, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp))
            root = "https://mosaictalent.co.za";
        return $"{root.TrimEnd('/')}/app/build/{projectId}?tab=planning&revision={revisionId}";
    }

    private static PlanningQuestionDto Map(ProjectPlanningQuestion question) => new()
    {
        Id = question.Id, AskedByDeveloperId = question.AskedByDeveloperId, Question = question.Question,
        Answer = question.Answer, AnsweredByDeveloperId = question.AnsweredByDeveloperId,
        AnsweredAtUtc = question.AnsweredAtUtc, CreatedAt = question.CreationTime, Version = question.Version,
    };

    private static PlanningRevisionDto Map(ProjectPlanningRevision revision) => new()
    {
        Id = revision.Id, PlanId = revision.PlanId, RevisionNumber = revision.RevisionNumber, PreviousRevisionId = revision.PreviousRevisionId,
        AuthorDeveloperId = revision.AuthorDeveloperId, ProgressEntryId = revision.ProgressEntryId, CreatedAt = revision.CreationTime,
        SourceAiMessageId = revision.SourceAiMessageId,
        Title = revision.Title, Requirements = revision.Requirements, Assumptions = revision.Assumptions, DomainModel = revision.DomainModel,
        ArchitectureDecisions = revision.ArchitectureDecisions, AcceptanceTests = revision.AcceptanceTests, ArtifactUrl = revision.ArtifactUrl, SelfReview = revision.SelfReview,
    };
}
