using MosaicTalent.Domains.Projects;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Services.BuildJourneyService.DTO;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Services.WorkItemQualityService.DTO;

public class ReportDefectInput : WorkItemInput
{
    public Guid RequestId { get; set; }
    [Required, MaxLength(180)] public string Title { get; set; }
    [Required, MaxLength(2000)] public string ReproductionSteps { get; set; }
    [Required, MaxLength(2000)] public string ExpectedResult { get; set; }
    [Required, MaxLength(2000)] public string ActualResult { get; set; }
}

public class DefineAcceptanceTestInput : WorkItemInput
{
    public Guid RequestId { get; set; }
    [Required, MaxLength(140)] public string Title { get; set; }
    [Required, MaxLength(2000)] public string Steps { get; set; }
    [Required, MaxLength(2000)] public string ExpectedResult { get; set; }
}

public class MarkDefectReadyInput : WorkItemInput
{
    public Guid? ExpectedVersion { get; set; }
}

public class RecordTestRunInput : WorkItemInput
{
    public Guid RequestId { get; set; }
    public Guid? AcceptanceTestId { get; set; }
    public Guid? ExpectedVersion { get; set; }
    [Required, EnumDataType(typeof(WorkItemTestOutcome))] public WorkItemTestOutcome? Outcome { get; set; }
    [Required, MaxLength(2000)] public string ActualResult { get; set; }
    [MaxLength(2048)] public string EvidenceUrl { get; set; }
}

public class DefectDetailsDto
{
    public Guid AffectedWorkItemId { get; set; }
    public string AffectedTitle { get; set; }
    public Guid? ReportedByDeveloperId { get; set; }
    public WorkItemDefectState State { get; set; }
    public string ReproductionSteps { get; set; }
    public string ExpectedResult { get; set; }
    public string ActualResult { get; set; }
}

public class LinkedDefectDto
{
    public Guid Id { get; set; }
    public string Title { get; set; }
    public WorkItemDefectState State { get; set; }
}

public class AcceptanceTestDto
{
    public Guid Id { get; set; }
    public Guid AuthorDeveloperId { get; set; }
    public string Title { get; set; }
    public string Steps { get; set; }
    public string ExpectedResult { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class TestRunDto
{
    public Guid Id { get; set; }
    public Guid? AcceptanceTestId { get; set; }
    public Guid TesterDeveloperId { get; set; }
    public CareerRole? TesterProfessionalRole { get; set; }
    public Guid ProgressEntryId { get; set; }
    public WorkItemTestOutcome Outcome { get; set; }
    public bool IsSelfVerification { get; set; }
    public string ActualResult { get; set; }
    public string EvidenceUrl { get; set; }
    public DateTime ExecutedAtUtc { get; set; }
}

public class WorkItemQualityWorkspaceDto
{
    public Guid? Version { get; set; }
    public bool CanReportDefect { get; set; }
    public bool CanDefineTest { get; set; }
    public bool CanRunTests { get; set; }
    public bool CanMarkReady { get; set; }
    public bool CanRetest { get; set; }
    public DefectDetailsDto Defect { get; set; }
    public List<LinkedDefectDto> LinkedDefects { get; set; } = new();
    public List<AcceptanceTestDto> AcceptanceTests { get; set; } = new();
    public List<TestRunDto> TestRuns { get; set; } = new();
}
