using MosaicTalent.Domains.Careers;
using MosaicTalent.Services.ProjectProgressService.DTO;
using System;
using System.Collections.Generic;
using System.Linq;

namespace MosaicTalent.Services.ProjectProgressService;

public static class PerformanceRubrics
{
    public const string Version = "2026.1";
    public static readonly CareerRole[] Roles = { CareerRole.BusinessAnalyst, CareerRole.SoftwareDeveloper, CareerRole.QualityAssurance };

    public static PerformanceRubricDto For(CareerRole role)
    {
        var dimensions = new List<PerformanceDimensionDto>
        {
            Dimension("understanding", "Business understanding", "Understands the problem and stakeholder outcomes."),
            Dimension("judgement", "Judgement", "Explains trade-offs and makes evidence-informed decisions."),
            Dimension("communication", "Communication", "Communicates decisions, questions and progress clearly."),
            Dimension("ownership", "Ownership and adaptability", "Follows through and responds constructively to change."),
            Dimension("quality", "Quality", "Reviews outcomes and addresses known deficiencies."),
        };
        dimensions.AddRange(role switch
        {
            CareerRole.BusinessAnalyst => new[] {
                Dimension("requirements", "Requirements analysis", "Clarifies ambiguity and captures stakeholder needs."),
                Dimension("acceptance", "Acceptance criteria", "Defines verifiable outcomes and prioritizes requirements.") },
            CareerRole.SoftwareDeveloper => new[] {
                Dimension("design", "Technical design", "Makes maintainable design and architecture decisions."),
                Dimension("delivery", "Delivery and validation", "Delivers an appropriate solution and documents verification.") },
            CareerRole.QualityAssurance => new[] {
                Dimension("test-design", "Test design", "Covers important risks and acceptance criteria."),
                Dimension("defects", "Defect verification", "Reports reproducible defects and verifies their resolution.") },
            _ => Array.Empty<PerformanceDimensionDto>(),
        });
        return new PerformanceRubricDto { Role = role, Version = Version, Dimensions = dimensions };
    }

    public static PerformanceRatingDto Aggregate(PerformanceRubricDto rubric, IEnumerable<RolePerformanceReviewDto> reviews)
    {
        var relevant = reviews.Where(review => review.RubricVersion == rubric.Version && review.ProfessionalRole == rubric.Role).ToList();
        var dimensions = rubric.Dimensions.Select(dimension =>
        {
            var scores = relevant.Where(review => !review.IsDisputed).SelectMany(review => review.Scores)
                .Where(score => score.DimensionCode == dimension.Code && score.Score.HasValue).ToList();
            return new PerformanceDimensionResultDto
            {
                Code = dimension.Code, Name = dimension.Name, ReviewCount = scores.Count,
                Score = scores.Count == 0 ? null : Math.Round(scores.Average(score => (decimal)score.Score.Value), 2),
                DisputedReviewCount = relevant.Count(review => review.IsDisputed && review.Scores.Any(score => score.DimensionCode == dimension.Code)),
            };
        }).ToList();
        return new PerformanceRatingDto
        {
            Dimensions = dimensions,
            FinalRating = dimensions.All(dimension => dimension.Score.HasValue)
                ? Math.Round(dimensions.Average(dimension => dimension.Score.Value), 2) : null,
        };
    }

    private static PerformanceDimensionDto Dimension(string code, string name, string description) =>
        new() { Code = code, Name = name, Description = description };
}
