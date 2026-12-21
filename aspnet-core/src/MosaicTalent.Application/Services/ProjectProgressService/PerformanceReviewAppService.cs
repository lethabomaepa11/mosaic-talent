using Abp.Authorization;
using Abp.Domain.Repositories;
using Abp.UI;
using Microsoft.EntityFrameworkCore;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Domains.Reviews;
using MosaicTalent.Services.ProjectProgressService.DTO;
using MosaicTalent.Services.GamificationService;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;

namespace MosaicTalent.Services.ProjectProgressService;

[AbpAuthorize]
public partial class PerformanceReviewAppService : MosaicTalentAppServiceBase, IPerformanceReviewAppService
{
    private readonly IRepository<Developer, Guid> _developers;
    private readonly IRepository<Project, Guid> _projects;
    private readonly IRepository<ProjectMember, Guid> _members;
    private readonly IRepository<ProjectProgressEntry, Guid> _entries;
    private readonly IRepository<RolePerformanceReview, Guid> _reviews;
    private readonly IDeveloperGamificationService _gamification;
    private readonly int Tenant => AbpSession.TenantId ?? throw new UserFriendlyException("Tenant context is required.");

    public PerformanceReviewAppService(IRepository<Developer, Guid> developers, IRepository<Project, Guid> projects,
        IRepository<ProjectMember, Guid> members, IRepository<ProjectProgressEntry, Guid> entries,
        IRepository<RolePerformanceReview, Guid> reviews, IDeveloperGamificationService gamification)
    {
        _developers = developers; _projects = projects; _members = members; _entries = entries; _reviews = reviews;
        _gamification = gamification;
    }

    public async Task<PerformanceReviewWorkspaceDto> GetWorkspace(Guid projectId)
    {
        var developerId = await CurrentDeveloperId();
        var project = await EnsureMember(projectId, developerId);
        var member = await _members.GetAll().SingleAsync(item => item.TenantId == Tenant && item.ProjectId == projectId && item.DeveloperId == developerId);
        var reviews = (await _reviews.GetAll().Where(review => review.TenantId == Tenant && review.ProjectId == projectId &&
            (review.ReviewerDeveloperId == developerId || review.RevieweeDeveloperId == developerId)).ToListAsync()).Select(Map).ToList();
        return new PerformanceReviewWorkspaceDto
        {
            CanReview = project.Status == ProjectStatus.Complete,
            Rubrics = PerformanceRubrics.Roles.Select(PerformanceRubrics.For).ToList(),
            Reviews = reviews,
            MyRating = member.ProfessionalRole.HasValue && PerformanceRubrics.Roles.Contains(member.ProfessionalRole.Value)
                ? PerformanceRubrics.Aggregate(PerformanceRubrics.For(member.ProfessionalRole.Value), reviews.Where(review => review.RevieweeDeveloperId == developerId)) : null,
        };
    }

    public async Task<RolePerformanceReviewDto> SubmitReview(SubmitPerformanceReviewInput input)
    {
        if (input == null || input.ProjectId == Guid.Empty || input.RevieweeDeveloperId == Guid.Empty)
            throw new UserFriendlyException("Choose a member to review.");
        var reviewerId = await CurrentDeveloperId();
        var project = await EnsureMember(input.ProjectId, reviewerId);
        if (reviewerId == input.RevieweeDeveloperId || project.Status != ProjectStatus.Complete)
            throw new UserFriendlyException("Review a teammate after the project is completed.");
        var reviewee = await _members.GetAll().FirstOrDefaultAsync(member => member.TenantId == Tenant &&
            member.ProjectId == project.Id && member.DeveloperId == input.RevieweeDeveloperId);
        if (reviewee?.ProfessionalRole == null || !PerformanceRubrics.Roles.Contains(reviewee.ProfessionalRole.Value))
            throw new UserFriendlyException("The selected teammate needs a professional role.");
        var existing = await _reviews.GetAll().SingleOrDefaultAsync(review => review.TenantId == Tenant &&
            review.ProjectId == project.Id && review.ReviewerDeveloperId == reviewerId && review.RevieweeDeveloperId == input.RevieweeDeveloperId);
        if (existing != null && existing.Version != input.ExpectedVersion)
            throw new UserFriendlyException("This review has changed. Refresh and try again.");
        var role = existing?.ProfessionalRole ?? reviewee.ProfessionalRole.Value;
        var rubric = PerformanceRubrics.For(role);
        if (input.RubricVersion != rubric.Version)
            throw new UserFriendlyException("The rubric has changed. Refresh and try again.");
        var feedback = (input.Feedback ?? "").Trim();
        if (feedback.Length < 10 || feedback.Length > 3000)
            throw new UserFriendlyException("Provide actionable feedback between 10 and 3000 characters.");
        await ValidateScores(input.Scores, rubric, project.Id, input.RevieweeDeveloperId);
        var review = existing ?? new RolePerformanceReview
        {
            TenantId = Tenant, ProjectId = project.Id, ReviewerDeveloperId = reviewerId,
            RevieweeDeveloperId = input.RevieweeDeveloperId, ProfessionalRole = role, RubricVersion = rubric.Version,
        };
        review.ScoresJson = JsonSerializer.Serialize(input.Scores);
        review.Feedback = feedback;
        review.ReviewedAtUtc = DateTime.UtcNow;
        review.Version = Guid.NewGuid();
        if (existing == null) await _reviews.InsertAsync(review);
        else await _reviews.UpdateAsync(review);
        await CurrentUnitOfWork.SaveChangesAsync();
        return Map(review);
    }

