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
    private static IndustryScenarioDto TestScenario() => new()
    {
        Key = "ai-test-scenario",
        Title = "Enterprise service rollout",
        Brief = "Teams need to coordinate a complex service rollout across different operating regions.",
        StakeholderFacts = new()
        {
            "Operations requires uninterrupted service.",
            "Finance needs auditable changes.",
            "Support needs a clear escalation path."
        },
        ExpectedOutcomes = new()
        {
            "Document rollout risks and ownership.",
            "Define measurable readiness criteria.",
            "Test and document the recovery process."
        },
        RoleSlots = new() { "Business Analyst", "Software Developer", "QA Tester" },
        StarterTasks = new()
        {
            new() { Title = "Map rollout needs", Description = "Document constraints and owners.", AcceptanceCriteria = "Risks and owners are reviewed.", ProfessionalRole = CareerRole.BusinessAnalyst },
            new() { Title = "Implement rollout controls", Description = "Build the approved release safeguards.", AcceptanceCriteria = "The release can be paused and resumed.", ProfessionalRole = CareerRole.SoftwareDeveloper },
            new() { Title = "Verify recovery behavior", Description = "Test rollback and recovery paths.", AcceptanceCriteria = "Recovery checks pass and are documented.", ProfessionalRole = CareerRole.QualityAssurance }
        }
    };

    private void RegisterIntegrationDependencies()
    {
        var generator = Substitute.For<IIndustryScenarioGenerator>();
        generator.GenerateAsync().Returns(TestScenario());
        LocalIocManager.IocContainer.Register(
            Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
            Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()),
            Component.For<IIndustryScenarioGenerator>().Instance(generator).IsDefault());
    }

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
        catalog.Single().Key.ShouldStartWith("ai-");
        var started = await service.StartIndustryScenario(new StartIndustryScenarioInput
        {
            ScenarioKey = catalog.Single().Key, Scenario = catalog.Single(),
            Solo = solo, PlanningOnly = planningOnly, IsPublic = true, ProfessionalRole = CareerRole.BusinessAnalyst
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
    public async Task Scenario_definition_is_saved_with_project_and_survives_reload()
    {
        RegisterIntegrationDependencies();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.Add(new Developer { Id = Guid.NewGuid(), UserId = AbpSession.UserId.Value });
            await db.SaveChangesAsync();
        });

        var service = Resolve<IBuildJourneyAppService>();
        var scenario = (await service.GetIndustryScenarios()).Single();
        var started = await service.StartIndustryScenario(new StartIndustryScenarioInput
        {
            ScenarioKey = scenario.Key,
            Scenario = scenario,
            Solo = true,
            PlanningOnly = true,
            ProfessionalRole = CareerRole.BusinessAnalyst
        });

        var reloaded = await service.GetBuild(new GetDeveloperProjectInput { ProjectId = started.Project.Id });
        reloaded.IndustryScenario.Scenario.Title.ShouldBe(scenario.Title);
        reloaded.IndustryScenario.Scenario.StakeholderFacts.ShouldBe(scenario.StakeholderFacts);
        reloaded.IndustryScenario.Scenario.ExpectedOutcomes.ShouldBe(scenario.ExpectedOutcomes);
        reloaded.IndustryScenario.Scenario.StarterTasks.Select(task => task.Title)
            .ShouldBe(scenario.StarterTasks.Select(task => task.Title));
        reloaded.TaskDetails.Count.ShouldBe(3);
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
