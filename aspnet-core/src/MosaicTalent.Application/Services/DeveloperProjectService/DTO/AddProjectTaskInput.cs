using System;
using System.ComponentModel.DataAnnotations;
using MosaicTalent.Domains.Careers;

namespace MosaicTalent.Services.DeveloperProjectService.DTO;

public class AddProjectTaskInput
{
    [Required]
    public Guid ProjectId { get; set; }

    [Required]
    [MaxLength(180)]
    public string Title { get; set; }

    [MaxLength(2000)]
    public string Description { get; set; }

    public Guid? AssignedMemberId { get; set; }
    public bool IsStarterTask { get; set; }
    [EnumDataType(typeof(CareerRole))] public CareerRole? ProfessionalRole { get; set; }
    [MaxLength(2000)] public string AcceptanceCriteria { get; set; }
}
