using Microsoft.EntityFrameworkCore;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.ProjectProgressService.DTO;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace MosaicTalent.Services.ProjectProgressService;

public partial class PerformanceReviewAppService
{
    public async Task<IndustryReadinessReportDto> GetMyReadinessReport()
    {
        var developerId = await CurrentDeveloperId();
        var members = await _members.GetAll().Where(member => member.TenantId == Tenant && member.DeveloperId == developerId).ToListAsync();
        var projectIds = members.Select(member => member.ProjectId).ToList();
        var projects = await _projects.GetAll().Where(project => project.TenantId == Tenant &&
            projectIds.Contains(project.Id) && project.Status == ProjectStatus.Complete)
            .OrderByDescending(project => project.LastModificationTime ?? project.CreationTime).ToListAsync();
        var completedIds = projects.Select(project => project.Id).ToList();
        var evidence = await _entries.GetAll().Where(entry => entry.TenantId == Tenant && entry.DeveloperId == developerId &&
            completedIds.Contains(entry.ProjectId)).ToListAsync();
        var reviews = (await _reviews.GetAll().Where(review => review.TenantId == Tenant && review.RevieweeDeveloperId == developerId &&
            completedIds.Contains(review.ProjectId)).ToListAsync()).Select(Map).ToList();
        var gamification = await _gamification.GetSummaryAsync(Tenant, developerId);

        return new IndustryReadinessReportDto
        {
            GeneratedAtUtc = DateTime.UtcNow,
            RewardPoints = gamification.TotalPoints,
            Level = gamification.Level,
            CareerStage = gamification.CareerProgression?.CurrentStage ?? "trainee",
            Projects = projects.Select(project =>
            {
                var role = members.Single(member => member.ProjectId == project.Id).ProfessionalRole;
                var rubric = role.HasValue && PerformanceRubrics.Roles.Contains(role.Value) ? PerformanceRubrics.For(role.Value) : null;
                var received = reviews.Where(review => review.ProjectId == project.Id).ToList();
                return new ReadinessProjectDto
                {
                    ProjectId = project.Id, Title = project.Title, ProfessionalRole = role,
                    RubricVersion = rubric?.Version, Rating = rubric == null ? null : PerformanceRubrics.Aggregate(rubric, received),
                    Evidence = evidence.Where(entry => entry.ProjectId == project.Id).Select(entry => new ReadinessEvidenceDto
                    {
                        Id = entry.Id, Title = entry.Title, Summary = entry.Summary, EvidenceUrl = entry.EvidenceUrl,
                    }).ToList(),
                    ReceivedReviews = received,
                };
            }).ToList(),
        };
    }
}
