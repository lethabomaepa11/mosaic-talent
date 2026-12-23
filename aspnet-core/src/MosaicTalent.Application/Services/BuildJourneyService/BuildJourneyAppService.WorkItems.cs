using Abp.UI;
using Microsoft.EntityFrameworkCore;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace MosaicTalent.Services.BuildJourneyService;

public partial class BuildJourneyAppService
{
    public async Task<WorkItemDetailsDto> GetWorkItemDetails(WorkItemInput input)
    {
        var developer = await CurrentDeveloper();
        var task = await GetMemberWorkItem(input, developer.Id);
        var project = await _projects.GetAsync(task.ProjectId);
        var membership = await _members.GetAll().SingleAsync(member => member.ProjectId == project.Id && member.DeveloperId == developer.Id);
        var history = await _workItemHistories.GetAll().Where(item => item.WorkItemId == task.Id && item.ProjectId == task.ProjectId &&
            item.TenantId == task.TenantId).OrderByDescending(item => item.OccurredAtUtc).ThenByDescending(item => item.Id).ToListAsync();
        var evidence = await _entries.GetAll().Where(entry => entry.TenantId == task.TenantId && entry.ProjectId == task.ProjectId &&
            entry.WorkItemId == task.Id).OrderByDescending(entry => entry.CreationTime).ToListAsync();
        var names = new Dictionary<Guid, string>();
        async Task<string> Name(Guid id)
        {
            if (names.TryGetValue(id, out var cached)) return cached;
            var person = await _developers.GetAll().FirstOrDefaultAsync(item => item.Id == id);
            var user = person == null ? null : await _users.FirstOrDefaultAsync(person.UserId);
            var name = user == null ? "A teammate" : string.Join(" ", new[] { user.Name, user.Surname }.Where(value => !string.IsNullOrWhiteSpace(value)));
            return names[id] = string.IsNullOrWhiteSpace(name) ? "A teammate" : name;
        }
        async Task<string> Value(string field, string value) =>
            field == "Assigned to" && Guid.TryParse(value, out var id) ? await Name(id) : value;
        var result = new WorkItemDetailsDto
        {
            Id = task.Id, Version = task.WorkItemVersion, CreatedAt = task.CreationTime, LastModifiedAt = task.LastModificationTime,
            CanEdit = project.Status != ProjectStatus.Complete && (task.AssignedDeveloperId == developer.Id ||
                membership.Role == MemberRole.Lead || membership.ProfessionalRole == CareerRole.BusinessAnalyst || project.OwnerDeveloperId == developer.Id),
        };
        foreach (var entry in history)
            result.History.Add(new WorkItemHistoryDto
            {
                Id = entry.Id, Field = entry.Field, ActorName = await Name(entry.ActorDeveloperId),
                PreviousValue = await Value(entry.Field, entry.PreviousValue), NewValue = await Value(entry.Field, entry.NewValue),
                OccurredAtUtc = entry.OccurredAtUtc,
            });
        foreach (var entry in evidence)
            result.Evidence.Add(new WorkItemEvidenceDto
            {
                Id = entry.Id, Title = entry.Title, EvidenceUrl = entry.EvidenceUrl, AuthorName = await Name(entry.DeveloperId), CreatedAt = entry.CreationTime,
            });
        return result;
    }

    public async Task<BuildProjectDto> UpdateWorkItem(UpdateWorkItemInput input)
    {
        var developer = await CurrentDeveloper();
        var task = await GetMemberWorkItem(input, developer.Id);
        var member = await EnsureActiveMember(task.ProjectId, developer.Id);
        var project = await _projects.GetAsync(task.ProjectId);
        if (task.AssignedDeveloperId != developer.Id && member.Role != MemberRole.Lead && member.ProfessionalRole != CareerRole.BusinessAnalyst && project.OwnerDeveloperId != developer.Id)
            throw new UserFriendlyException("Only the assignee, a business analyst or a project lead can edit a work item.");
        if (task.WorkItemVersion != input.ExpectedVersion)
            throw new UserFriendlyException("This item has changed. Refresh and try again.");
        var title = (input.Title ?? "").Trim();
        if (title.Length == 0 || title.Length > 180 || input.Description?.Length > 2000 || input.AcceptanceCriteria?.Length > 2000)
            throw new UserFriendlyException("Provide a title and review the work item details.");
        if (input.ProfessionalRole.HasValue && (input.ProfessionalRole == CareerRole.OpenToAnything || !Enum.IsDefined(input.ProfessionalRole.Value)))
            throw new UserFriendlyException("Choose a specific professional role.");
        var description = input.Description?.Trim();
        var criteria = input.AcceptanceCriteria?.Trim();
        if (task.Title != title || task.Description != description || task.AcceptanceCriteria != criteria ||
            task.ProfessionalRole != input.ProfessionalRole || task.IsStarterTask != input.IsStarterTask)
        {
            await _workItemHistory.RecordAsync(task, developer.Id, "Title", task.Title, title);
            await _workItemHistory.RecordAsync(task, developer.Id, "Description", task.Description, description);
            await _workItemHistory.RecordAsync(task, developer.Id, "Acceptance criteria", task.AcceptanceCriteria, criteria);
            await _workItemHistory.RecordAsync(task, developer.Id, "Professional role", task.ProfessionalRole?.ToString(), input.ProfessionalRole?.ToString());
            await _workItemHistory.RecordAsync(task, developer.Id, "First item", task.IsStarterTask.ToString(), input.IsStarterTask.ToString());
            task.Title = title; task.Description = description; task.AcceptanceCriteria = criteria;
            task.ProfessionalRole = input.ProfessionalRole; task.IsStarterTask = input.IsStarterTask; task.WorkItemVersion = Guid.NewGuid();
            await _tasks.UpdateAsync(task);
            await CurrentUnitOfWork.SaveChangesAsync();
        }
        return await GetBuild(new GetDeveloperProjectInput { ProjectId = task.ProjectId });
    }

    private async Task<ProjectTask> GetMemberWorkItem(WorkItemInput input, Guid developerId)
    {
        var tenant = AbpSession.TenantId ?? throw new UserFriendlyException("Tenant context is required.");
        if (input == null || !await _members.GetAll().AnyAsync(member => member.TenantId == tenant && member.ProjectId == input.ProjectId && member.DeveloperId == developerId))
            throw new UserFriendlyException("Project membership is required.");
        return await _tasks.GetAll().FirstOrDefaultAsync(task => task.TenantId == tenant && task.ProjectId == input.ProjectId && task.Id == input.WorkItemId)
            ?? throw new UserFriendlyException("Work item not found.");
    }
}
