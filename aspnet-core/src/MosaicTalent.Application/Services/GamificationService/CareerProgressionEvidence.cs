using Abp.Dependency;
using Abp.Domain.Repositories;
using Microsoft.EntityFrameworkCore;
using MosaicTalent.Domains.Gamification;
using MosaicTalent.Domains.Reviews;
using MosaicTalent.Services.GamificationService.DTO;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace MosaicTalent.Services.GamificationService;

public class CareerProgressionEvidence : ITransientDependency
{
    private readonly IRepository<DeveloperEngagementEvent, Guid> _events;
    private readonly IRepository<PeerReview, Guid> _reviews;

    public CareerProgressionEvidence(IRepository<DeveloperEngagementEvent, Guid> events, IRepository<PeerReview, Guid> reviews)
    {
        _events = events;
        _reviews = reviews;
    }

    public async Task<CareerProgressionDto> CalculateAsync(int tenantId, Guid developerId, int points)
    {
        var events = await _events.GetAll().Where(item => item.TenantId == tenantId && item.DeveloperId == developerId &&
            (item.EventType == "project_completed_lead" || item.EventType == "project_completed_member" ||
             item.EventType == "peer_review_completed" || item.EventType == "peer_review_received"))
            .Select(item => new { item.EventType, item.EventKey }).ToListAsync();

        var completedProjects = events.Where(item => item.EventType.StartsWith("project_completed"))
            .Select(item => ExtractId(item.EventKey)).OfType<Guid>().Distinct().Count();
        var ledProjects = events.Where(item => item.EventType == "project_completed_lead")
            .Select(item => ExtractId(item.EventKey)).OfType<Guid>().Distinct().Count();
        var completedReviewIds = events.Where(item => item.EventType == "peer_review_completed")
            .Select(item => ExtractId(item.EventKey)).OfType<Guid>().Distinct().ToList();
        var receivedReviewIds = events.Where(item => item.EventType == "peer_review_received")
            .Select(item => ExtractId(item.EventKey)).OfType<Guid>().Distinct().ToList();

        var reviews = await _reviews.GetAll().Where(review => review.TenantId == tenantId && !review.IsEarlyRequest &&
            review.ReviewerDeveloperId != review.RevieweeDeveloperId &&
            (completedReviewIds.Contains(review.Id) || receivedReviewIds.Contains(review.Id))).ToListAsync();
        var given = reviews.Where(review => review.ReviewerDeveloperId == developerId && completedReviewIds.Contains(review.Id))
            .Select(review => new { review.ProjectId, review.RevieweeDeveloperId }).Distinct().Count();
        var positive = reviews.Where(review => review.RevieweeDeveloperId == developerId && receivedReviewIds.Contains(review.Id) && review.Rating >= 8)
            .Select(review => review.ProjectId).Distinct().Count();
        return CareerProgression.Evaluate(points, completedProjects, given, positive, ledProjects);
    }

    private static Guid? ExtractId(string eventKey)
    {
        var parts = (eventKey ?? string.Empty).Split(':');
        return parts.Length >= 2 && Guid.TryParse(parts[1], out var id) ? id : null;
    }
}
