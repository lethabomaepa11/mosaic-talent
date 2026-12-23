using Castle.MicroKernel.Registration;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.BuildJourneyService;
using NSubstitute;
using Shouldly;
using System;
using System.Net.Http;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.BuildJourneyService;

public class FirstContributionGuide_Tests : MosaicTalentTestBase
{
    [Fact]
    public async Task Home_reports_the_earliest_own_contribution_only()
    {
        LocalIocManager.IocContainer.Register(
            Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
            Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()));
        var developer = Guid.NewGuid();
        var teammate = Guid.NewGuid();
        var project = Guid.NewGuid();
        var tenant = AbpSession.TenantId.Value;
        await UsingDbContextAsync(async db =>
        {
            db.Developers.AddRange(new Developer { Id = developer, UserId = AbpSession.UserId.Value },
                new Developer { Id = teammate, UserId = 999204 });
            db.Projects.Add(new Project { Id = project, TenantId = tenant, OwnerDeveloperId = developer, Title = "Inventory",
                Description = "Stock changes", ProblemStatement = "Stock mismatch", Status = ProjectStatus.Open, Type = ProjectType.Group });
            db.ProjectMembers.Add(new ProjectMember { TenantId = tenant, ProjectId = project, DeveloperId = developer, Role = MemberRole.Lead });
            db.ProjectProgressEntries.Add(CreateEntry(tenant, project, teammate, DateTime.UtcNow.AddDays(-10)));
            await db.SaveChangesAsync();
        });
        var service = Resolve<IBuildJourneyAppService>();
        (await service.GetHome()).FirstContributionAtUtc.ShouldBeNull();
        var first = DateTime.UtcNow.AddDays(-2);
        await UsingDbContextAsync(async db =>
        {
            db.ProjectProgressEntries.AddRange(CreateEntry(tenant, project, developer, first),
                CreateEntry(tenant, project, developer, first.AddDays(1)));
            await db.SaveChangesAsync();
        });
        (await service.GetHome()).FirstContributionAtUtc.ShouldBe(first);
    }

    private static ProjectProgressEntry CreateEntry(int tenant, Guid project, Guid author, DateTime createdAt) => new()
    {
        TenantId = tenant, ProjectId = project, DeveloperId = author, CreationTime = createdAt,
        Title = "Contribution", Summary = "Completed the inventory evidence.", EvidenceUrl = "https://example.test/evidence",
        SelfReview = "Consider concurrent adjustments.",
    };
}
