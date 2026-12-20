using Abp.Domain.Entities;
using Abp.Domain.Entities.Auditing;
using System;
using MosaicTalent.Domains.Careers;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Domains.Projects;

public class ProjectMember : FullAuditedEntity<Guid>, IMustHaveTenant
{
    public int TenantId { get; set; }

    public Guid ProjectId { get; set; }

    public Guid DeveloperId { get; set; }

    public MemberRole Role { get; set; }
    [ConcurrencyCheck] public CareerRole? ProfessionalRole { get; set; }

    public bool IsMentor { get; set; }
    public bool OnboardingRequired { get; set; }
    public bool ReviewedProjectBrief { get; set; }
    public bool ReviewedTeam { get; set; }
    public bool ReviewedResources { get; set; }
    public bool AcceptedProfessionalRole { get; set; }
    [ConcurrencyCheck] public DateTime? OnboardedAtUtc { get; set; }
    public Guid? OnboardingFirstTaskId { get; set; }
}
