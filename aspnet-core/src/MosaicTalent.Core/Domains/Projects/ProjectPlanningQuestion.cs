using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Projects;

public class ProjectPlanningQuestion : CreationAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }
    public Guid ProjectId { get; set; }
    public Guid AskedByDeveloperId { get; set; }
    [Required, MaxLength(2000)] public string Question { get; set; }
    [MaxLength(2000)] public string Answer { get; set; }
    public Guid? AnsweredByDeveloperId { get; set; }
    public DateTime? AnsweredAtUtc { get; set; }
    [ConcurrencyCheck] public Guid Version { get; set; }
}
