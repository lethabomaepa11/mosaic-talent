using MosaicTalent.Domains.Careers;
using System;
using System.Collections.Generic;

namespace MosaicTalent.Services.ProjectProgressService.DTO;

public class PerformanceDimensionDto
{
    public string Code { get; set; }
    public string Name { get; set; }
    public string Description { get; set; }
}

public class PerformanceScoreDto
{
    public string DimensionCode { get; set; }
    public int? Score { get; set; }
    public List<Guid> EvidenceIds { get; set; } = new();
}

public class SubmitPerformanceReviewInput
{
    public Guid ProjectId { get; set; }
    public Guid RevieweeDeveloperId { get; set; }
    public string RubricVersion { get; set; }
    public Guid? ExpectedVersion { get; set; }
    public List<PerformanceScoreDto> Scores { get; set; } = new();
    public string Feedback { get; set; }
}

public class RespondPerformanceReviewInput
{
    public Guid ReviewId { get; set; }
    public Guid ExpectedVersion { get; set; }
    public string Response { get; set; }
    public bool RequestCorrection { get; set; }
}

public class RolePerformanceReviewDto
{
    public Guid Id { get; set; }
    public Guid ProjectId { get; set; }
    public Guid ReviewerDeveloperId { get; set; }
    public Guid RevieweeDeveloperId { get; set; }
    public CareerRole ProfessionalRole { get; set; }
    public string RubricVersion { get; set; }
    public Guid Version { get; set; }
    public List<PerformanceScoreDto> Scores { get; set; } = new();
    public string Feedback { get; set; }
    public string RevieweeResponse { get; set; }
    public bool IsDisputed { get; set; }
    public DateTime ReviewedAtUtc { get; set; }
    public DateTime? RespondedAtUtc { get; set; }
}

public class PerformanceRubricDto
{
    public CareerRole Role { get; set; }
    public string Version { get; set; }
    public List<PerformanceDimensionDto> Dimensions { get; set; } = new();
}

public class PerformanceReviewWorkspaceDto
{
    public bool CanReview { get; set; }
    public List<PerformanceRubricDto> Rubrics { get; set; } = new();
    public List<RolePerformanceReviewDto> Reviews { get; set; } = new();
    public PerformanceRatingDto MyRating { get; set; }
}

public class PerformanceDimensionResultDto
{
    public string Code { get; set; }
    public string Name { get; set; }
    public decimal? Score { get; set; }
    public int ReviewCount { get; set; }
    public int DisputedReviewCount { get; set; }
}

public class PerformanceRatingDto
{
    public decimal? FinalRating { get; set; }
    public List<PerformanceDimensionResultDto> Dimensions { get; set; } = new();
}
