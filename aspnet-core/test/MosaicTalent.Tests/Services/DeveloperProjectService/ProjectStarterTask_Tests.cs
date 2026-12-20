using MosaicTalent.Services.DeveloperProjectService;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using MosaicTalent.Domains.Careers;
using Shouldly;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Reflection;
using System.Text.Json;
using Xunit;

namespace MosaicTalent.Tests.Services.DeveloperProjectService;

public class ProjectStarterTask_Tests
{
    [Fact]
    public void Requires_nonempty_reviewable_acceptance_tests()
    {
        var task = new ProjectStarterTaskDto { Title = "Repair filter", Description = "Reproduce the reset." };
        Validator.TryValidateObject(task, new ValidationContext(task), null, true).ShouldBeFalse();
        task.AcceptanceCriteria = "Restores the selected filter.";
        Validator.TryValidateObject(task, new ValidationContext(task), null, true).ShouldBeTrue();
    }

    [Fact]
    public void Parses_bounded_distinct_tasks_from_the_ai_response()
    {
        using var response = JsonDocument.Parse("""
            {"starterTasks":[
              {"title":"Restore filter","description":"Fix the reset","acceptanceCriteria":"Restores open","professionalRole":2},
              {"title":"restore filter","description":"Duplicate","acceptanceCriteria":"Duplicate"},
              {"title":"Missing acceptance tests","description":"Incomplete"},
              {"title":"Regression cases","description":"Check defaults","acceptanceCriteria":"Invalid values default to all","professionalRole":99}
            ]}
            """);
        var parser = typeof(DeveloperProjectAppService).GetMethod("ReadStarterTasks", BindingFlags.Static | BindingFlags.NonPublic);
        var tasks = (List<ProjectStarterTaskDto>)parser.Invoke(null, new object[] { response.RootElement });
        tasks.Count.ShouldBe(2);
        tasks[0].AcceptanceCriteria.ShouldBe("Restores open");
        tasks[0].ProfessionalRole.ShouldBe(CareerRole.SoftwareDeveloper);
        tasks[1].Title.ShouldBe("Regression cases");
        tasks[1].ProfessionalRole.ShouldBeNull();
    }
}
