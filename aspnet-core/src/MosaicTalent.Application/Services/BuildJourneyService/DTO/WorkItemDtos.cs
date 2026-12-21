using MosaicTalent.Domains.Careers;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Services.BuildJourneyService.DTO;

public class WorkItemInput
{
    public Guid ProjectId { get; set; }
    public Guid WorkItemId { get; set; }
}

public class UpdateWorkItemInput : WorkItemInput
{
    public Guid? ExpectedVersion { get; set; }
    [Required, MaxLength(180)] public string Title { get; set; }
    [MaxLength(2000)] public string Description { get; set; }
    [MaxLength(2000)] public string AcceptanceCriteria { get; set; }
    public CareerRole? ProfessionalRole { get; set; }
    public bool IsStarterTask { get; set; }
}

public class WorkItemHistoryDto
{
    public Guid Id { get; set; }
    public string Field { get; set; }
    public string ActorName { get; set; }
    public string PreviousValue { get; set; }
    public string NewValue { get; set; }
    public DateTime OccurredAtUtc { get; set; }
}

public class WorkItemEvidenceDto
{
    public Guid Id { get; set; }
    public string Title { get; set; }
    public string EvidenceUrl { get; set; }
    public string AuthorName { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class WorkItemDetailsDto
{
    public Guid Id { get; set; }
    public Guid? Version { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? LastModifiedAt { get; set; }
    public bool CanEdit { get; set; }
    public List<WorkItemHistoryDto> History { get; set; } = new();
    public List<WorkItemEvidenceDto> Evidence { get; set; } = new();
}
