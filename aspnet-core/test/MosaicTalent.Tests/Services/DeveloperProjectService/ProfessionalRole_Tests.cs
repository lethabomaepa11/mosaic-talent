using Abp.UI;
using Castle.MicroKernel.Registration;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Services.DeveloperOnboardingService;
using MosaicTalent.Services.DeveloperOnboardingService.DTO;
using MosaicTalent.Services.DeveloperProjectService;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using NSubstitute;
using Shouldly;
using System;
using System.Linq;
using System.Net.Http;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.DeveloperProjectService;

public class ProfessionalRole_Tests : MosaicTalentTestBase
{
    private void RegisterDependencies() => LocalIocManager.IocContainer.Register(
        Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
        Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()));

    [Fact]
    public async Task Career_aspiration_defaults_to_open_and_persists_without_changing_existing_preferences_on_legacy_save()
    {
        RegisterDependencies();
        var profiles = Resolve<IDeveloperOnboardingAppService>();
        (await profiles.GetMyProfile()).CareerAspiration.ShouldBe(CareerRole.OpenToAnything);
        var input = new UpsertDeveloperOnboardingInput { CareerAspiration = CareerRole.QualityAssurance, Skills = new() { "Testing" } };
        (await profiles.UpsertMyProfile(input)).CareerAspiration.ShouldBe(CareerRole.QualityAssurance);
        input.CareerAspiration = null;
        (await profiles.UpsertMyProfile(input)).CareerAspiration.ShouldBe(CareerRole.QualityAssurance);
    }

    [Fact]
    public async Task Project_capacity_enforces_professional_roles_and_preserves_lead_authority()
    {
        RegisterDependencies();
        var owner = Guid.NewGuid();
        var applicant = Guid.NewGuid();
        var ownerUserId = AbpSession.UserId.Value;
        const long applicantUserId = 987654;
        await UsingDbContextAsync(async db =>
        {
            db.Developers.Add(new Developer { Id = owner, UserId = ownerUserId });
            db.Developers.Add(new Developer { Id = applicant, UserId = applicantUserId });
            await db.SaveChangesAsync();
        });
        var projects = Resolve<IDeveloperProjectAppService>();
        var created = await projects.CreateProject(new CreateDeveloperProjectInput
        {
            Title = "Inventory", Description = "Plan and test inventory", ProblemStatement = "Stock discrepancies",
            IsPublic = true, ProfessionalRole = CareerRole.BusinessAnalyst,
            RolePlan = new ProjectRolePlanDto { BusinessAnalyst = 1, SoftwareDeveloper = 1, QualityAssurance = 1 }
        });
        created.MaxMembers.ShouldBe(3);
        created.Members.Single().Role.ShouldBe("lead");
        created.Members.Single().ProfessionalRole.ShouldBe(CareerRole.BusinessAnalyst);
        AbpSession.UserId = applicantUserId;
        try
        {
            var join = new JoinDeveloperProjectInput { ProjectId = created.Id, ConfirmHighWorkload = true, ProfessionalRole = CareerRole.BusinessAnalyst };
            var full = await Should.ThrowAsync<UserFriendlyException>(() => projects.JoinProject(join));
            full.Message.ShouldContain("role is full");
            join.ProfessionalRole = CareerRole.QualityAssurance;
            var joined = await projects.JoinProject(join);
            joined.Members.Single(member => member.Id == applicant).ProfessionalRole.ShouldBe(CareerRole.QualityAssurance);
            joined.RoleSlots.Single(slot => slot.Role == CareerRole.QualityAssurance).Assigned.ShouldBe(1);
            await Should.ThrowAsync<UserFriendlyException>(() => projects.SetMyProfessionalRole(new SetProfessionalRoleInput { ProjectId = created.Id, ProfessionalRole = CareerRole.BusinessAnalyst }));
            var changed = await projects.SetMyProfessionalRole(new SetProfessionalRoleInput { ProjectId = created.Id, ProfessionalRole = CareerRole.SoftwareDeveloper });
            changed.Members.Single(member => member.Id == applicant).Role.ShouldBe("member");
            changed.RoleSlots.Single(slot => slot.Role == CareerRole.SoftwareDeveloper).Assigned.ShouldBe(1);
            changed.RoleSlots.Single(slot => slot.Role == CareerRole.QualityAssurance).Assigned.ShouldBe(0);
        }
        finally { AbpSession.UserId = ownerUserId; }
    }
}
