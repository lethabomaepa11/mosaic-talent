using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using MosaicTalent.Services.DeveloperOnboardingService.DTO;

namespace MosaicTalent.Services.BuildJourneyService.DTO;

public class BuildProjectDto
{
    public DeveloperProjectDto Project { get; set; }
    public BuildPurpose Purpose { get; set; }
    public string FirstOutcome { get; set; }
    public string TeamTimeZone { get; set; }
    public bool IsMember { get; set; }
    public bool CanManage { get; set; }
    public bool CanManageWorkItems { get; set; }
    public bool HasPlanningEvidence { get; set; }
    public Guid CurrentDeveloperId { get; set; }
    public Guid? PendingInviteId { get; set; }
    public IndustryScenarioProgressDto IndustryScenario { get; set; }
    public MemberOnboardingDto MemberOnboarding { get; set; }
    public List<BuildTaskDetailsDto> TaskDetails { get; set; } = new();
}

public class BuildTaskDetailsDto
{
    public Guid Id { get; set; }
    public bool IsStarterTask { get; set; }
    public CareerRole? ProfessionalRole { get; set; }
    public Guid? AffectedWorkItemId { get; set; }
    public WorkItemDefectState? DefectState { get; set; }
    public string AcceptanceCriteria { get; set; }
}

public class BuildHomeDto
{
    public DeveloperOnboardingDto Profile { get; set; }
    public Guid DeveloperId { get; set; }
    public DateTime? FirstContributionAtUtc { get; set; }
    public List<BuildProjectDto> MyProjects { get; set; } = new();
    public List<BuildProjectDto> OpenProjects { get; set; } = new();
}

public class CreateBuildInput : CreateDeveloperProjectInput
{
    [MaxLength(5)] public List<ProjectStarterTaskDto> StarterTasks { get; set; } = new();
    public bool CreateStarterTask { get; set; }
    [EnumDataType(typeof(BuildPurpose))]
    public BuildPurpose Purpose { get; set; }
    [MaxLength(800)] public string FirstOutcome { get; set; }
    [MaxLength(64)] public string TeamTimeZone { get; set; }
}

public class CreateBuildTaskInput : AddProjectTaskInput
{
}

public class ClaimBuildTaskInput
{
    [Required] public Guid ProjectId { get; set; }
    [Required] public Guid TaskId { get; set; }
}

public class MyContributionDto
{
    public Guid Id { get; set; }
    public Guid ProjectId { get; set; }
    public string ProjectTitle { get; set; }
    public string Title { get; set; }
    public string Summary { get; set; }
    public string EvidenceUrl { get; set; }
    public DateTime CreatedAt { get; set; }
    public int ReviewCount { get; set; }
}
