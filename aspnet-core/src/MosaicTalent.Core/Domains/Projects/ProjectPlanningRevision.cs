using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Projects;

public class ProjectPlanningRevision : CreationAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }
    public Guid ProjectId { get; set; }
    public Guid PlanId { get; set; }
    public int RevisionNumber { get; set; }
    public Guid? PreviousRevisionId { get; set; }
    public Guid AuthorDeveloperId { get; set; }
    public Guid ProgressEntryId { get; set; }
    public Guid? SourceAiMessageId { get; set; }
    [Required, MaxLength(140)] public string Title { get; set; }
    [Required, MaxLength(3000)] public string Requirements { get; set; }
    [MaxLength(3000)] public string Assumptions { get; set; }
    [MaxLength(3000)] public string DomainModel { get; set; }
    [MaxLength(3000)] public string ArchitectureDecisions { get; set; }
    [Required, MaxLength(3000)] public string AcceptanceTests { get; set; }
    [MaxLength(2048)] public string ArtifactUrl { get; set; }
    [Required, MaxLength(2000)] public string SelfReview { get; set; }
}
