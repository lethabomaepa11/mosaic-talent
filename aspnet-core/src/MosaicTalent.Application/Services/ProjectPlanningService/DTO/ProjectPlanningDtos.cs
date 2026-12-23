using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Services.ProjectPlanningService.DTO;

public class AskPlanningQuestionInput
{
    public Guid ProjectId { get; set; }
    [Required, MaxLength(2000)] public string Question { get; set; }
}

public class AnswerPlanningQuestionInput
{
    public Guid ProjectId { get; set; }
    public Guid QuestionId { get; set; }
    public Guid ExpectedVersion { get; set; }
    [Required, MaxLength(2000)] public string Answer { get; set; }
}

public class PlanningRevisionContent
{
    [Required, MaxLength(140)] public string Title { get; set; }
    [Required, MaxLength(3000)] public string Requirements { get; set; }
    [MaxLength(3000)] public string Assumptions { get; set; }
    [MaxLength(3000)] public string DomainModel { get; set; }
    [MaxLength(3000)] public string ArchitectureDecisions { get; set; }
    [Required, MaxLength(3000)] public string AcceptanceTests { get; set; }
    [MaxLength(2048)] public string ArtifactUrl { get; set; }
    [Required, MaxLength(2000)] public string SelfReview { get; set; }
}

public class SubmitPlanningRevisionInput : PlanningRevisionContent
{
    public Guid ProjectId { get; set; }
    public Guid RequestId { get; set; }
    public Guid? PreviousRevisionId { get; set; }
    public Guid? SourceAiMessageId { get; set; }
}

public class PlanningQuestionDto
{
    public Guid Id { get; set; }
    public Guid AskedByDeveloperId { get; set; }
    public string Question { get; set; }
    public string Answer { get; set; }
    public Guid? AnsweredByDeveloperId { get; set; }
    public DateTime? AnsweredAtUtc { get; set; }
    public DateTime CreatedAt { get; set; }
    public Guid Version { get; set; }
}

public class PlanningRevisionDto : PlanningRevisionContent
{
    public Guid Id { get; set; }
    public Guid PlanId { get; set; }
    public int RevisionNumber { get; set; }
    public Guid? PreviousRevisionId { get; set; }
    public Guid AuthorDeveloperId { get; set; }
    public Guid ProgressEntryId { get; set; }
    public Guid? SourceAiMessageId { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class PlanningWorkspaceDto
{
    public bool CanContribute { get; set; }
    public bool AiBusinessAnalystAvailable { get; set; }
    public List<PlanningAiMessageDto> AiMessages { get; set; } = new();
    public List<PlanningQuestionDto> Questions { get; set; } = new();
    public List<PlanningRevisionDto> Revisions { get; set; } = new();
}

public class AskPlanningAiInput : AskPlanningQuestionInput
{
    public Guid RequestId { get; set; }
}

public class PlanningAiMessageDto
{
    public Guid Id { get; set; }
    public string Question { get; set; }
    public string Reply { get; set; }
    public string ProposedRequirements { get; set; }
    public string ProposedAcceptanceTests { get; set; }
    public string Provider { get; set; }
    public bool Failed { get; set; }
    public DateTime CreatedAt { get; set; }
}
