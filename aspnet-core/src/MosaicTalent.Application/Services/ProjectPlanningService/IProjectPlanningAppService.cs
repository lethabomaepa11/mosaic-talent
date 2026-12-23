using Abp.Application.Services;
using MosaicTalent.Services.ProjectPlanningService.DTO;
using System;
using System.Threading.Tasks;

namespace MosaicTalent.Services.ProjectPlanningService;

public interface IProjectPlanningAppService : IApplicationService
{
    Task<PlanningWorkspaceDto> GetWorkspace(Guid projectId);
    Task<PlanningQuestionDto> AskQuestion(AskPlanningQuestionInput input);
    Task<PlanningQuestionDto> AnswerQuestion(AnswerPlanningQuestionInput input);
    Task<PlanningRevisionDto> SubmitRevision(SubmitPlanningRevisionInput input);
    Task<PlanningAiMessageDto> AskAiBusinessAnalyst(AskPlanningAiInput input);
}
