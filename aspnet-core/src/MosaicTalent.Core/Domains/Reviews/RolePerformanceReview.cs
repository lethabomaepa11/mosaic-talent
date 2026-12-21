using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using MosaicTalent.Domains.Careers;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Reviews;

public class RolePerformanceReview : FullAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }
    public Guid ProjectId { get; set; }
    public Guid ReviewerDeveloperId { get; set; }
    public Guid RevieweeDeveloperId { get; set; }
    public CareerRole ProfessionalRole { get; set; }
    [Required, MaxLength(40)] public string RubricVersion { get; set; }
    [Required] public string ScoresJson { get; set; }
    [Required, MaxLength(3000)] public string Feedback { get; set; }
    [MaxLength(3000)] public string RevieweeResponse { get; set; }
    public bool IsDisputed { get; set; }
    public DateTime ReviewedAtUtc { get; set; }
    public DateTime? RespondedAtUtc { get; set; }
    [ConcurrencyCheck] public Guid Version { get; set; }
}
