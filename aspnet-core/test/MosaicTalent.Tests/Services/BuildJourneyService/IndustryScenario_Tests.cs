using Abp.UI;
using Castle.MicroKernel.Registration;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.BuildJourneyService;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using Shouldly;
using NSubstitute;
using System;
using System.Linq;
using System.Net.Http;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.BuildJourneyService;

public class IndustryScenario_Tests : MosaicTalentTestBase
{
    private void RegisterIntegrationDependencies() => LocalIocManager.IocContainer.Register(
        Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
        Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()));

    [Theory]
    [InlineData(true, true, ScenarioPhase.Review)]
    [InlineData(false, false, ScenarioPhase.Delivery)]
    public async Task Scenario_persists_identity_path_and_next_phase(bool solo, bool planningOnly, ScenarioPhase afterPlanning)
    {
        RegisterIntegrationDependencies();
        var developerId = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.Add(new Developer { Id = developerId, UserId = AbpSession.UserId.Value });
            await db.SaveChangesAsync();
        });
        var service = Resolve<IBuildJourneyAppService>();
        var catalog = await service.GetIndustryScenarios();
        catalog.Single().RoleSlots.Count.ShouldBe(3);
        var started = await service.StartIndustryScenario(new StartIndustryScenarioInput
        {
            ScenarioKey = catalog.Single().Key, Solo = solo, PlanningOnly = planningOnly, IsPublic = true, ProfessionalRole = CareerRole.BusinessAnalyst
        });
        started.Project.IsPublic.ShouldBe(!solo);
        started.IndustryScenario.Phase.ShouldBe(ScenarioPhase.Brief);
        started.IndustryScenario.PlanningOnly.ShouldBe(planningOnly);
        started.TaskDetails.Count.ShouldBe(3);
        started.TaskDetails.Select(task => task.ProfessionalRole).Distinct().Count().ShouldBe(3);
        started.TaskDetails.All(task => !string.IsNullOrWhiteSpace(task.AcceptanceCriteria)).ShouldBeTrue();
        var id = started.Project.Id;
        var planning = await service.AdvanceIndustryScenario(new AdvanceIndustryScenarioInput { ProjectId = id, ExpectedPhase = ScenarioPhase.Brief });
        planning.IndustryScenario.Phase.ShouldBe(ScenarioPhase.Planning);
        await Should.ThrowAsync<UserFriendlyException>(() => service.AdvanceIndustryScenario(new AdvanceIndustryScenarioInput { ProjectId = id, ExpectedPhase = ScenarioPhase.Brief }));
        await service.AdvanceIndustryScenario(new AdvanceIndustryScenarioInput { ProjectId = id, ExpectedPhase = ScenarioPhase.Planning });
        var reloaded = await service.GetBuild(new GetDeveloperProjectInput { ProjectId = id });
        reloaded.IndustryScenario.Phase.ShouldBe(afterPlanning);
        reloaded.IndustryScenario.Scenario.Key.ShouldBe(catalog.Single().Key);
        if (!planningOnly)
            await service.AdvanceIndustryScenario(new AdvanceIndustryScenarioInput { ProjectId = id, ExpectedPhase = ScenarioPhase.Delivery });
        await Should.ThrowAsync<UserFriendlyException>(() => service.AdvanceIndustryScenario(new AdvanceIndustryScenarioInput { ProjectId = id, ExpectedPhase = ScenarioPhase.Review }));
        await UsingDbContextAsync(async db =>
        {
            foreach (var task in db.ProjectTasks.Where(task => task.ProjectId == id))
                task.Status = ProjectTaskStatus.Done;
            await db.SaveChangesAsync();
        });
        var completed = await service.AdvanceIndustryScenario(new AdvanceIndustryScenarioInput { ProjectId = id, ExpectedPhase = ScenarioPhase.Review });
        completed.IndustryScenario.Phase.ShouldBe(ScenarioPhase.Completed);
        completed.Project.Status.ShouldBe("completed");
    }

    [Fact]
    public async Task Private_scenario_cannot_be_joined_by_an_uninvited_developer_or_advanced_by_a_regular_member()
    {
        RegisterIntegrationDependencies();
        var developer = Guid.NewGuid();
        var project = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.Add(new Developer { Id = developer, UserId = AbpSession.UserId.Value });
            db.Projects.Add(new Project { Id = project, TenantId = 1, OwnerDeveloperId = Guid.NewGuid(), Title = "Inventory", Description = "Plan stock", ProblemStatement = "Stock differs", ScenarioKey = "retail-inventory-v1", ScenarioPhase = ScenarioPhase.Brief, IsPublic = false, Status = ProjectStatus.Open });
            await db.SaveChangesAsync();
        });
        var projects = Resolve<IDeveloperProjectAppService>();
        var denial = await Should.ThrowAsync<UserFriendlyException>(() => projects.JoinProject(new JoinDeveloperProjectInput { ProjectId = project, ProfessionalRole = CareerRole.SoftwareDeveloper }));
        denial.Message.ShouldContain("invitation");
        await UsingDbContextAsync(async db =>
        {
            db.ProjectMembers.Add(new ProjectMember { Id = Guid.NewGuid(), TenantId = 1, ProjectId = project, DeveloperId = developer, Role = MemberRole.Member });
            await db.SaveChangesAsync();
        });
        var service = Resolve<IBuildJourneyAppService>();
        var forbidden = await Should.ThrowAsync<UserFriendlyException>(() => service.AdvanceIndustryScenario(new AdvanceIndustryScenarioInput { ProjectId = project, ExpectedPhase = ScenarioPhase.Brief }));
        forbidden.Message.ShouldContain("Only project leads");
    }
}
