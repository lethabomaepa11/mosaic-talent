using Abp.UI;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.ProjectProgressService;
using MosaicTalent.Services.ProjectProgressService.DTO;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.BuildJourneyService;

public class PerformanceReview_Tests : MosaicTalentTestBase
{
    [Fact]
    public async Task Completed_human_review_is_private_evidence_backed_and_disputable()
    {
        var tenant = AbpSession.TenantId.Value;
        var ownerUser = AbpSession.UserId.Value;
        const long teammateUser = 990154;
        const long outsiderUser = 990155;
        var owner = Guid.NewGuid();
        var teammate = Guid.NewGuid();
        var outsider = Guid.NewGuid();
        var projectId = Guid.NewGuid();
        var evidenceId = Guid.NewGuid();
        var ownerEvidenceId = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.AddRange(new Developer { Id = owner, UserId = ownerUser },
                new Developer { Id = teammate, UserId = teammateUser }, new Developer { Id = outsider, UserId = outsiderUser });
            db.Projects.Add(new Project { Id = projectId, TenantId = tenant, OwnerDeveloperId = owner,
                Title = "Inventory", Description = "Build a project", ProblemStatement = "Reconcile stock", Status = ProjectStatus.Complete, Type = ProjectType.Group });
            db.ProjectMembers.AddRange(
                new ProjectMember { TenantId = tenant, DeveloperId = owner, ProjectId = projectId, Role = MemberRole.Lead, ProfessionalRole = CareerRole.BusinessAnalyst },
                new ProjectMember { TenantId = tenant, DeveloperId = teammate, ProjectId = projectId, ProfessionalRole = CareerRole.QualityAssurance });
            db.ProjectProgressEntries.AddRange(
                new ProjectProgressEntry { Id = evidenceId, TenantId = tenant, DeveloperId = teammate, ProjectId = projectId, Title = "Test plan",
                    Summary = "Evidence of testing", EvidenceUrl = "https://example.com/qa", SelfReview = "Reviewed test plan" },
                new ProjectProgressEntry { Id = ownerEvidenceId, TenantId = tenant, DeveloperId = owner, ProjectId = projectId, Title = "Requirements",
                    Summary = "Evidence of planning", EvidenceUrl = "https://example.com/ba", SelfReview = "Reviewed requirements" });
            await db.SaveChangesAsync();
        });
        var service = Resolve<IPerformanceReviewAppService>();
        var rubric = PerformanceRubrics.For(CareerRole.QualityAssurance);
        var input = new SubmitPerformanceReviewInput
        {
            ProjectId = projectId, RevieweeDeveloperId = teammate, RubricVersion = rubric.Version, Feedback = "Explain test coverage and include risk evidence.",
            Scores = rubric.Dimensions.Select((dimension, index) => new PerformanceScoreDto
            { DimensionCode = dimension.Code, Score = index == 0 ? 0 : 4, EvidenceIds = new() { evidenceId } }).ToList(),
        };
        input.Scores[0].EvidenceIds = new() { ownerEvidenceId };
        await Should.ThrowAsync<UserFriendlyException>(() => service.SubmitReview(input));
        input.Scores[0].EvidenceIds = new() { evidenceId };
        var saved = await service.SubmitReview(input);
        saved.Scores[0].Score.ShouldBe(0);
        await Should.ThrowAsync<UserFriendlyException>(() => service.SubmitReview(input));
        AbpSession.UserId = outsiderUser;
        try
        {
            await Should.ThrowAsync<UserFriendlyException>(() => service.GetWorkspace(projectId));
            var outsiderReport = await service.GetMyReadinessReport();
            outsiderReport.Projects.ShouldBeEmpty();
            AbpSession.UserId = teammateUser;
            var workspace = await service.GetWorkspace(projectId);
            workspace.MyRating.FinalRating.ShouldBe(3.43m);
            workspace.MyRating.Dimensions.First().Score.ShouldBe(0);
            var report = await service.GetMyReadinessReport();
            report.Projects.Single().Evidence.Single().Id.ShouldBe(evidenceId);
            report.Projects.Single().ReceivedReviews.Single().Id.ShouldBe(saved.Id);
            var response = await service.RespondToReview(new RespondPerformanceReviewInput
            { ReviewId = saved.Id, ExpectedVersion = saved.Version, Response = "The first score has the wrong evidence.", RequestCorrection = true });
            response.IsDisputed.ShouldBeTrue();
            (await service.GetWorkspace(projectId)).MyRating.FinalRating.ShouldBeNull();
            (await service.GetMyReadinessReport()).Projects.Single().Rating.Dimensions.First().DisputedReviewCount.ShouldBe(1);
            await Should.ThrowAsync<UserFriendlyException>(() => service.RespondToReview(new RespondPerformanceReviewInput
            { ReviewId = saved.Id, ExpectedVersion = saved.Version, Response = "Stale response", RequestCorrection = false }));
        }
        finally { AbpSession.UserId = ownerUser; }
    }

    [Fact]
    public void Partial_rubric_is_unassessed_until_every_dimension_has_evidence()
    {
        var rubric = PerformanceRubrics.For(CareerRole.BusinessAnalyst);
        var result = PerformanceRubrics.Aggregate(rubric, new[] { new RolePerformanceReviewDto
        {
            ProfessionalRole = CareerRole.BusinessAnalyst, RubricVersion = rubric.Version,
            Scores = new() { new PerformanceScoreDto { DimensionCode = rubric.Dimensions[0].Code, Score = 0 } },
        } });
        result.FinalRating.ShouldBeNull();
        result.Dimensions.First().Score.ShouldBe(0);
        result.Dimensions.Skip(1).ShouldAllBe(dimension => dimension.Score == null);
    }
}
