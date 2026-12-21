using Abp.Application.Services;
using MosaicTalent.Services.ProjectProgressService.DTO;
using System;
using System.Threading.Tasks;

namespace MosaicTalent.Services.ProjectProgressService;

public interface IPerformanceReviewAppService : IApplicationService
{
    Task<PerformanceReviewWorkspaceDto> GetWorkspace(Guid projectId);
    Task<RolePerformanceReviewDto> SubmitReview(SubmitPerformanceReviewInput input);
    Task<RolePerformanceReviewDto> RespondToReview(RespondPerformanceReviewInput input);
    Task<IndustryReadinessReportDto> GetMyReadinessReport();
}
