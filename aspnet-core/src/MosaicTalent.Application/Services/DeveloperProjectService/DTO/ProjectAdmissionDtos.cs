using System;
using System.ComponentModel.DataAnnotations;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Projects;

namespace MosaicTalent.Services.DeveloperProjectService.DTO;

public class ProjectJoinRequestDto
{
    public Guid Id { get; set; }
    public Guid ProjectId { get; set; }
    public string ProjectTitle { get; set; }
    public Guid DeveloperId { get; set; }
    public string ApplicantName { get; set; }
    public CareerRole ProfessionalRole { get; set; }
    public ProjectJoinRequestStatus Status { get; set; }
    public DateTime RequestedAtUtc { get; set; }
    public string DecisionReason { get; set; }
}

public class ReviewJoinRequestInput
{
    [Required] public Guid ProjectId { get; set; }
    [Required] public Guid RequestId { get; set; }
    public bool Approve { get; set; }
    [MaxLength(600)] public string Reason { get; set; }
}

public class WithdrawJoinRequestInput
{
    [Required] public Guid ProjectId { get; set; }
    [Required] public Guid RequestId { get; set; }
}

public class SetAdmissionPolicyInput
{
    [Required] public Guid ProjectId { get; set; }
    [EnumDataType(typeof(ProjectAdmissionPolicy))] public ProjectAdmissionPolicy AdmissionPolicy { get; set; }
}
