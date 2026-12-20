using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Services.BuildJourneyService.DTO;

public class MemberOnboardingDto
{
    public bool ReviewedProjectBrief { get; set; }
    public bool ReviewedTeam { get; set; }
    public bool ReviewedResources { get; set; }
    public bool AcceptedProfessionalRole { get; set; }
    public Guid? FirstTaskId { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
}

public class SaveMemberOnboardingInput
{
    [Required] public Guid ProjectId { get; set; }
    public bool ReviewedProjectBrief { get; set; }
    public bool ReviewedTeam { get; set; }
    public bool ReviewedResources { get; set; }
    public bool AcceptedProfessionalRole { get; set; }
    public Guid? FirstTaskId { get; set; }
    public bool Complete { get; set; }
}
