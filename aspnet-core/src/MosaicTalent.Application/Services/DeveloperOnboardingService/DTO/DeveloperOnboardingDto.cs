using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Careers;
using System.Collections.Generic;

namespace MosaicTalent.Services.DeveloperOnboardingService.DTO;

public class DeveloperOnboardingDto
{
    public long UserId { get; set; }
    public CareerRole CareerAspiration { get; set; }
    public CollaborationIntent CollaborationIntent { get; set; }
    public int? WeeklyHours { get; set; }
    public string TimeZone { get; set; }
    public string FullName { get; set; }
    public string EmailAddress { get; set; }
    public bool HasCompletedOnboarding { get; set; }
    public int OnboardingStep { get; set; }
    public string GithubUsername { get; set; }
    public string AvatarUrl { get; set; }
    public int? YearsOfExperience { get; set; }
    public int? YearOfStudy { get; set; }
    public StudyLevel StudyLevel { get; set; }
    public string Bio { get; set; }
    public string Location { get; set; }
    public double TeamworkRating { get; set; }
    public List<string> Skills { get; set; } = new();
    public List<string> Goals { get; set; } = new();
}
