using MosaicTalent.Domains.Careers;
using System;
using System.Collections.Generic;

namespace MosaicTalent.Services.ProjectProgressService.DTO;

public class IndustryReadinessReportDto
{
    public DateTime GeneratedAtUtc { get; set; }
    public int RewardPoints { get; set; }
    public int Level { get; set; }
    public string CareerStage { get; set; }
    public List<ReadinessProjectDto> Projects { get; set; } = new();
}

public class ReadinessProjectDto
{
    public Guid ProjectId { get; set; }
    public string Title { get; set; }
    public CareerRole? ProfessionalRole { get; set; }
    public string RubricVersion { get; set; }
    public PerformanceRatingDto Rating { get; set; }
    public List<ReadinessEvidenceDto> Evidence { get; set; } = new();
    public List<RolePerformanceReviewDto> ReceivedReviews { get; set; } = new();
}

public class ReadinessEvidenceDto
{
    public Guid Id { get; set; }
    public string Title { get; set; }
    public string Summary { get; set; }
    public string EvidenceUrl { get; set; }
}
