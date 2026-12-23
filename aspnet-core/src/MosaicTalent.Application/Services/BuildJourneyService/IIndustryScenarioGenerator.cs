using System.Threading.Tasks;
using MosaicTalent.Services.BuildJourneyService.DTO;

namespace MosaicTalent.Services.BuildJourneyService;

public interface IIndustryScenarioGenerator
{
    Task<IndustryScenarioDto> GenerateAsync();
    Task<IndustryScenarioDto> GenerateAsync(GenerateIndustryScenarioInput input);
}
