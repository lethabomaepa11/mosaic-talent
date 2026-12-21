using Abp.Dependency;
using Abp.Domain.Repositories;
using MosaicTalent.Domains.Projects;
using System;
using System.Threading.Tasks;

namespace MosaicTalent.Services.BuildJourneyService;

public class WorkItemHistoryRecorder : ITransientDependency
{
    private readonly IRepository<WorkItemHistory, Guid> _history;
    public WorkItemHistoryRecorder(IRepository<WorkItemHistory, Guid> history) => _history = history;

    public async Task RecordAsync(ProjectTask task, Guid actor, string field, string previous, string current)
    {
        if (previous == current) return;
        await _history.InsertAsync(new WorkItemHistory
        {
            TenantId = task.TenantId, ProjectId = task.ProjectId, WorkItemId = task.Id,
            ActorDeveloperId = actor, Field = field, PreviousValue = previous, NewValue = current,
            OccurredAtUtc = DateTime.UtcNow,
        });
    }
}
