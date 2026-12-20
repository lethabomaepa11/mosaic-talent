using Abp.UI;
using Microsoft.EntityFrameworkCore;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using System;
using System.Threading.Tasks;

namespace MosaicTalent.Services.BuildJourneyService;

public partial class BuildJourneyAppService
{
    private static MemberOnboardingDto MapMemberOnboarding(ProjectMember membership) => membership?.OnboardingRequired == true ? new MemberOnboardingDto
    {
        ReviewedProjectBrief = membership.ReviewedProjectBrief,
        ReviewedTeam = membership.ReviewedTeam,
        ReviewedResources = membership.ReviewedResources,
        AcceptedProfessionalRole = membership.AcceptedProfessionalRole,
        FirstTaskId = membership.OnboardingFirstTaskId,
        CompletedAtUtc = membership.OnboardedAtUtc,
    } : null;

    public async Task<BuildProjectDto> SaveMemberOnboarding(SaveMemberOnboardingInput input)
    {
        var developer = await CurrentDeveloper();
        var membership = await EnsureActiveMember(input.ProjectId, developer.Id);
        if (!membership.OnboardingRequired)
            throw new UserFriendlyException("This membership does not require onboarding.");
        if (membership.OnboardedAtUtc.HasValue)
            return await GetBuild(new GetDeveloperProjectInput { ProjectId = input.ProjectId });

        var project = await _projects.GetAsync(input.ProjectId);
        ProjectTask task = null;
        if (input.FirstTaskId.HasValue)
        {
            task = await _tasks.GetAll().AsNoTracking().FirstOrDefaultAsync(item => item.ProjectId == project.Id && item.Id == input.FirstTaskId.Value)
                ?? throw new UserFriendlyException("Choose a task from this project.");
            if (project.Type != ProjectType.Personal && task.ProfessionalRole.HasValue && task.ProfessionalRole != membership.ProfessionalRole)
                throw new UserFriendlyException("Choose a first task that fits your professional role.");
            if (task.AssignedDeveloperId != developer.Id && (task.AssignedDeveloperId.HasValue || task.Status == ProjectTaskStatus.Done))
                throw new UserFriendlyException("This task is no longer available. Choose another task.");
        }
        if (input.AcceptedProfessionalRole && (!membership.ProfessionalRole.HasValue || membership.ProfessionalRole == CareerRole.OpenToAnything))
            throw new UserFriendlyException("Choose your specific professional role before accepting its responsibilities.");
        if (input.Complete)
        {
            if (!input.ReviewedProjectBrief || !input.ReviewedTeam || !input.ReviewedResources || !input.AcceptedProfessionalRole || task == null)
                throw new UserFriendlyException("Review each onboarding item and choose your first task before completing onboarding.");
            if (task.AssignedDeveloperId != developer.Id)
                await ClaimTask(new ClaimBuildTaskInput { ProjectId = project.Id, TaskId = task.Id });
            membership.OnboardedAtUtc = DateTime.UtcNow;
        }

        membership.ReviewedProjectBrief = input.ReviewedProjectBrief;
        membership.ReviewedTeam = input.ReviewedTeam;
        membership.ReviewedResources = input.ReviewedResources;
        membership.AcceptedProfessionalRole = input.AcceptedProfessionalRole;
        membership.OnboardingFirstTaskId = input.FirstTaskId;
        await _members.UpdateAsync(membership);
        await CurrentUnitOfWork.SaveChangesAsync();
        return await GetBuild(new GetDeveloperProjectInput { ProjectId = project.Id });
    }
}
