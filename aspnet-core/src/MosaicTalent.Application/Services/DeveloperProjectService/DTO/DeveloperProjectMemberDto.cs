using System;
using MosaicTalent.Domains.Careers;

namespace MosaicTalent.Services.DeveloperProjectService.DTO;

public class DeveloperProjectMemberDto
{
    public Guid Id { get; set; }
    public string Name { get; set; }
    public string UserName { get; set; }
    public string Avatar { get; set; }
    public string Role { get; set; }
    public CareerRole? ProfessionalRole { get; set; }

    public bool IsMentor { get; set; }
}
