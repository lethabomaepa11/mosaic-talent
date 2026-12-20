using System;
using System.ComponentModel.DataAnnotations;
using MosaicTalent.Domains.Careers;

namespace MosaicTalent.Services.DeveloperProjectService.DTO;

public class JoinDeveloperProjectInput
{
    [Required]
    public Guid ProjectId { get; set; }

    public bool ConfirmHighWorkload { get; set; }
    [Required, EnumDataType(typeof(CareerRole))] public CareerRole? ProfessionalRole { get; set; }
}
