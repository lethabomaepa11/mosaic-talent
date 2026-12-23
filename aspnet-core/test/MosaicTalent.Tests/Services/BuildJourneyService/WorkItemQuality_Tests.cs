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
using MosaicTalent.Services.WorkItemQualityService;
using MosaicTalent.Services.WorkItemQualityService.DTO;
using NSubstitute;
using Shouldly;
using System;
using System.Linq;
using System.Net.Http;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.BuildJourneyService;

public class WorkItemQuality_Tests : MosaicTalentTestBase
{
    private void RegisterDependencies() => LocalIocManager.IocContainer.Register(
        Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
        Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()));

    [Fact]
    public async Task Solo_project_retest_records_self_verification()
    {
        RegisterDependencies();
        var tenant = AbpSession.TenantId.Value;
        var developer = Guid.NewGuid(); var projectId = Guid.NewGuid(); var itemId = Guid.NewGuid(); var defectId = Guid.NewGuid();
        var version = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.Add(new Developer { Id = developer, UserId = AbpSession.UserId.Value });
            db.Projects.Add(new Project { Id = projectId, TenantId = tenant, OwnerDeveloperId = developer, Title = "Solo inventory",
                Description = "Stock ledger", ProblemStatement = "Stock mismatch", Status = ProjectStatus.Open, Type = ProjectType.Personal });
            db.ProjectMembers.Add(new ProjectMember { TenantId = tenant, ProjectId = projectId, DeveloperId = developer, Role = MemberRole.Lead, ProfessionalRole = CareerRole.SoftwareDeveloper });
            db.ProjectTasks.AddRange(new ProjectTask { Id = itemId, TenantId = tenant, ProjectId = projectId, Title = "Stock filter", Status = ProjectTaskStatus.Done },
                new ProjectTask { Id = defectId, TenantId = tenant, ProjectId = projectId, Title = "Filter defect", AssignedDeveloperId = developer,
                    AffectedWorkItemId = itemId, DefectState = WorkItemDefectState.AwaitingRetest, Status = ProjectTaskStatus.InProgress, WorkItemVersion = version,
                    ExpectedResult = "Only damaged stock is visible.", ReproductionSteps = "Select damaged stock.", ActualResult = "All stock shown." });
            await db.SaveChangesAsync();
        });
        var quality = Resolve<IWorkItemQualityAppService>();
        var workspace = await quality.GetWorkspace(new WorkItemInput { ProjectId = projectId, WorkItemId = defectId });
        workspace.CanRetest.ShouldBeTrue();
        var run = await quality.RecordTestRun(new RecordTestRunInput { ProjectId = projectId, WorkItemId = defectId, RequestId = Guid.NewGuid(),
            ExpectedVersion = version, Outcome = WorkItemTestOutcome.Pass, ActualResult = "Only damaged stock is visible." });
        run.IsSelfVerification.ShouldBeTrue();
        run.TesterProfessionalRole.ShouldBe(CareerRole.SoftwareDeveloper);
        (await quality.GetWorkspace(new WorkItemInput { ProjectId = projectId, WorkItemId = defectId })).Defect.State.ShouldBe(WorkItemDefectState.Verified);
    }

    [Fact]
    public async Task Acceptance_tests_and_defect_retests_are_role_scoped_and_idempotent()
    {
        RegisterDependencies();
        var tenant = AbpSession.TenantId.Value;
        var ownerUser = AbpSession.UserId.Value;
        const long baUser = 991571;
        const long qaUser = 991572;
        const long outsiderUser = 991573;
        var owner = Guid.NewGuid(); var ba = Guid.NewGuid(); var qa = Guid.NewGuid(); var outsider = Guid.NewGuid();
        var projectId = Guid.NewGuid(); var workItemId = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.AddRange(new Developer { Id = owner, UserId = ownerUser }, new Developer { Id = ba, UserId = baUser },
                new Developer { Id = qa, UserId = qaUser }, new Developer { Id = outsider, UserId = outsiderUser });
            db.Projects.Add(new Project { Id = projectId, TenantId = tenant, OwnerDeveloperId = owner, Title = "Inventory", Description = "Stock ledger",
                ProblemStatement = "Stock mismatch", Status = ProjectStatus.Open, Type = ProjectType.Group });
            db.ProjectMembers.AddRange(new ProjectMember { TenantId = tenant, ProjectId = projectId, DeveloperId = owner, Role = MemberRole.Lead, ProfessionalRole = CareerRole.SoftwareDeveloper },
                new ProjectMember { TenantId = tenant, ProjectId = projectId, DeveloperId = ba, ProfessionalRole = CareerRole.BusinessAnalyst },
                new ProjectMember { TenantId = tenant, ProjectId = projectId, DeveloperId = qa, ProfessionalRole = CareerRole.QualityAssurance });
            db.ProjectTasks.Add(new ProjectTask { Id = workItemId, TenantId = tenant, ProjectId = projectId, Title = "Stock filter", AssignedDeveloperId = owner,
                Status = ProjectTaskStatus.InProgress, ProfessionalRole = CareerRole.SoftwareDeveloper, WorkItemVersion = Guid.NewGuid() });
            await db.SaveChangesAsync();
        });
        var quality = Resolve<IWorkItemQualityAppService>();
        var builds = Resolve<IBuildJourneyAppService>();
        var projects = Resolve<IDeveloperProjectAppService>();
        var progress = Resolve<IProjectProgressAppService>();
        var original = new WorkItemInput { ProjectId = projectId, WorkItemId = workItemId };
        try
        {
            AbpSession.UserId = baUser;
            var definition = new DefineAcceptanceTestInput { ProjectId = projectId, WorkItemId = workItemId, RequestId = Guid.NewGuid(),
                Title = "Filter damaged stock", Steps = "Select the damaged-stock filter.", ExpectedResult = "Only damaged stock is displayed." };
            var test = await quality.DefineAcceptanceTest(definition);
            (await quality.DefineAcceptanceTest(definition)).Id.ShouldBe(test.Id);
            (await quality.GetWorkspace(original)).AcceptanceTests.ShouldHaveSingleItem();
            await Should.ThrowAsync<UserFriendlyException>(() => quality.ReportDefect(new ReportDefectInput { ProjectId = projectId, WorkItemId = workItemId, RequestId = Guid.NewGuid(),
                Title = "Bad filter", ReproductionSteps = "Select damaged stock.", ExpectedResult = "Damaged items only.", ActualResult = "All items shown." }));

            AbpSession.UserId = qaUser;
            var execution = new RecordTestRunInput { ProjectId = projectId, WorkItemId = workItemId, RequestId = Guid.NewGuid(), AcceptanceTestId = test.Id,
                Outcome = WorkItemTestOutcome.Fail, ActualResult = "All stock remains visible.", EvidenceUrl = "https://example.com/qa/failed" };
            var run = await quality.RecordTestRun(execution);
            run.TesterProfessionalRole.ShouldBe(CareerRole.QualityAssurance);
            (await quality.RecordTestRun(execution)).Id.ShouldBe(run.Id);
            (await quality.GetWorkspace(original)).TestRuns.ShouldHaveSingleItem().Outcome.ShouldBe(WorkItemTestOutcome.Fail);
            var defectInput = new ReportDefectInput { ProjectId = projectId, WorkItemId = workItemId, RequestId = Guid.NewGuid(),
                Title = "Damaged stock filter ignored", ReproductionSteps = "Select damaged stock in the filter.", ExpectedResult = "Only damaged items are visible.", ActualResult = "The table shows all stock." };
            var defectId = await quality.ReportDefect(defectInput);
            (await quality.ReportDefect(defectInput)).ShouldBe(defectId);
            (await quality.GetWorkspace(original)).LinkedDefects.ShouldHaveSingleItem().Id.ShouldBe(defectId);
            var defect = new WorkItemInput { ProjectId = projectId, WorkItemId = defectId };
            (await quality.GetWorkspace(defect)).Defect.AffectedWorkItemId.ShouldBe(workItemId);
            await Should.ThrowAsync<UserFriendlyException>(() => quality.RecordTestRun(new RecordTestRunInput { ProjectId = projectId, WorkItemId = defectId, RequestId = Guid.NewGuid(),
                AcceptanceTestId = test.Id, Outcome = WorkItemTestOutcome.Pass, ActualResult = "Wrong work item." }));

            AbpSession.UserId = ownerUser;
            await builds.ClaimTask(new ClaimBuildTaskInput { ProjectId = projectId, TaskId = defectId });
            await Should.ThrowAsync<UserFriendlyException>(() => projects.UpdateProjectTaskStatus(new UpdateProjectTaskStatusInput { ProjectId = projectId, TaskId = defectId, Status = "done" }));
            var ready = await quality.GetWorkspace(defect);
            ready.CanMarkReady.ShouldBeTrue();
            await quality.MarkDefectReady(new MarkDefectReadyInput { ProjectId = projectId, WorkItemId = defectId, ExpectedVersion = ready.Version });
            var waiting = await quality.GetWorkspace(defect);
            waiting.Defect.State.ShouldBe(WorkItemDefectState.AwaitingRetest);
            waiting.CanRetest.ShouldBeFalse();
            await Should.ThrowAsync<UserFriendlyException>(() => quality.RecordTestRun(new RecordTestRunInput { ProjectId = projectId, WorkItemId = defectId, RequestId = Guid.NewGuid(),
                ExpectedVersion = waiting.Version, Outcome = WorkItemTestOutcome.Pass, ActualResult = "Self verified fix." }));

            AbpSession.UserId = qaUser;
            (await quality.GetWorkspace(defect)).CanRetest.ShouldBeTrue();
            await quality.RecordTestRun(new RecordTestRunInput { ProjectId = projectId, WorkItemId = defectId, RequestId = Guid.NewGuid(),
                ExpectedVersion = waiting.Version, Outcome = WorkItemTestOutcome.Fail, ActualResult = "The incorrect items remain visible." });
            (await quality.GetWorkspace(defect)).Defect.State.ShouldBe(WorkItemDefectState.RetestFailed);
            AbpSession.UserId = ownerUser;
            var failed = await quality.GetWorkspace(defect);
            await quality.MarkDefectReady(new MarkDefectReadyInput { ProjectId = projectId, WorkItemId = defectId, ExpectedVersion = failed.Version });
            AbpSession.UserId = qaUser;
            var passing = await quality.GetWorkspace(defect);
            var passInput = new RecordTestRunInput { ProjectId = projectId, WorkItemId = defectId, RequestId = Guid.NewGuid(),
                ExpectedVersion = passing.Version, Outcome = WorkItemTestOutcome.Pass, ActualResult = "Only damaged items are now visible." };
            var pass = await quality.RecordTestRun(passInput);
            (await quality.RecordTestRun(passInput)).Id.ShouldBe(pass.Id);
            (await quality.GetWorkspace(defect)).Defect.State.ShouldBe(WorkItemDefectState.Verified);
            (await quality.GetWorkspace(defect)).TestRuns.Count.ShouldBe(2);
            var build = await builds.GetBuild(new GetDeveloperProjectInput { ProjectId = projectId });
            build.Project.Tasks.Single(task => task.Id == defectId.ToString()).Status.ShouldBe("done");
            var evidence = await progress.GetProjectProgressEntries(projectId);
            evidence.Count.ShouldBe(3);
            evidence.Single(entry => entry.Id == pass.ProgressEntryId).WorkItemId.ShouldBe(defectId);
            pass.IsSelfVerification.ShouldBeFalse();
            AbpSession.UserId = outsiderUser;
            await Should.ThrowAsync<UserFriendlyException>(() => quality.GetWorkspace(defect));
        }
        finally { AbpSession.UserId = ownerUser; }
    }
}
