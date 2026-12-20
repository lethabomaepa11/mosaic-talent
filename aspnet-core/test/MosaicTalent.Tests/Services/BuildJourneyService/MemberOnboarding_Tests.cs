using Abp.UI;
using Castle.MicroKernel.Registration;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.BuildJourneyService;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using NSubstitute;
using Shouldly;
using System;
using System.Net.Http;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.BuildJourneyService;

public class MemberOnboarding_Tests : MosaicTalentTestBase
{
    [Fact]
    public async Task New_member_can_save_checklist_and_complete_with_role_appropriate_first_task()
    {
        LocalIocManager.IocContainer.Register(
            Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
            Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()));
        var developer = Guid.NewGuid();
        var project = Guid.NewGuid();
        var firstTask = Guid.NewGuid();
        var otherTask = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.Add(new Developer { Id = developer, UserId = AbpSession.UserId.Value });
            db.Projects.Add(new Project { Id = project, TenantId = 1, OwnerDeveloperId = Guid.NewGuid(), Title = "Existing inventory team", Description = "Ongoing work", ProblemStatement = "Stock differs", FirstOutcome = "Plan a stock model", Status = ProjectStatus.Open, IsPublic = false, Type = ProjectType.Group });
            db.ProjectMembers.Add(new ProjectMember { Id = Guid.NewGuid(), TenantId = 1, ProjectId = project, DeveloperId = developer, Role = MemberRole.Member, ProfessionalRole = CareerRole.QualityAssurance, OnboardingRequired = true });
            db.ProjectTasks.AddRange(new ProjectTask { Id = firstTask, TenantId = 1, ProjectId = project, Title = "Test stock rules", ProfessionalRole = CareerRole.QualityAssurance, AssignedDeveloperId = developer, Status = ProjectTaskStatus.InProgress, IsStarterTask = true },
                new ProjectTask { Id = otherTask, TenantId = 1, ProjectId = project, Title = "Clarify requirements", ProfessionalRole = CareerRole.BusinessAnalyst, Status = ProjectTaskStatus.Todo });
            await db.SaveChangesAsync();
        });
        var service = Resolve<IBuildJourneyAppService>();
        var input = new SaveMemberOnboardingInput { ProjectId = project, ReviewedProjectBrief = true, FirstTaskId = otherTask };
        await Should.ThrowAsync<UserFriendlyException>(() => service.SaveMemberOnboarding(input));
        input.FirstTaskId = firstTask;
        var partial = await service.SaveMemberOnboarding(input);
        partial.MemberOnboarding.ReviewedProjectBrief.ShouldBeTrue();
        partial.MemberOnboarding.CompletedAtUtc.ShouldBeNull();
        input.Complete = true;
        await Should.ThrowAsync<UserFriendlyException>(() => service.SaveMemberOnboarding(input));
        input.ReviewedTeam = true; input.ReviewedResources = true; input.AcceptedProfessionalRole = true;
        var completed = await service.SaveMemberOnboarding(input);
        completed.MemberOnboarding.CompletedAtUtc.ShouldNotBeNull();
        completed.MemberOnboarding.FirstTaskId.ShouldBe(firstTask);
        var reloaded = await service.GetBuild(new GetDeveloperProjectInput { ProjectId = project });
        reloaded.FirstOutcome.ShouldBe("Plan a stock model");
        reloaded.MemberOnboarding.CompletedAtUtc.ShouldBe(completed.MemberOnboarding.CompletedAtUtc);
        reloaded.Project.Tasks.Count.ShouldBe(2);
    }
}
