using Abp.UI;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Services.BuildJourneyService.DTO;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;

namespace MosaicTalent.Services.BuildJourneyService;

internal static class IndustryScenarioPolicy
{
    internal static readonly string[] SupportedRoleSlots =
        { "Business Analyst", "Software Developer", "QA Tester" };

    private static readonly Dictionary<string, CareerRole> SupportedRoles =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["BusinessAnalyst"] = CareerRole.BusinessAnalyst,
            ["SoftwareDeveloper"] = CareerRole.SoftwareDeveloper,
            ["QualityAssurance"] = CareerRole.QualityAssurance
        };

    internal static bool TryParseRole(string roleName, out CareerRole role) =>
        SupportedRoles.TryGetValue(roleName?.Trim() ?? string.Empty, out role);

    internal static IndustryScenarioDto ValidateAndNormalize(
        IndustryScenarioDto scenario,
        string expectedKey = null)
    {
        if (scenario == null ||
            string.IsNullOrWhiteSpace(scenario.Key) ||
            !scenario.Key.StartsWith("ai-", StringComparison.Ordinal) ||
            scenario.Key.Length > 80 ||
            (expectedKey != null && !string.Equals(scenario.Key, expectedKey, StringComparison.Ordinal)) ||
            string.IsNullOrWhiteSpace(scenario.Title) ||
            scenario.Title.Trim().Length is < 8 or > 160 ||
            string.IsNullOrWhiteSpace(scenario.Brief) ||
            scenario.Brief.Trim().Length is < 50 or > 2000 ||
            !IsValidTextList(scenario.StakeholderFacts, 3, 6, 400) ||
            !IsValidTextList(scenario.ExpectedOutcomes, 3, 5, 400) ||
            scenario.RoleSlots == null ||
            !new HashSet<string>(scenario.RoleSlots.Select(role => role?.Trim()), StringComparer.OrdinalIgnoreCase)
                .SetEquals(SupportedRoleSlots) ||
            scenario.StarterTasks == null ||
            scenario.StarterTasks.Count != 3)
        {
            throw new UserFriendlyException("The generated industry scenario is invalid. Generate a new scenario and try again.");
        }

        var normalizedTasks = new List<ProjectStarterTaskDto>();
        var taskRoles = new HashSet<CareerRole>();
        foreach (var task in scenario.StarterTasks)
        {
            if (task == null ||
                string.IsNullOrWhiteSpace(task.Title) || task.Title.Trim().Length > 160 ||
                string.IsNullOrWhiteSpace(task.Description) || task.Description.Trim().Length > 2000 ||
                string.IsNullOrWhiteSpace(task.AcceptanceCriteria) || task.AcceptanceCriteria.Trim().Length > 2000 ||
                !task.ProfessionalRole.HasValue ||
                !Enum.IsDefined(task.ProfessionalRole.Value) ||
                task.ProfessionalRole.Value == CareerRole.OpenToAnything ||
                !taskRoles.Add(task.ProfessionalRole.Value))
            {
                throw new UserFriendlyException("The generated industry scenario has invalid starter tasks. Generate a new scenario and try again.");
            }

            normalizedTasks.Add(new ProjectStarterTaskDto
            {
                Title = task.Title.Trim(),
                Description = task.Description.Trim(),
                AcceptanceCriteria = task.AcceptanceCriteria.Trim(),
                ProfessionalRole = task.ProfessionalRole
            });
        }

        if (taskRoles.Count != SupportedRoleSlots.Length)
        {
            throw new UserFriendlyException("The generated industry scenario must include one starter task for each supported role.");
        }

        return new IndustryScenarioDto
        {
            Key = scenario.Key.Trim(),
            Title = scenario.Title.Trim(),
            Brief = scenario.Brief.Trim(),
            StakeholderFacts = scenario.StakeholderFacts.Select(value => value.Trim()).ToList(),
            ExpectedOutcomes = scenario.ExpectedOutcomes.Select(value => value.Trim()).ToList(),
            RoleSlots = SupportedRoleSlots.ToList(),
            StarterTasks = normalizedTasks
        };
    }

    private static bool IsValidTextList(
        List<string> values,
        int minimumCount,
        int maximumCount,
        int maximumLength) =>
        values != null &&
        values.Count >= minimumCount &&
        values.Count <= maximumCount &&
        values.All(value => !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= maximumLength);
}

internal static class IndustryScenarioJson
{
    internal static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);
}
