using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;
using MosaicTalent.Domains.Careers;

namespace MosaicTalent.Domains.Projects;

public class ProjectTask : FullAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }

    public Guid ProjectId { get; set; }

    [Required]
    [MaxLength(180)]
    public string Title { get; set; }

    [MaxLength(2000)]
    public string Description { get; set; }

    public Guid? AssignedDeveloperId { get; set; }

    public ProjectTaskStatus Status { get; set; }

    public bool IsStarterTask { get; set; }
    public CareerRole? ProfessionalRole { get; set; }
    [ConcurrencyCheck] public Guid? WorkItemVersion { get; set; }

    [MaxLength(2000)]
    public string AcceptanceCriteria { get; set; }

    public Guid? AffectedWorkItemId { get; set; }
    public Guid? DefectReportedByDeveloperId { get; set; }
    public WorkItemDefectState? DefectState { get; set; }
    [MaxLength(2000)] public string ReproductionSteps { get; set; }
    [MaxLength(2000)] public string ExpectedResult { get; set; }
    [MaxLength(2000)] public string ActualResult { get; set; }
}
