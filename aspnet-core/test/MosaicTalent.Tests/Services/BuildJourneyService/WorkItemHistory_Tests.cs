using Abp.UI;
using Castle.MicroKernel.Registration;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.BuildJourneyService;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using MosaicTalent.Services.ProjectProgressService;
using MosaicTalent.Services.ProjectProgressService.DTO;
using NSubstitute;
using Shouldly;
using System;
using System.Linq;
using System.Net.Http;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.BuildJourneyService;

public class WorkItemHistory_Tests : MosaicTalentTestBase
{
    [Fact]
    public async Task Work_item_mutations_and_linked_evidence_are_audited_and_private()
    {
        LocalIocManager.IocContainer.Register(Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
            Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()));
        var tenant = AbpSession.TenantId.Value;
        var user = AbpSession.UserId.Value;
        var developer = Guid.NewGuid();
        var outsider = Guid.NewGuid();
        const long outsiderUserId = 991941;
        var projectId = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.AddRange(new Developer { Id = developer, UserId = user }, new Developer { Id = outsider, UserId = outsiderUserId });
            db.Projects.Add(new Project { Id = projectId, TenantId = tenant, OwnerDeveloperId = developer, Status = ProjectStatus.Open,
                Title = "Inventory", Description = "Inventory test", ProblemStatement = "Stock mismatch", Type = ProjectType.Group });
            db.ProjectMembers.Add(new ProjectMember { TenantId = tenant, ProjectId = projectId, DeveloperId = developer,
                Role = MemberRole.Lead, ProfessionalRole = CareerRole.SoftwareDeveloper });
            await db.SaveChangesAsync();
        });
        var projectService = Resolve<IDeveloperProjectAppService>();
        var buildService = Resolve<IBuildJourneyAppService>();
        var created = await projectService.AddProjectTask(new AddProjectTaskInput
        { ProjectId = projectId, Title = "Initial work item", Description = "First draft", AcceptanceCriteria = "All checks pass", ProfessionalRole = CareerRole.SoftwareDeveloper });
        var taskId = Guid.Parse(created.Id);
        var query = new WorkItemInput { ProjectId = projectId, WorkItemId = taskId };
        var details = await buildService.GetWorkItemDetails(query);
        details.History.ShouldHaveSingleItem().Field.ShouldBe("Created");
        await projectService.ReassignProjectTask(new ReassignProjectTaskInput { ProjectId = projectId, TaskId = taskId, AssignedMemberId = developer });
        await buildService.SetTaskStatus(new UpdateProjectTaskStatusInput { ProjectId = projectId, TaskId = taskId, Status = "in-progress" });
        var updated = await buildService.GetWorkItemDetails(query);
        var input = new UpdateWorkItemInput { ProjectId = projectId, WorkItemId = taskId, ExpectedVersion = updated.Version,
            Title = "Updated work item", Description = "First draft", AcceptanceCriteria = "All checks pass", ProfessionalRole = CareerRole.SoftwareDeveloper };
        await buildService.UpdateWorkItem(input);
        await Should.ThrowAsync<UserFriendlyException>(() => buildService.UpdateWorkItem(input));
        await Resolve<IProjectProgressAppService>().CreateProjectProgressEntry(new CreateProjectProgressEntryInput
        { ProjectId = projectId, WorkItemId = taskId, Title = "Proof of work", Summary = "Documented complete contribution", EvidenceUrl = "https://example.com/proof", SelfReview = "Reviewed the acceptance criteria" });
        var final = await buildService.GetWorkItemDetails(query);
        final.History.Select(item => item.Field).ShouldContain("Assigned to");
        final.History.Select(item => item.Field).ShouldContain("Status");
        final.History.Single(item => item.Field == "Title").PreviousValue.ShouldBe("Initial work item");
        final.History.Single(item => item.Field == "Title").NewValue.ShouldBe("Updated work item");
        final.History.Select(item => item.Field).ShouldContain("Evidence added");
        final.Evidence.Single().Title.ShouldBe("Proof of work");
        AbpSession.UserId = outsiderUserId;
        try { await Should.ThrowAsync<UserFriendlyException>(() => buildService.GetWorkItemDetails(query)); }
        finally { AbpSession.UserId = user; }
    }
}
