using Abp.UI;
using Castle.MicroKernel.Registration;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.AiService;
using MosaicTalent.Services.ProjectPlanningService;
using MosaicTalent.Services.ProjectPlanningService.DTO;
using NSubstitute;
using Shouldly;
using System;
using System.Net.Http;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.BuildJourneyService;

public class PlanningAiBusinessAnalyst_Tests : MosaicTalentTestBase
{
    [Fact]
    public async Task Solo_conversation_falls_back_persists_failures_and_requires_explicit_plan_submission()
    {
        var gemini = Substitute.For<IGeminiChatService>();
        var groq = Substitute.For<IGroqChatService>();
        gemini.IsConfigured().Returns(true);
        groq.IsConfigured().Returns(true);
        gemini.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>()).Returns("invalid");
        groq.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>()).Returns("""
            {"reply":"Stock changes must be recorded. Confirm who approves discrepancies.",
             "proposedRequirements":"Record adjustments with a reason.",
             "proposedAcceptanceTests":"Verify adjustment reason is recorded."}
            """, (string)null);
        LocalIocManager.IocContainer.Register(
            Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
            Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()),
            Component.For<IGeminiChatService>().Instance(gemini).IsDefault(),
            Component.For<IGroqChatService>().Instance(groq).IsDefault());
        var ownerUser = AbpSession.UserId.Value;
        var tenant = AbpSession.TenantId.Value;
        var owner = Guid.NewGuid();
        var project = Guid.NewGuid();
        var group = Guid.NewGuid();
        await UsingDbContextAsync(async db =>
        {
            db.Developers.Add(new Developer { Id = owner, UserId = ownerUser });
            foreach (var id in new[] { project, group })
            {
                db.Projects.Add(new Project
                {
                    Id = id, TenantId = tenant, OwnerDeveloperId = owner, Title = "Inventory",
                    Description = "Record stock changes", ProblemStatement = "Warehouse stock discrepancies",
                    Type = id == project ? ProjectType.Personal : ProjectType.Group, Status = ProjectStatus.InProgress,
                    ScenarioKey = "inventory", ScenarioPhase = ScenarioPhase.Planning,
                    IndustryScenarioJson = "{\"stakeholderFacts\":[\"Stock adjustments require a reason.\"]}",
                });
                db.ProjectMembers.Add(new ProjectMember { TenantId = tenant, ProjectId = id, DeveloperId = owner, Role = MemberRole.Lead });
            }
            await db.SaveChangesAsync();
        });
        var service = Resolve<IProjectPlanningAppService>();
        (await service.GetWorkspace(project)).AiBusinessAnalystAvailable.ShouldBeTrue();
        (await service.GetWorkspace(group)).AiBusinessAnalystAvailable.ShouldBeFalse();
        await Should.ThrowAsync<UserFriendlyException>(() => service.AskAiBusinessAnalyst(new AskPlanningAiInput
            { ProjectId = group, RequestId = Guid.NewGuid(), Question = "Can stock be adjusted?" }));
        var input = new AskPlanningAiInput { ProjectId = project, RequestId = Guid.NewGuid(), Question = "Can stock be adjusted?" };
        var reply = await service.AskAiBusinessAnalyst(input);
        reply.Provider.ShouldBe("Groq");
        reply.Failed.ShouldBeFalse();
        (await service.AskAiBusinessAnalyst(input)).Id.ShouldBe(reply.Id);
        await groq.Received(1).TryCompleteAsync(Arg.Any<string>(), Arg.Is<string>(prompt => prompt.Contains("Stock adjustments require a reason")));
        (await service.GetWorkspace(project)).Revisions.ShouldBeEmpty();
        var failure = await service.AskAiBusinessAnalyst(new AskPlanningAiInput
            { ProjectId = project, RequestId = Guid.NewGuid(), Question = "Who approves an adjustment?" });
        failure.Failed.ShouldBeTrue();
        var workspace = await service.GetWorkspace(project);
        workspace.AiMessages.Count.ShouldBe(2);
        var plan = new SubmitPlanningRevisionInput
        {
            ProjectId = project, RequestId = Guid.NewGuid(), SourceAiMessageId = failure.Id,
            Title = "Stock adjustments", Requirements = reply.ProposedRequirements,
            AcceptanceTests = reply.ProposedAcceptanceTests, SelfReview = "I will clarify the approval role."
        };
        await Should.ThrowAsync<UserFriendlyException>(() => service.SubmitRevision(plan));
        plan.SourceAiMessageId = reply.Id;
        var saved = await service.SubmitRevision(plan);
        saved.SourceAiMessageId.ShouldBe(reply.Id);
        (await service.GetWorkspace(project)).Revisions.ShouldHaveSingleItem();
    }
}
