using System.Collections.Generic;

namespace MosaicTalent.Services.GamificationService.DTO;

public class CareerProgressionDto
{
    public string CurrentStage { get; set; } = "trainee";
    public string NextStage { get; set; }
    public bool MentorEligible { get; set; }
    public List<CareerMilestoneDto> Milestones { get; set; } = new();
}

public class CareerMilestoneDto
{
    public string Code { get; set; }
    public string Name { get; set; }
    public string Responsibility { get; set; }
    public string NextAction { get; set; }
    public bool Earned { get; set; }
    public List<CareerRequirementDto> Requirements { get; set; } = new();
}

public class CareerRequirementDto
{
    public string Label { get; set; }
    public int Current { get; set; }
    public int Target { get; set; }
}
