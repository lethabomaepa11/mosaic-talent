using MosaicTalent.Domains.Gamification;
using MosaicTalent.Domains.Reviews;
using MosaicTalent.Services.GamificationService;
using MosaicTalent.Services.GamificationService.DTO;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Gamification;

public class CareerProgression_Tests : MosaicTalentTestBase
{
    [Fact]
    public void Points_alone_do_not_unlock_advanced_stages()
    {
        var progression = CareerProgression.Evaluate(2000, 0, 0, 0, 0);
        progression.CurrentStage.ShouldBe("trainee");
        progression.NextStage.ShouldBe("junior");
        progression.MentorEligible.ShouldBeFalse();
        CareerProgression.Evaluate(1000, 5, 8, 3, 2).CurrentStage.ShouldBe("lead");
        CareerProgression.Evaluate(1000, 5, 8, 4, 2).MentorEligible.ShouldBeTrue();
    }

    [Fact]
    public async Task Evidence_deduplicates_projects_and_excludes_early_and_low_rating_reviews()
    {
        const int tenantId = 1;
        var developerId = Guid.NewGuid();
        var projects = Enumerable.Range(0, 5).Select(_ => Guid.NewGuid()).ToArray();
        var teammate = Guid.NewGuid();
        await UsingDbContextAsync(tenantId, async db =>
        {
            for (var i = 0; i < projects.Length; i++)
            {
                var project = projects[i];
                var type = i < 2 ? "project_completed_lead" : "project_completed_member";
                db.DeveloperEngagementEvents.Add(Event(tenantId, developerId, type, $"project-completed:{project}"));
            }
            db.DeveloperEngagementEvents.Add(Event(tenantId, developerId, "project_completed_member", $"duplicate-completion:{projects[0]}"));
            for (var i = 0; i < 4; i++)
            {
                var review = new PeerReview { Id = Guid.NewGuid(), TenantId = tenantId, ProjectId = projects[i], ReviewerDeveloperId = teammate,
                    RevieweeDeveloperId = developerId, Rating = i == 3 ? 6 : 9 };
                db.PeerReviews.Add(review);
                db.DeveloperEngagementEvents.Add(Event(tenantId, developerId, "peer_review_received", $"peer-review-received:{review.Id}"));
            }
            for (var i = 0; i < 10; i++)
            {
                var review = new PeerReview { Id = Guid.NewGuid(), TenantId = tenantId, ProjectId = projects[i % 5], ReviewerDeveloperId = developerId,
                    RevieweeDeveloperId = teammate, Rating = 9, IsEarlyRequest = i >= 5 };
                db.PeerReviews.Add(review);
                db.DeveloperEngagementEvents.Add(Event(tenantId, developerId, "peer_review_completed", $"peer-review-completed:{review.Id}"));
            }
            await db.SaveChangesAsync();
        });
        CareerProgressionDto result = null;
        await WithUnitOfWorkAsync(async () => result = await Resolve<CareerProgressionEvidence>().CalculateAsync(tenantId, developerId, 1500));
        var mentorRequirements = result.Milestones.Single(milestone => milestone.Code == "mentor").Requirements;
        mentorRequirements[1].Current.ShouldBe(5);
        mentorRequirements[2].Current.ShouldBe(5);
        mentorRequirements[3].Current.ShouldBe(3);
        mentorRequirements[4].Current.ShouldBe(2);
        result.MentorEligible.ShouldBeFalse();
    }

    private static DeveloperEngagementEvent Event(int tenantId, Guid developerId, string type, string key) => new()
    {
        Id = Guid.NewGuid(), TenantId = tenantId, DeveloperId = developerId, EventType = type,
        EventKey = key, OccurredAt = DateTime.UtcNow, PointsAwarded = 30,
    };
}
