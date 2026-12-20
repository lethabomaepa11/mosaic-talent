using Abp.UI;
using Abp.Domain.Uow;
using Microsoft.EntityFrameworkCore;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace MosaicTalent.Services.DeveloperProjectService;

public partial class DeveloperProjectAppService
{
    private static CareerRole RequireProfessionalRole(CareerRole? role)
    {
        if (!role.HasValue || role == CareerRole.OpenToAnything || !Enum.IsDefined(role.Value))
            throw new UserFriendlyException("Choose a professional role: Business Analyst, Software Developer or QA Tester.");
        return role.Value;
    }

    private static int? ValidateRolePlan(CreateDeveloperProjectInput input)
    {
        if (input.ProfessionalRole.HasValue) RequireProfessionalRole(input.ProfessionalRole);
        if (input.RolePlan == null) return input.MaxMembers;
        var plan = input.RolePlan;
        var capacities = new[] { plan.BusinessAnalyst, plan.SoftwareDeveloper, plan.QualityAssurance };
        if (capacities.Any(count => count < 0 || count > 8))
            throw new UserFriendlyException("Choose between zero and eight slots for each role.");
        var total = capacities.Sum();
        if (total is < 2 or > 8 || input.Type == ProjectType.Personal)
            throw new UserFriendlyException("Choose between two and eight team roles for a group project.");
        if (input.MaxMembers.HasValue && input.MaxMembers != total)
            throw new UserFriendlyException("The team limit must equal the planned role slots.");
        var role = RequireProfessionalRole(input.ProfessionalRole);
        if (capacities[(int)role - 1] == 0)
            throw new UserFriendlyException("Include a slot for your own professional role.");
        return total;
    }

    private static int? RoleCapacity(Project project, CareerRole role) => role switch
    {
        CareerRole.BusinessAnalyst => project.BusinessAnalystSlots,
        CareerRole.SoftwareDeveloper => project.SoftwareDeveloperSlots,
        CareerRole.QualityAssurance => project.QualityAssuranceSlots,
        _ => null,
    };

    private static List<ProjectRoleSlotDto> MapRoleSlots(Project project, List<ProjectMember> members) =>
        Enum.GetValues<CareerRole>().Where(role => role != CareerRole.OpenToAnything).Select(role => new ProjectRoleSlotDto
        {
            Role = role,
            Capacity = RoleCapacity(project, role),
            Assigned = members.Count(member => member.ProfessionalRole == role)
        }).ToList();

    private async Task<CareerRole> ValidateProfessionalRoleCapacity(Project project, CareerRole? requestedRole)
    {
        var role = RequireProfessionalRole(requestedRole);
        var capacity = RoleCapacity(project, role);
        if (capacity.HasValue && await _projectMemberRepository.GetAll().CountAsync(member =>
                member.ProjectId == project.Id && member.ProfessionalRole == role) >= capacity.Value)
            throw new UserFriendlyException("That role is full. Choose another available role.");
        return role;
    }

    private async Task<CareerRole> ReserveProfessionalRole(Project project, CareerRole? requestedRole)
    {
        var role = await ValidateProfessionalRoleCapacity(project, requestedRole);
        // Updating this concurrency token makes competing admissions or role changes fail atomically.
        project.RoleRosterVersion += 1;
        await _projectRepository.UpdateAsync(project);
        return role;
    }

    private async Task AddProfessionalMembership(Project project, Guid developerId, CareerRole role)
    {
        using (CurrentUnitOfWork.DisableFilter(AbpDataFilters.SoftDelete))
        {
            var previous = await _projectMemberRepository.GetAll().FirstOrDefaultAsync(member =>
                member.ProjectId == project.Id && member.DeveloperId == developerId);
            if (previous == null)
            {
                await _projectMemberRepository.InsertAsync(new ProjectMember { TenantId = project.TenantId, ProjectId = project.Id, DeveloperId = developerId, Role = MemberRole.Member, ProfessionalRole = role, OnboardingRequired = true });
                return;
            }
            if (!previous.IsDeleted) throw new UserFriendlyException("You are already a member of this project.");
            previous.IsDeleted = false;
            previous.DeleterUserId = null;
            previous.DeletionTime = null;
            previous.Role = MemberRole.Member;
            previous.ProfessionalRole = role;
            previous.IsMentor = false;
            previous.OnboardingRequired = true;
            previous.ReviewedProjectBrief = false;
            previous.ReviewedTeam = false;
            previous.ReviewedResources = false;
            previous.AcceptedProfessionalRole = false;
            previous.OnboardedAtUtc = null;
            previous.OnboardingFirstTaskId = null;
            await _projectMemberRepository.UpdateAsync(previous);
        }
    }

    public async Task<DeveloperProjectDto> SetMyProfessionalRole(SetProfessionalRoleInput input)
    {
        var developer = await GetCurrentDeveloper();
        var project = await EnsureProjectMember(input.ProjectId, developer.Id);
        if (project.Status == ProjectStatus.Complete)
            throw new UserFriendlyException("Completed projects cannot be updated.");
        var member = await _projectMemberRepository.GetAll().FirstAsync(item =>
            item.ProjectId == project.Id && item.DeveloperId == developer.Id);
        var requested = RequireProfessionalRole(input.ProfessionalRole);
        if (member.ProfessionalRole != requested)
        {
            member.ProfessionalRole = await ReserveProfessionalRole(project, requested);
            if (member.OnboardingRequired && !member.OnboardedAtUtc.HasValue)
            {
                member.AcceptedProfessionalRole = false;
                member.OnboardingFirstTaskId = null;
            }
            await _projectMemberRepository.UpdateAsync(member);
            await CurrentUnitOfWork.SaveChangesAsync();
        }
        return (await MapProjects(new List<Project> { project })).Single();
    }
}
