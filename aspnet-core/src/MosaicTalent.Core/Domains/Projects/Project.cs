using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Projects;

public class Project : FullAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }

    public Guid OwnerDeveloperId { get; set; }

    [Required]
    [MaxLength(160)]
    public string Title { get; set; }

    [Required]
    [MaxLength(8000)]
    public string Description { get; set; }

    [Required]
    [MaxLength(4000)]
    public string ProblemStatement { get; set; }

    public ProjectStatus Status { get; set; }

    public BuildPurpose Purpose { get; set; }

    [MaxLength(800)]
    public string FirstOutcome { get; set; }

    [MaxLength(64)]
    public string TeamTimeZone { get; set; }

    public bool IsPublic { get; set; } = true;
    public ProjectAdmissionPolicy? AdmissionPolicy { get; set; }

    [Range(2, 8)]
    public int? MaxMembers { get; set; }

    public ProjectDifficulty Difficulty { get; set; } = ProjectDifficulty.Intermediate;

    [Range(1, 40)]
    public int EstimatedHoursPerWeek { get; set; } = 6;

    [MaxLength(256)]
    public string GithubRepo { get; set; }

    public DateTime? LastRepoSafetyScanAtUtc { get; set; }

    [MaxLength(40)]
    public string LastRepoSafetyRiskLevel { get; set; }

    [MaxLength(80)]
    public string LastRepoSafetyCommitSha { get; set; }

    [MaxLength(80)]
    public string LastUnsafeAlertCommitSha { get; set; }

    public ProjectType Type { get; set; }

    public int? BusinessAnalystSlots { get; set; }
    public int? SoftwareDeveloperSlots { get; set; }
    public int? QualityAssuranceSlots { get; set; }
    [ConcurrencyCheck]
    public int RoleRosterVersion { get; set; }

    [MaxLength(80)]
    public string ScenarioKey { get; set; }
    [MaxLength(24000)]
    public string IndustryScenarioJson { get; set; }
    public bool ScenarioPlanningOnly { get; set; }
    [ConcurrencyCheck]
    public ScenarioPhase? ScenarioPhase { get; set; }
}
