using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Projects;

public class ProjectPlanningAiMessage : CreationAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }
    public Guid ProjectId { get; set; }
    public Guid DeveloperId { get; set; }
    [Required, MaxLength(2000)] public string Question { get; set; }
    [MaxLength(3000)] public string Reply { get; set; }
    [MaxLength(3000)] public string ProposedRequirements { get; set; }
    [MaxLength(3000)] public string ProposedAcceptanceTests { get; set; }
    [MaxLength(16)] public string Provider { get; set; }
    public bool Failed { get; set; }
}
