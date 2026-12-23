using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using MosaicTalent.Domains.Careers;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Projects;

public class WorkItemTestRun : CreationAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }
    public Guid ProjectId { get; set; }
    public Guid WorkItemId { get; set; }
    public Guid? AcceptanceTestId { get; set; }
    public Guid TesterDeveloperId { get; set; }
    public CareerRole? TesterProfessionalRole { get; set; }
    public Guid ProgressEntryId { get; set; }
    public WorkItemTestOutcome Outcome { get; set; }
    public bool IsSelfVerification { get; set; }
    [Required, MaxLength(2000)] public string ActualResult { get; set; }
    [MaxLength(2048)] public string EvidenceUrl { get; set; }
    public DateTime ExecutedAtUtc { get; set; }
}
