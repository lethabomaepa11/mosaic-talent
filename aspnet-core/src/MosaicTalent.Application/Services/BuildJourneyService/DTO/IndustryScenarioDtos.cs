using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Services.DeveloperProjectService.DTO;

namespace MosaicTalent.Services.BuildJourneyService.DTO;

public class IndustryScenarioDto
{
    public string Key { get; set; }
    public string Title { get; set; }
    public string Brief { get; set; }
    public List<string> StakeholderFacts { get; set; } = new();
    public List<string> ExpectedOutcomes { get; set; } = new();
    public List<string> RoleSlots { get; set; } = new();
    public List<ProjectStarterTaskDto> StarterTasks { get; set; } = new();
}

public class StartIndustryScenarioInput
{
    [Required, MaxLength(80)] public string ScenarioKey { get; set; }
    [Required] public IndustryScenarioDto Scenario { get; set; }
    public bool Solo { get; set; }
    public bool PlanningOnly { get; set; }
    public bool IsPublic { get; set; }
    [EnumDataType(typeof(ProjectAdmissionPolicy))] public ProjectAdmissionPolicy? AdmissionPolicy { get; set; }
    [Required, EnumDataType(typeof(CareerRole))] public CareerRole? ProfessionalRole { get; set; }
}

public class GenerateIndustryScenarioInput
{
    [MaxLength(1600)] public string Context { get; set; }
    [MaxLength(1600)] public string Refinement { get; set; }
    public IndustryScenarioDto PreviousScenario { get; set; }
}

public class AdvanceIndustryScenarioInput
{
    [Required] public Guid ProjectId { get; set; }
    [EnumDataType(typeof(ScenarioPhase))] public ScenarioPhase ExpectedPhase { get; set; }
}

public class IndustryScenarioProgressDto
{
    public IndustryScenarioDto Scenario { get; set; }
    public bool PlanningOnly { get; set; }
    public ScenarioPhase Phase { get; set; }
}
