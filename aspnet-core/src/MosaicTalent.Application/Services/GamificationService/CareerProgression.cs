using MosaicTalent.Services.GamificationService.DTO;
using System.Collections.Generic;
using System.Linq;

namespace MosaicTalent.Services.GamificationService;

public static class CareerProgression
{
    public static CareerProgressionDto Evaluate(int points, int projects, int reviews, int positiveProjects, int ledProjects)
    {
        CareerRequirementDto Requirement(string label, int current, int target) => new()
        {
            Label = label, Current = current, Target = target,
        };

        CareerMilestoneDto Stage(string code, string name, string responsibility, string action,
            int pointTarget, int projectTarget, int reviewTarget, int positiveTarget, int leadTarget)
        {
            var requirements = new List<CareerRequirementDto>
            {
                Requirement("Reward points", points, pointTarget),
                Requirement("Completed projects", projects, projectTarget),
                Requirement("Different teammates reviewed on projects", reviews, reviewTarget),
                Requirement("Projects with positive completed feedback (8/10+)", positiveProjects, positiveTarget),
                Requirement("Projects completed as lead", ledProjects, leadTarget),
            }.Where(requirement => requirement.Target > 0).ToList();
            var nextAction = ledProjects < leadTarget ? "Take responsibility for a project as its lead and complete delivery."
                : positiveProjects < positiveTarget ? "Deliver a project, request detailed peer feedback, and improve the next deliverable using that feedback."
                : projects < projectTarget ? "Complete another project and record the outcome with your team."
                : reviews < reviewTarget ? "Give thoughtful completed reviews to different teammates on projects."
                : points < pointTarget ? "Keep earning points through completed projects and reviews."
                : action;
            return new CareerMilestoneDto
            {
                Code = code, Name = name, Responsibility = responsibility, NextAction = nextAction,
                Requirements = requirements, Earned = requirements.All(requirement => requirement.Current >= requirement.Target),
            };
        }

        var milestones = new List<CareerMilestoneDto>
        {
            Stage("trainee", "Trainee", "Learn how a team works and take your first task.", "Join a project and complete the onboarding checklist.", 0, 0, 0, 0, 0),
            Stage("junior", "Junior", "Deliver defined tasks with team guidance.", "Finish a project and ask for feedback.", 100, 1, 0, 0, 0),
            Stage("intermediate", "Intermediate", "Own a deliverable and review teammates' work.", "Complete peer reviews and improve your deliverables using feedback.", 250, 2, 2, 1, 0),
            Stage("senior", "Senior", "Make defensible decisions and guide teammates.", "Own a complex scenario and earn strong feedback across projects.", 500, 3, 4, 2, 0),
            Stage("lead", "Lead", "Coordinate delivery and support a multidisciplinary team.", "Complete a project as its lead and collect feedback.", 750, 4, 6, 3, 1),
            Stage("mentor", "Mentor", "Guide new members and give evidence-based feedback.", "Build a consistent record of leading completed projects and reviewing teammates.", 1000, 5, 8, 4, 2),
        };
        return new CareerProgressionDto
        {
            CurrentStage = milestones.Last(milestone => milestone.Earned).Code,
            NextStage = milestones.FirstOrDefault(milestone => !milestone.Earned)?.Code,
            MentorEligible = milestones.Last().Earned,
            Milestones = milestones,
        };
    }
}
