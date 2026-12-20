using System;
using System.ComponentModel.DataAnnotations;
using MosaicTalent.Domains.Careers;

namespace MosaicTalent.Services.DeveloperProjectService.DTO;

public class ProjectRolePlanDto
{
    [Range(0, 8)] public int BusinessAnalyst { get; set; }
    [Range(0, 8)] public int SoftwareDeveloper { get; set; }
    [Range(0, 8)] public int QualityAssurance { get; set; }
}

public class ProjectRoleSlotDto
{
    public CareerRole Role { get; set; }
    public int? Capacity { get; set; }
    public int Assigned { get; set; }
}

public class SetProfessionalRoleInput
{
    [Required] public Guid ProjectId { get; set; }
    [EnumDataType(typeof(CareerRole))] public CareerRole ProfessionalRole { get; set; }
}
