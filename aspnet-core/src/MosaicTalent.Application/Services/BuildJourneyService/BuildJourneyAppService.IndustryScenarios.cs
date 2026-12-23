using Abp.UI;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;

namespace MosaicTalent.Services.BuildJourneyService;

public partial class BuildJourneyAppService
{
    public async Task<List<IndustryScenarioDto>> GetIndustryScenarios()
    {
        await CurrentDeveloper();
        return new() { await _industryScenarioGenerator.GenerateAsync() };
    }

    public async Task<IndustryScenarioDto> GenerateIndustryScenario(GenerateIndustryScenarioInput input)
    {
        await CurrentDeveloper();
        return await _industryScenarioGenerator.GenerateAsync(input);
    }

    public async Task<BuildProjectDto> StartIndustryScenario(StartIndustryScenarioInput input)
    {
        await CurrentDeveloper();
        if (input == null)
            throw new UserFriendlyException("Choose an available industry scenario.");
        var scenario = IndustryScenarioPolicy.ValidateAndNormalize(input.Scenario, input.ScenarioKey);

        var build = await CreateBuild(new CreateBuildInput
        {
            Title = scenario.Title, ProblemStatement = scenario.Brief,
            Description = string.Join("\n", scenario.ExpectedOutcomes), FirstOutcome = scenario.ExpectedOutcomes[0],
            Purpose = BuildPurpose.PracticeTogether, IsPublic = !input.Solo && input.IsPublic,
            AdmissionPolicy = input.Solo ? ProjectAdmissionPolicy.InvitationOnly : input.AdmissionPolicy,
            Type = input.Solo ? ProjectType.Personal : ProjectType.Group,
            ProfessionalRole = input.ProfessionalRole,
            RolePlan = input.Solo ? null : new ProjectRolePlanDto { BusinessAnalyst = 1, SoftwareDeveloper = 2, QualityAssurance = 1 },
            Difficulty = ProjectDifficulty.Intermediate, EstimatedHoursPerWeek = 4,
            Skills = new() { "Requirements analysis", "System design", "Quality assurance" },
            StarterTasks = scenario.StarterTasks
        });
        var project = await _projects.GetAsync(build.Project.Id);
        project.ScenarioKey = scenario.Key;
        project.IndustryScenarioJson = JsonSerializer.Serialize(scenario, IndustryScenarioJson.Options);
        project.ScenarioPlanningOnly = input.PlanningOnly;
        project.ScenarioPhase = ScenarioPhase.Brief;
        await CurrentUnitOfWork.SaveChangesAsync();
        return await GetBuild(new GetDeveloperProjectInput { ProjectId = project.Id });
    }

    public async Task<BuildProjectDto> AdvanceIndustryScenario(AdvanceIndustryScenarioInput input)
    {
        var developer = await CurrentDeveloper();
        var membership = await EnsureActiveMember(input.ProjectId, developer.Id);
        var project = await _projects.GetAsync(input.ProjectId);
        if (project.OwnerDeveloperId != developer.Id && membership.Role != MemberRole.Lead)
            throw new UserFriendlyException("Only project leads can advance the scenario.");
        if (string.IsNullOrWhiteSpace(project.ScenarioKey) || project.ScenarioPhase != input.ExpectedPhase)
            throw new UserFriendlyException("The scenario phase has changed. Refresh the project and try again.");

        if (project.ScenarioPhase == ScenarioPhase.Review)
            await _projectService.CompleteProject(new GetDeveloperProjectInput { ProjectId = project.Id });
        else
        {
            project.ScenarioPhase = NextScenarioPhase(input.ExpectedPhase, project.ScenarioPlanningOnly);
            await CurrentUnitOfWork.SaveChangesAsync();
        }
        return await GetBuild(new GetDeveloperProjectInput { ProjectId = project.Id });
    }

    internal static ScenarioPhase NextScenarioPhase(ScenarioPhase phase, bool planningOnly) => phase switch
    {
        ScenarioPhase.Brief => ScenarioPhase.Planning,
        ScenarioPhase.Planning => planningOnly ? ScenarioPhase.Review : ScenarioPhase.Delivery,
        ScenarioPhase.Delivery when !planningOnly => ScenarioPhase.Review,
        _ => throw new UserFriendlyException("This scenario cannot advance from its current phase.")
    };

    private static IndustryScenarioProgressDto GetIndustryScenarioProgress(Project project)
    {
        if (string.IsNullOrWhiteSpace(project.ScenarioKey) || !project.ScenarioPhase.HasValue)
            return null;

        var scenario = string.IsNullOrWhiteSpace(project.IndustryScenarioJson)
            ? LegacyScenarioFromProject(project)
            : JsonSerializer.Deserialize<IndustryScenarioDto>(project.IndustryScenarioJson, IndustryScenarioJson.Options);
        return new IndustryScenarioProgressDto
        {
            Scenario = scenario,
            PlanningOnly = project.ScenarioPlanningOnly,
            Phase = project.ScenarioPhase.Value
        };
    }

    private static IndustryScenarioDto LegacyScenarioFromProject(Project project)
    {
        var roles = new List<string>();
        if (project.BusinessAnalystSlots.GetValueOrDefault() > 0) roles.Add("Business Analyst");
        if (project.SoftwareDeveloperSlots.GetValueOrDefault() > 0) roles.Add("Software Developer");
        if (project.QualityAssuranceSlots.GetValueOrDefault() > 0) roles.Add("QA Tester");
        return new IndustryScenarioDto
        {
            Key = project.ScenarioKey,
            Title = project.Title,
            Brief = project.ProblemStatement,
            StakeholderFacts = new(),
            ExpectedOutcomes = (project.Description ?? string.Empty)
                .Split('\n', StringSplitOptions.RemoveEmptyEntries)
                .Select(outcome => outcome.Trim())
                .Where(outcome => !string.IsNullOrWhiteSpace(outcome))
                .ToList(),
            RoleSlots = roles
        };
    }
}
