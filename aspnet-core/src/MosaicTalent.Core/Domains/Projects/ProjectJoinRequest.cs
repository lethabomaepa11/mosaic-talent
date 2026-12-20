using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using MosaicTalent.Domains.Careers;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Projects;

public enum ProjectJoinRequestStatus { Pending, Approved, Declined, Withdrawn }

public class ProjectJoinRequest : FullAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }
    public Guid ProjectId { get; set; }
    public Guid DeveloperId { get; set; }
    public CareerRole ProfessionalRole { get; set; }
    public int? ConfirmedWorkloadScore { get; set; }
    [ConcurrencyCheck] public ProjectJoinRequestStatus Status { get; set; }
    public DateTime RequestedAtUtc { get; set; }
    public DateTime? DecidedAtUtc { get; set; }
    public Guid? DecidedByDeveloperId { get; set; }
    [MaxLength(600)] public string DecisionReason { get; set; }
}
