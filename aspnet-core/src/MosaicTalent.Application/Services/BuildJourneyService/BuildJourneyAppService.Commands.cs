using Abp.Domain.Uow;
using Abp.UI;
using Microsoft.EntityFrameworkCore;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using System;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace MosaicTalent.Services.BuildJourneyService;

public partial class BuildJourneyAppService
{
    public async Task<BuildProjectDto> CreateBuild(CreateBuildInput input)
    {
        if (input == null || !Enum.IsDefined(input.Purpose)) throw new UserFriendlyException("Choose a reason for this build.");
        var starterTasks = input.StarterTasks ?? new();
        if (starterTasks.Count > 5 || starterTasks.Any(task => task == null ||
            !Validator.TryValidateObject(task, new ValidationContext(task), null, true)))
            throw new UserFriendlyException("Review the title, description and acceptance tests for each starter task.");
        var created = await _projectService.CreateProject(input);
        var project = await _projects.GetAsync(created.Id);
        project.Purpose = input.Purpose;
        project.FirstOutcome = input.FirstOutcome?.Trim();
        project.TeamTimeZone = input.TeamTimeZone?.Trim();
        await CurrentUnitOfWork.SaveChangesAsync();
        foreach (var starter in starterTasks)
        {
            await SaveTask(new CreateBuildTaskInput
            {
                ProjectId = project.Id, Title = starter.Title, Description = starter.Description,
                AcceptanceCriteria = starter.AcceptanceCriteria, IsStarterTask = true, ProfessionalRole = starter.ProfessionalRole
            });
        }
        if (starterTasks.Count == 0 && input.CreateStarterTask && !string.IsNullOrWhiteSpace(project.FirstOutcome))
        {
            await SaveTask(new CreateBuildTaskInput
            {
                ProjectId = project.Id, Title = project.FirstOutcome.Length > 160 ? project.FirstOutcome[..160] : project.FirstOutcome,
                Description = "Deliver the first milestone agreed in the project brief.",
                AcceptanceCriteria = project.FirstOutcome, IsStarterTask = true
            });
        }
        return await GetBuild(new GetDeveloperProjectInput { ProjectId = project.Id });
    }

    public async Task<BuildProjectDto> CreateTask(CreateBuildTaskInput input)
    {
        var developer = await CurrentDeveloper();
        await EnsureActiveMember(input.ProjectId, developer.Id);
        await SaveTask(input);
        return await GetBuild(new GetDeveloperProjectInput { ProjectId = input.ProjectId });
    }

    private async Task SaveTask(CreateBuildTaskInput input)
    {
        if (input.ProfessionalRole == CareerRole.OpenToAnything || (input.ProfessionalRole.HasValue && !Enum.IsDefined(input.ProfessionalRole.Value)))
            throw new UserFriendlyException("Choose a specific professional role or leave the task open to everyone.");
        await _projectService.AddProjectTask(input);
    }

    public async Task<BuildProjectDto> ClaimTask(ClaimBuildTaskInput input)
    {
        if (input == null || input.TaskId == Guid.Empty) throw new UserFriendlyException("Choose a task first.");
        var developer = await CurrentDeveloper();
        await EnsureActiveMember(input.ProjectId, developer.Id);
        var task = await _tasks.GetAll().FirstOrDefaultAsync(x => x.Id == input.TaskId && x.ProjectId == input.ProjectId);
        if (task == null || (task.AssignedDeveloperId != developer.Id && (task.AssignedDeveloperId.HasValue || task.Status == ProjectTaskStatus.Done)))
            throw new UserFriendlyException("This task is no longer available. Choose another task or speak with your team.");
        if (task.AssignedDeveloperId != developer.Id)
        {
            // The existing concurrency token protects the assignment and its recorded history in the same unit of work.
            task.AssignedDeveloperId = developer.Id;
            task.WorkItemVersion = Guid.NewGuid();
            await _workItemHistory.RecordAsync(task, developer.Id, "Assigned to", null, developer.Id.ToString());
            try { await CurrentUnitOfWork.SaveChangesAsync(); }
            catch (Exception error) when (error is DbUpdateConcurrencyException || error is AbpDbConcurrencyException)
            { throw new UserFriendlyException("This task is no longer available. Refresh the project before claiming it."); }
        }
        return await GetBuild(new GetDeveloperProjectInput { ProjectId = input.ProjectId });
    }

    public async Task<BuildProjectDto> SetTaskStatus(UpdateProjectTaskStatusInput input)
    {
        var developer = await CurrentDeveloper();
        var membership = await EnsureActiveMember(input.ProjectId, developer.Id);
        var task = await _tasks.GetAll().FirstOrDefaultAsync(x => x.Id == input.TaskId && x.ProjectId == input.ProjectId)
            ?? throw new UserFriendlyException("Task not found.");
        var project = await _projects.GetAsync(input.ProjectId);
        if (task.AssignedDeveloperId != developer.Id && membership.Role != MemberRole.Lead && project.OwnerDeveloperId != developer.Id)
            throw new UserFriendlyException("Pick up this task before changing its status.");
        await _projectService.UpdateProjectTaskStatus(input);
        return await GetBuild(new GetDeveloperProjectInput { ProjectId = input.ProjectId });
    }

    private async Task<ProjectMember> EnsureActiveMember(Guid projectId, Guid developerId)
    {
        var project = await _projects.FirstOrDefaultAsync(projectId)
            ?? throw new UserFriendlyException("Project not found.");
        if (project.Status == ProjectStatus.Complete) throw new UserFriendlyException("This build is complete. Its work can still be viewed.");
        return await _members.GetAll().FirstOrDefaultAsync(x => x.ProjectId == projectId && x.DeveloperId == developerId)
            ?? throw new UserFriendlyException("Join this team before changing its work.");
    }
}
