using Abp.UI;
using Microsoft.Extensions.Logging;
using MosaicTalent.Services.AiService;
using MosaicTalent.Services.BuildJourneyService;
using MosaicTalent.Services.BuildJourneyService.DTO;
using NSubstitute;
using Shouldly;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.BuildJourneyService;

public class IndustryScenarioGenerator_Tests
{
    [Fact]
    public async Task Gemini_drafts_and_Groq_refines_when_both_are_configured()
    {
        var gemini = Substitute.For<IGeminiChatService>();
        var groq = Substitute.For<IGroqChatService>();
        gemini.IsConfigured().Returns(true);
        groq.IsConfigured().Returns(true);
        gemini.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>())
            .Returns(Task.FromResult(ScenarioJson("Gemini draft")));
        groq.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>())
            .Returns(Task.FromResult(ScenarioJson("Groq refinement")));

        var result = await CreateGenerator(gemini, groq).GenerateAsync();

        result.Title.ShouldBe("Groq refinement");
        result.Key.ShouldStartWith("ai-");
        await groq.Received(1).TryCompleteAsync(
            Arg.Any<string>(),
            Arg.Is<string>(prompt => prompt.Contains("Gemini draft")));
    }

    [Fact]
    public async Task Groq_generates_when_Gemini_is_not_configured()
    {
        var gemini = Substitute.For<IGeminiChatService>();
        var groq = Substitute.For<IGroqChatService>();
        gemini.IsConfigured().Returns(false);
        groq.IsConfigured().Returns(true);
        groq.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>())
            .Returns(Task.FromResult(ScenarioJson("Groq-only scenario")));

        var result = await CreateGenerator(gemini, groq).GenerateAsync();

        result.Title.ShouldBe("Groq-only scenario");
        await gemini.DidNotReceiveWithAnyArgs().TryCompleteAsync(default, default);
    }

    [Fact]
    public async Task Valid_Gemini_draft_is_kept_when_Groq_refinement_is_invalid()
    {
        var gemini = Substitute.For<IGeminiChatService>();
        var groq = Substitute.For<IGroqChatService>();
        gemini.IsConfigured().Returns(true);
        groq.IsConfigured().Returns(true);
        gemini.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>())
            .Returns(Task.FromResult(ScenarioJson("Gemini draft")));
        groq.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>())
            .Returns(Task.FromResult("not json"));

        var result = await CreateGenerator(gemini, groq).GenerateAsync();

        result.Title.ShouldBe("Gemini draft");
    }

    [Fact]
    public async Task Groq_generates_when_Gemini_returns_invalid_output()
    {
        var gemini = Substitute.For<IGeminiChatService>();
        var groq = Substitute.For<IGroqChatService>();
        gemini.IsConfigured().Returns(true);
        groq.IsConfigured().Returns(true);
        gemini.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>())
            .Returns(Task.FromResult("not json"));
        groq.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>())
            .Returns(Task.FromResult(ScenarioJson("Groq fallback")));

        var result = await CreateGenerator(gemini, groq).GenerateAsync();

        result.Title.ShouldBe("Groq fallback");
    }

    [Fact]
    public async Task Generation_fails_explicitly_when_no_provider_is_configured()
    {
        var gemini = Substitute.For<IGeminiChatService>();
        var groq = Substitute.For<IGroqChatService>();
        gemini.IsConfigured().Returns(false);
        groq.IsConfigured().Returns(false);

        var error = await Should.ThrowAsync<UserFriendlyException>(
            () => CreateGenerator(gemini, groq).GenerateAsync());

        error.Message.ShouldContain("not configured");
    }

    [Fact]
    public async Task Groq_generates_when_Gemini_is_unavailable_but_a_valid_draft_survives_review_failure()
    {
        var gemini = Substitute.For<IGeminiChatService>();
        var groq = Substitute.For<IGroqChatService>();
        gemini.IsConfigured().Returns(true);
        groq.IsConfigured().Returns(true);
        gemini.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>()).Returns(Task.FromResult<string>(null), Task.FromResult(ScenarioJson("Gemini draft")));
        groq.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>()).Returns(Task.FromResult(ScenarioJson("Groq fallback")), Task.FromResult<string>(null));
        var generator = CreateGenerator(gemini, groq);
        (await generator.GenerateAsync()).Title.ShouldBe("Groq fallback");
        (await generator.GenerateAsync()).Title.ShouldBe("Gemini draft");
    }

    [Fact]
    public async Task Both_providers_unavailable_returns_actionable_error()
    {
        var gemini = Substitute.For<IGeminiChatService>();
        var groq = Substitute.For<IGroqChatService>();
        gemini.IsConfigured().Returns(true);
        groq.IsConfigured().Returns(true);
        gemini.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>()).Returns(Task.FromResult<string>(null));
        groq.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>()).Returns(Task.FromResult<string>(null));
        var error = await Should.ThrowAsync<UserFriendlyException>(() => CreateGenerator(gemini, groq).GenerateAsync());
        error.Message.ShouldContain("try again");
    }

    [Fact]
    public async Task Directed_generation_and_refinement_include_context_and_validated_previous_draft()
    {
        var gemini = Substitute.For<IGeminiChatService>();
        var groq = Substitute.For<IGroqChatService>();
        gemini.IsConfigured().Returns(true);
        groq.IsConfigured().Returns(true);
        gemini.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>())
            .Returns(ScenarioJson("Fintech lending challenge"), "invalid");
        groq.TryCompleteAsync(Arg.Any<string>(), Arg.Any<string>()).Returns(ScenarioJson("Refined lending scenario"));
        var generator = CreateGenerator(gemini, groq);
        var draft = await generator.GenerateAsync(new GenerateIndustryScenarioInput { Context = "Fintech loan approvals" });
        draft.Title.ShouldBe("Fintech lending challenge");
        await groq.DidNotReceiveWithAnyArgs().TryCompleteAsync(default, default);
        await gemini.Received(1).TryCompleteAsync(Arg.Any<string>(), Arg.Is<string>(prompt => prompt.Contains("Fintech loan approvals")));
        var refined = await generator.GenerateAsync(new GenerateIndustryScenarioInput
        {
            Context = "Fintech loan approvals", PreviousScenario = draft, Refinement = "Add audit requirements."
        });
        refined.Title.ShouldBe("Refined lending scenario");
        await groq.Received(1).TryCompleteAsync(Arg.Any<string>(), Arg.Is<string>(prompt =>
            prompt.Contains("Fintech loan approvals") && prompt.Contains("Fintech lending challenge") && prompt.Contains("Add audit requirements.")));
        await Should.ThrowAsync<UserFriendlyException>(() => generator.GenerateAsync(new GenerateIndustryScenarioInput { PreviousScenario = draft }));
        await Should.ThrowAsync<UserFriendlyException>(() => generator.GenerateAsync(new GenerateIndustryScenarioInput { Refinement = "No previous draft." }));
    }

    private static IndustryScenarioGenerator CreateGenerator(
        IGeminiChatService gemini,
        IGroqChatService groq) =>
        new(gemini, groq, Substitute.For<ILogger<IndustryScenarioGenerator>>());

    private static string ScenarioJson(string title) =>
        JsonSerializer.Serialize(new
        {
            title,
            brief = "Teams must coordinate a complex service rollout across different operating regions.",
            stakeholderFacts = new[]
            {
                "Operations requires uninterrupted service.",
                "Finance needs auditable changes.",
                "Support needs a clear escalation path."
            },
            expectedOutcomes = new[]
            {
                "Document rollout risks and ownership.",
                "Define measurable readiness criteria.",
                "Test and document the recovery process."
            },
            roleSlots = new[] { "Business Analyst", "Software Developer", "QA Tester" },
            starterTasks = new[]
            {
                new { title = "Map rollout needs", description = "Document constraints and owners.", acceptanceCriteria = "Risks and owners are reviewed.", professionalRole = "BusinessAnalyst" },
                new { title = "Implement rollout controls", description = "Build the approved release safeguards.", acceptanceCriteria = "The release can be paused and resumed.", professionalRole = "SoftwareDeveloper" },
                new { title = "Verify recovery behavior", description = "Test rollback and recovery paths.", acceptanceCriteria = "Recovery checks pass and are documented.", professionalRole = "QualityAssurance" }
            }
        }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
}
