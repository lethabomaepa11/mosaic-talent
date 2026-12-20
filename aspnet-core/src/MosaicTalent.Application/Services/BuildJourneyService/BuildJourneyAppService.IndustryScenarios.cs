using Abp.UI;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace MosaicTalent.Services.BuildJourneyService;

public partial class BuildJourneyAppService
{
    private const string InventoryScenarioKey = "retail-inventory-v1";

    private static IndustryScenarioDto InventoryScenario() => new()
    {
        Key = InventoryScenarioKey,
        Title = "Retail inventory management",
        Brief = "A retailer is losing track of stock across its stores. Staff use spreadsheets and disagree about available quantities. Management wants a better way to know what is in stock and when to reorder. Find out what the business really needs.",
        StakeholderFacts = new()
        {
            "Store managers need to explain stock discrepancies.",
            "Warehouse staff receive deliveries and transfer stock between stores.",
            "Finance needs an auditable history of adjustments.",
            "The business has not agreed on reorder rules or how to handle returns."
        },
        ExpectedOutcomes = new()
        {
            "Clarify assumptions, stakeholders, scope and acceptance criteria.",
            "Explain the proposed inventory model and design decisions.",
            "Demonstrate or document stock movement, reconciliation and edge cases.",
            "Review evidence against the agreed outcomes and identify improvements."
        },
        RoleSlots = new() { "Business Analyst", "Software Developer", "QA Tester" }
    };

    public async Task<List<IndustryScenarioDto>> GetIndustryScenarios()
    {
        await CurrentDeveloper();
        return new() { InventoryScenario() };
    }

    public async Task<BuildProjectDto> StartIndustryScenario(StartIndustryScenarioInput input)
    {
        if (input?.ScenarioKey != InventoryScenarioKey)
            throw new UserFriendlyException("Choose an available industry scenario.");
        var scenario = InventoryScenario();
        var tasks = new List<ProjectStarterTaskDto>
        {
            new() { Title = "Clarify the requirements and design the inventory model", Description = "List questions for stakeholders, document scope and create an ERD, domain model or other reasoned plan.", AcceptanceCriteria = "Stakeholder questions, assumptions, business rules, a model and design decisions are available for review.", ProfessionalRole = CareerRole.BusinessAnalyst }
        };
        if (!input.PlanningOnly)
            tasks.Add(new() { Title = "Implement the agreed stock movement workflow", Description = "Use the stack your team chooses to demonstrate the agreed inventory behaviour.", AcceptanceCriteria = "Receiving, transfer and adjustment work for the agreed scenarios; reproducible tests cover failures and edge cases.", ProfessionalRole = CareerRole.SoftwareDeveloper });
        else
            tasks.Add(new() { Title = "Review the technical design and integration approach", Description = "Evaluate the system boundaries, data model and trade-offs without implementing the system.", AcceptanceCriteria = "A reasoned technical design and integration plan are available for feedback.", ProfessionalRole = CareerRole.SoftwareDeveloper });
        tasks.Add(new() { Title = "Review the work and record improvements", Description = "Review the design and any implementation against the requirements; record defects, trade-offs and next steps.", AcceptanceCriteria = "A review records evidence, gaps and practical improvements against the agreed outcomes.", ProfessionalRole = CareerRole.QualityAssurance });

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
            Skills = new() { "Requirements analysis", "System design", "Quality assurance" }, StarterTasks = tasks
        });
        var project = await _projects.GetAsync(build.Project.Id);
        project.ScenarioKey = scenario.Key;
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
        if (project.ScenarioKey != InventoryScenarioKey || project.ScenarioPhase != input.ExpectedPhase)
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

    private static IndustryScenarioProgressDto GetIndustryScenarioProgress(Project project) =>
        project.ScenarioKey == InventoryScenarioKey && project.ScenarioPhase.HasValue
            ? new IndustryScenarioProgressDto { Scenario = InventoryScenario(), PlanningOnly = project.ScenarioPlanningOnly, Phase = project.ScenarioPhase.Value }
            : null;
}