    public async Task<RolePerformanceReviewDto> RespondToReview(RespondPerformanceReviewInput input)
    {
        if (input == null) throw new UserFriendlyException("Choose a review.");
        var developerId = await CurrentDeveloperId();
        var review = await _reviews.GetAll().FirstOrDefaultAsync(item => item.TenantId == Tenant && item.Id == input.ReviewId &&
            item.RevieweeDeveloperId == developerId) ?? throw new UserFriendlyException("Review not found.");
        await EnsureMember(review.ProjectId, developerId);
        if (review.Version != input.ExpectedVersion) throw new UserFriendlyException("This review has changed. Refresh and try again.");
        var response = (input.Response ?? "").Trim();
        if (response.Length < 5 || response.Length > 3000)
            throw new UserFriendlyException("Write a response between 5 and 3000 characters.");
        review.RevieweeResponse = response;
        review.IsDisputed = input.RequestCorrection;
        review.RespondedAtUtc = DateTime.UtcNow;
        review.Version = Guid.NewGuid();
        await _reviews.UpdateAsync(review);
        await CurrentUnitOfWork.SaveChangesAsync();
        return Map(review);
    }

    private async Task ValidateScores(List<PerformanceScoreDto> scores, PerformanceRubricDto rubric, Guid projectId, Guid revieweeId)
    {
        if (scores == null || scores.Count == 0 || scores.Count > rubric.Dimensions.Count ||
            scores.Any(score => score == null || !score.Score.HasValue || score.Score < 0 || score.Score > 5 ||
                !rubric.Dimensions.Any(dimension => dimension.Code == score.DimensionCode) ||
                score.EvidenceIds == null || score.EvidenceIds.Count == 0 || score.EvidenceIds.Count > 10) ||
            scores.Select(score => score.DimensionCode).Distinct().Count() != scores.Count)
            throw new UserFriendlyException("Score unique rubric dimensions from 0 to 5 and cite evidence for each assessed dimension.");
        var evidenceIds = scores.SelectMany(score => score.EvidenceIds).Distinct().ToList();
        var found = await _entries.GetAll().CountAsync(entry => entry.TenantId == Tenant &&
            entry.ProjectId == projectId && entry.DeveloperId == revieweeId && evidenceIds.Contains(entry.Id));
        if (found != evidenceIds.Count)
            throw new UserFriendlyException("Evidence must belong to the reviewed teammate in this project.");
        foreach (var score in scores) score.EvidenceIds = score.EvidenceIds.Distinct().ToList();
    }

    private async Task<Guid> CurrentDeveloperId()
    {
        var user = AbpSession.UserId ?? throw new UserFriendlyException("Sign in to continue.");
        return (await _developers.GetAll().FirstOrDefaultAsync(developer => developer.UserId == user))?.Id
            ?? throw new UserFriendlyException("Complete your profile first.");
    }

    private async Task<Project> EnsureMember(Guid projectId, Guid developerId)
    {
        var project = await _projects.GetAll().FirstOrDefaultAsync(item => item.Id == projectId && item.TenantId == Tenant);
        if (project == null || !await _members.GetAll().AnyAsync(member => member.TenantId == Tenant &&
            member.ProjectId == projectId && member.DeveloperId == developerId))
            throw new UserFriendlyException("Project membership is required.");
        return project;
    }

    private static RolePerformanceReviewDto Map(RolePerformanceReview review) => new()
    {
        Id = review.Id, ProjectId = review.ProjectId, ReviewerDeveloperId = review.ReviewerDeveloperId,
        RevieweeDeveloperId = review.RevieweeDeveloperId, ProfessionalRole = review.ProfessionalRole,
        RubricVersion = review.RubricVersion, Version = review.Version, Feedback = review.Feedback,
        RevieweeResponse = review.RevieweeResponse, IsDisputed = review.IsDisputed,
        ReviewedAtUtc = review.ReviewedAtUtc, RespondedAtUtc = review.RespondedAtUtc,
        Scores = JsonSerializer.Deserialize<List<PerformanceScoreDto>>(review.ScoresJson) ?? new(),
    };
}
