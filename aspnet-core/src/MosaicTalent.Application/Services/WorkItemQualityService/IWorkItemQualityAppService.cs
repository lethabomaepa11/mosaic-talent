using Abp.Application.Services;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.WorkItemQualityService.DTO;
using System;
using System.Threading.Tasks;

namespace MosaicTalent.Services.WorkItemQualityService;

public interface IWorkItemQualityAppService : IApplicationService
{
    Task<WorkItemQualityWorkspaceDto> GetWorkspace(WorkItemInput input);
    Task<Guid> ReportDefect(ReportDefectInput input);
    Task<AcceptanceTestDto> DefineAcceptanceTest(DefineAcceptanceTestInput input);
    Task MarkDefectReady(MarkDefectReadyInput input);
    Task<TestRunDto> RecordTestRun(RecordTestRunInput input);
}
