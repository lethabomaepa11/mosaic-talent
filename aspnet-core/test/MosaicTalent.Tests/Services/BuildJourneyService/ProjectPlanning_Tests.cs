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
using MosaicTalent.Services.ProjectPlanningService;
using MosaicTalent.Services.ProjectPlanningService.DTO;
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

public class ProjectPlanning_Tests : MosaicTalentTestBase
{
    private void RegisterDependencies() => LocalIocManager.IocContainer.Register(
        Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
        Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()));

    private static SubmitPlanningRevisionInput Plan(Guid projectId, Guid? previous = null) => new()
    {
        ProjectId = projectId, RequestId = Guid.NewGuid(), PreviousRevisionId = previous,
        Title = "Inventory requirements", Requirements = "Reconcile inventory movements with auditable adjustments.",
        Assumptions = "Warehouse staff will confirm damaged stock.", DomainModel = "StockItem has many stock movements.",
        ArchitectureDecisions = "Use a transactional inventory ledger.", AcceptanceTests = "Reconcile movements and verify stock totals.",
        SelfReview = "The ledger makes reconciliation explicit; check concurrent writes.",
    };

    [Fact]
    public async Task Planning_versions_clarifications_and_feedback_are_member_scoped_and_evidence_backed()
    {
        RegisterDependencies();
        var tenant = AbpSession.TenantId.Value;
        var ownerUser = AbpSession.UserId.Value;
        const long baUser = 991561;
        const long qaUser = 991562;
        const long outsiderUser = 991563;
        var owner = Guid.NewGuid(); var ba = Guid.NewGuid(); var qa = Guid.NewGuid(); var outsider = Guid.NewGuid();
        var projectId = Guid.NewGuid(); var taskId = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.AddRange(new Developer { Id = owner, UserId = ownerUser }, new Developer { Id = ba, UserId = baUser },
                new Developer { Id = qa, UserId = qaUser }, new Developer { Id = outsider, UserId = outsiderUser });
            db.Projects.Add(new Project { Id = projectId, TenantId = tenant, OwnerDeveloperId = owner, Title = "Inventory", Description = "Reconciliation", ProblemStatement = "Stock mismatch", Status = ProjectStatus.Open, Type = ProjectType.Group });
            db.ProjectMembers.AddRange(new ProjectMember { TenantId = tenant, ProjectId = projectId, DeveloperId = owner, Role = MemberRole.Lead, ProfessionalRole = CareerRole.SoftwareDeveloper },
                new ProjectMember { TenantId = tenant, ProjectId = projectId, DeveloperId = ba, ProfessionalRole = CareerRole.BusinessAnalyst },
                new ProjectMember { TenantId = tenant, ProjectId = projectId, DeveloperId = qa, ProfessionalRole = CareerRole.QualityAssurance });
            db.ProjectTasks.Add(new ProjectTask { Id = taskId, TenantId = tenant, ProjectId = projectId, Title = "Verify ledger", Status = ProjectTaskStatus.Todo });
            await db.SaveChangesAsync();
        });
        var planning = Resolve<IProjectPlanningAppService>();
        var projects = Resolve<IDeveloperProjectAppService>();
        var builds = Resolve<IBuildJourneyAppService>();
        var progress = Resolve<IProjectProgressAppService>();
        try
        {
            AbpSession.UserId = baUser;
            var question = await planning.AskQuestion(new AskPlanningQuestionInput { ProjectId = projectId, Question = "How is damaged stock counted?" });
            var input = Plan(projectId);
            var first = await planning.SubmitRevision(input);
            (await planning.SubmitRevision(input)).Id.ShouldBe(first.Id);
            (await planning.GetWorkspace(projectId)).Revisions.Count.ShouldBe(1);
            var revision = await planning.SubmitRevision(Plan(projectId, first.Id));
            revision.RevisionNumber.ShouldBe(2);
            revision.PlanId.ShouldBe(first.PlanId);
            revision.ProgressEntryId.ShouldNotBe(first.ProgressEntryId);
            await Should.ThrowAsync<UserFriendlyException>(() => planning.SubmitRevision(Plan(projectId, first.Id)));
            var build = await builds.GetBuild(new GetDeveloperProjectInput { ProjectId = projectId });
            build.CanManage.ShouldBeFalse();
            build.CanManageWorkItems.ShouldBeTrue();
            await projects.ReassignProjectTask(new ReassignProjectTaskInput { ProjectId = projectId, TaskId = taskId, AssignedMemberId = qa });
            var detail = await builds.GetWorkItemDetails(new WorkItemInput { ProjectId = projectId, WorkItemId = taskId });
            detail.CanEdit.ShouldBeTrue();
            await builds.UpdateWorkItem(new UpdateWorkItemInput { ProjectId = projectId, WorkItemId = taskId, ExpectedVersion = detail.Version,
                Title = "Verify ledger", AcceptanceCriteria = "The damaged stock adjustment reconciles." });

            AbpSession.UserId = qaUser;
            await Should.ThrowAsync<UserFriendlyException>(() => projects.ReassignProjectTask(new ReassignProjectTaskInput { ProjectId = projectId, TaskId = taskId, AssignedMemberId = owner }));
            await Should.ThrowAsync<UserFriendlyException>(() => planning.SubmitRevision(Plan(projectId, revision.Id)));
            var answer = await planning.AnswerQuestion(new AnswerPlanningQuestionInput { ProjectId = projectId, QuestionId = question.Id, ExpectedVersion = question.Version, Answer = "Count damaged stock separately and record adjustments." });
            answer.AnsweredByDeveloperId.ShouldBe(qa);
            await Should.ThrowAsync<UserFriendlyException>(() => planning.AnswerQuestion(new AnswerPlanningQuestionInput { ProjectId = projectId, QuestionId = question.Id, ExpectedVersion = question.Version, Answer = "A competing answer." }));
            await progress.ReviewProjectProgressEntry(new ReviewProjectProgressEntryInput { EntryId = first.ProgressEntryId, Comment = "Add the reconciliation edge cases." });
            var evidence = await progress.GetProjectProgressEntries(projectId);
            evidence.Single(item => item.Id == first.ProgressEntryId).Reviews.ShouldHaveSingleItem();
            evidence.Single(item => item.Id == revision.ProgressEntryId).Reviews.ShouldBeEmpty();
            evidence.Single(item => item.Id == revision.ProgressEntryId).EvidenceUrl.ShouldContain(revision.Id.ToString());
            AbpSession.UserId = outsiderUser;
            await Should.ThrowAsync<UserFriendlyException>(() => planning.GetWorkspace(projectId));
            await Should.ThrowAsync<UserFriendlyException>(() => planning.SubmitRevision(Plan(projectId)));
        }
        finally { AbpSession.UserId = ownerUser; }
    }

    [Fact]
    public async Task Planning_only_scenario_can_complete_with_submitted_design_and_unfinished_implementation_work()
    {
        RegisterDependencies();
        var tenant = AbpSession.TenantId.Value;
        var owner = Guid.NewGuid(); var projectId = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.Add(new Developer { Id = owner, UserId = AbpSession.UserId.Value });
            db.Projects.Add(new Project { Id = projectId, TenantId = tenant, OwnerDeveloperId = owner, Title = "Design inventory", Description = "Planning-only exercise", ProblemStatement = "Stock mismatch",
                Status = ProjectStatus.Open, Type = ProjectType.Personal, ScenarioKey = "inventory", ScenarioPhase = ScenarioPhase.Planning, ScenarioPlanningOnly = true });
            db.ProjectMembers.Add(new ProjectMember { TenantId = tenant, ProjectId = projectId, DeveloperId = owner, Role = MemberRole.Lead, ProfessionalRole = CareerRole.BusinessAnalyst });
            db.ProjectTasks.Add(new ProjectTask { Id = Guid.NewGuid(), TenantId = tenant, ProjectId = projectId, Title = "Implement ledger", Status = ProjectTaskStatus.Todo });
            await db.SaveChangesAsync();
        });
        var planning = Resolve<IProjectPlanningAppService>();
        var builds = Resolve<IBuildJourneyAppService>();
        await planning.SubmitRevision(Plan(projectId));
        var review = await builds.AdvanceIndustryScenario(new AdvanceIndustryScenarioInput { ProjectId = projectId, ExpectedPhase = ScenarioPhase.Planning });
        review.HasPlanningEvidence.ShouldBeTrue();
        review.IndustryScenario.Phase.ShouldBe(ScenarioPhase.Review);
        var completed = await builds.AdvanceIndustryScenario(new AdvanceIndustryScenarioInput { ProjectId = projectId, ExpectedPhase = ScenarioPhase.Review });
        completed.IndustryScenario.Phase.ShouldBe(ScenarioPhase.Completed);
        (await planning.GetWorkspace(projectId)).CanContribute.ShouldBeFalse();
        await Should.ThrowAsync<UserFriendlyException>(() => planning.SubmitRevision(Plan(projectId)));
    }
}
