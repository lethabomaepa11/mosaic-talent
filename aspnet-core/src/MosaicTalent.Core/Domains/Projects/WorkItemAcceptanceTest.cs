using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Projects;

public class WorkItemAcceptanceTest : CreationAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }
    public Guid ProjectId { get; set; }
    public Guid WorkItemId { get; set; }
    public Guid AuthorDeveloperId { get; set; }
    [Required, MaxLength(140)] public string Title { get; set; }
    [Required, MaxLength(2000)] public string Steps { get; set; }
    [Required, MaxLength(2000)] public string ExpectedResult { get; set; }
}
