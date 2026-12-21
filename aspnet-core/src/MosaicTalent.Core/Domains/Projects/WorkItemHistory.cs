using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Projects;

public class WorkItemHistory : CreationAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }
    public Guid ProjectId { get; set; }
    public Guid WorkItemId { get; set; }
    public Guid ActorDeveloperId { get; set; }
    [Required, MaxLength(40)] public string Field { get; set; }
    [MaxLength(2000)] public string PreviousValue { get; set; }
    [MaxLength(2000)] public string NewValue { get; set; }
    public DateTime OccurredAtUtc { get; set; }
}
