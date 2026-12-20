using Abp.UI;
using Microsoft.EntityFrameworkCore;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace MosaicTalent.Services.DeveloperProjectService;

public partial class DeveloperProjectAppService
{
    private static ProjectAdmissionPolicy EffectiveAdmissionPolicy(Project project) => project.AdmissionPolicy ??
        (project.IsPublic ? ProjectAdmissionPolicy.Automatic : ProjectAdmissionPolicy.InvitationOnly);

    private static ProjectJoinRequestDto MapJoinRequest(ProjectJoinRequest request, string title, string applicantName = null) => new()
    {
        Id = request.Id, ProjectId = request.ProjectId, ProjectTitle = title, DeveloperId = request.DeveloperId,
        ApplicantName = applicantName, ProfessionalRole = request.ProfessionalRole, Status = request.Status,
        RequestedAtUtc = request.RequestedAtUtc, DecisionReason = request.DecisionReason,
    };

    private async Task<Project> RequireAdmissionLead(Guid projectId, Guid developerId)
    {
        var project = await EnsureProjectMember(projectId, developerId);
        if (project.OwnerDeveloperId != developerId && !await _projectMemberRepository.GetAll().AnyAsync(member =>
                member.ProjectId == projectId && member.DeveloperId == developerId && member.Role == MemberRole.Lead))
            throw new UserFriendlyException("Only project owners and leads can manage join requests.");
        return project;
    }

    private async Task ValidateAdmissionCapacity(Project project, Guid developerId)
    {
        if (project.Status != ProjectStatus.Open || !project.IsPublic || EffectiveAdmissionPolicy(project) != ProjectAdmissionPolicy.ApprovalRequired)
            throw new UserFriendlyException("This project is no longer accepting join requests.");
        var members = _projectMemberRepository.GetAll().Where(member => member.ProjectId == project.Id);
        if (await members.AnyAsync(member => member.DeveloperId == developerId))
            throw new UserFriendlyException("You are already a member of this project.");
        if (project.MaxMembers.HasValue && await members.CountAsync() >= project.MaxMembers.Value)
            throw new UserFriendlyException("Project is already full.");
    }

    public async Task<ProjectJoinRequestDto> RequestJoin(JoinDeveloperProjectInput input)
    {
        var applicant = await GetCurrentDeveloper();
        var project = await _projectRepository.FirstOrDefaultAsync(input.ProjectId)
            ?? throw new UserFriendlyException("Project not found.");
        await ValidateAdmissionCapacity(project, applicant.Id);
        var role = await ValidateProfessionalRoleCapacity(project, input.ProfessionalRole);
        var warning = await BuildJoinLoadWarning(applicant.Id, project);
        if (warning.ShouldWarn && !input.ConfirmHighWorkload)
            throw new UserFriendlyException(warning.Message);

        var request = await _joinRequests.GetAll().FirstOrDefaultAsync(item => item.ProjectId == project.Id && item.DeveloperId == applicant.Id);
        if (request?.Status == ProjectJoinRequestStatus.Pending)
        {
            if (request.ProfessionalRole != role) throw new UserFriendlyException("Withdraw your pending request before choosing a different role.");
            return MapJoinRequest(request, project.Title);
        }
        // The same project concurrency token coordinates new requests and admission changes.
        project.RoleRosterVersion += 1;
        await _projectRepository.UpdateAsync(project);
        var isNew = request == null;
        request ??= new ProjectJoinRequest { TenantId = project.TenantId, ProjectId = project.Id, DeveloperId = applicant.Id };
        request.ProfessionalRole = role;
        request.ConfirmedWorkloadScore = input.ConfirmHighWorkload ? warning.ProposedWorkloadScore : null;
        request.Status = ProjectJoinRequestStatus.Pending;
        request.RequestedAtUtc = DateTime.UtcNow;
        request.DecidedAtUtc = null;
        request.DecidedByDeveloperId = null;
        request.DecisionReason = null;
        if (isNew) await _joinRequests.InsertAsync(request);
        else await _joinRequests.UpdateAsync(request);
        await CurrentUnitOfWork.SaveChangesAsync();
        var leaders = await _projectMemberRepository.GetAll().Where(member => member.ProjectId == project.Id && member.Role == MemberRole.Lead)
            .Select(member => member.DeveloperId).ToListAsync();
        leaders.Add(project.OwnerDeveloperId);
        var userIds = await _developerRepository.GetAll().Where(developer => leaders.Contains(developer.Id)).Select(developer => developer.UserId).ToListAsync();
        await NotifyAdmission(project, userIds, "MosaicTalent.ProjectJoinRequestReceived", $"A member requested to join {project.Title}.");
        return MapJoinRequest(request, project.Title);
    }

    public async Task<List<ProjectJoinRequestDto>> GetJoinRequests(GetDeveloperProjectInput input)
    {
        var actor = await GetCurrentDeveloper();
        var project = await RequireAdmissionLead(input.ProjectId, actor.Id);
        var requests = await _joinRequests.GetAll().Where(item => item.ProjectId == project.Id).OrderByDescending(item => item.RequestedAtUtc).ToListAsync();
        var ids = requests.Select(request => request.DeveloperId).ToList();
        var names = await (from developer in _developerRepository.GetAll()
                           join user in _userRepository.GetAll() on developer.UserId equals user.Id
                           where ids.Contains(developer.Id)
                           select new { developer.Id, user.Name, user.Surname, user.UserName }).ToListAsync();
        return requests.Select(request =>
        {
            var applicant = names.FirstOrDefault(name => name.Id == request.DeveloperId);
            var displayName = applicant == null ? "Member" : $"{applicant.Name} {applicant.Surname}".Trim();
            return MapJoinRequest(request, project.Title, string.IsNullOrWhiteSpace(displayName) ? applicant?.UserName : displayName);
        }).ToList();
    }

    public async Task<List<ProjectJoinRequestDto>> GetMyJoinRequests()
    {
        var applicant = await GetCurrentDeveloper();
        var requests = await (from request in _joinRequests.GetAll()
                              join project in _projectRepository.GetAll() on request.ProjectId equals project.Id
                              where request.DeveloperId == applicant.Id
                              orderby request.RequestedAtUtc descending
                              select new { Request = request, project.Title }).ToListAsync();
        return requests.Select(item => MapJoinRequest(item.Request, item.Title)).ToList();
    }

    public async Task<ProjectJoinRequestDto> ReviewJoinRequest(ReviewJoinRequestInput input)
    {
        var actor = await GetCurrentDeveloper();
        var project = await RequireAdmissionLead(input.ProjectId, actor.Id);
        var request = await FindPendingJoinRequest(input.ProjectId, input.RequestId);
        var applicant = await _developerRepository.FirstOrDefaultAsync(request.DeveloperId)
            ?? throw new UserFriendlyException("Applicant not found.");
        if (input.Approve)
        {
            var applicantUser = await _userRepository.FirstOrDefaultAsync(applicant.UserId);
            if (applicantUser == null || !applicantUser.IsActive)
                throw new UserFriendlyException("Applicant account is no longer active.");
            await ValidateAdmissionCapacity(project, applicant.Id);
            var warning = await BuildJoinLoadWarning(applicant.Id, project);
            if (warning.ShouldWarn && (request.ConfirmedWorkloadScore ?? -1) < warning.ProposedWorkloadScore)
                throw new UserFriendlyException("The applicant's workload changed. They must withdraw and submit a new request.");
            var role = await ReserveProfessionalRole(project, request.ProfessionalRole);
            await AddProfessionalMembership(project, applicant.Id, role);
            var invites = await _projectTeamInviteRepository.GetAll().Where(item => item.ProjectId == project.Id && item.DeveloperId == applicant.Id && item.Status == ProjectTeamInviteStatus.Pending).ToListAsync();
            foreach (var item in invites)
            {
                item.Status = ProjectTeamInviteStatus.Accepted;
                item.RespondedAtUtc = DateTime.UtcNow;
                item.ResponseReason = "Accepted through the approved join request.";
            }
        }
        request.Status = input.Approve ? ProjectJoinRequestStatus.Approved : ProjectJoinRequestStatus.Declined;
        request.DecidedByDeveloperId = actor.Id;
        request.DecidedAtUtc = DateTime.UtcNow;
        request.DecisionReason = input.Reason?.Trim();
        await _joinRequests.UpdateAsync(request);
        await CurrentUnitOfWork.SaveChangesAsync();
        if (input.Approve)
        {
            var meetingIds = await _projectMeetingRepository.GetAll().Where(meeting => meeting.ProjectId == project.Id).Select(meeting => meeting.Id).ToListAsync();
            await EnsureReminderPreferenceRows(project.Id, meetingIds);
        }
        await NotifyAdmission(project, new[] { applicant.UserId }, "MosaicTalent.ProjectJoinRequestDecided", $"Your join request for {project.Title} was {(input.Approve ? "approved" : "declined")}.");
        return MapJoinRequest(request, project.Title);
    }

    public async Task<ProjectJoinRequestDto> WithdrawJoinRequest(WithdrawJoinRequestInput input)
    {
        var applicant = await GetCurrentDeveloper();
        var request = await FindPendingJoinRequest(input.ProjectId, input.RequestId);
        if (request.DeveloperId != applicant.Id) throw new UserFriendlyException("You can only withdraw your own join request.");
        var project = await _projectRepository.GetAsync(input.ProjectId);
        request.Status = ProjectJoinRequestStatus.Withdrawn;
        request.DecidedAtUtc = DateTime.UtcNow;
        await CurrentUnitOfWork.SaveChangesAsync();
        return MapJoinRequest(request, project.Title);
    }

    public async Task<DeveloperProjectDto> SetAdmissionPolicy(SetAdmissionPolicyInput input)
    {
        var actor = await GetCurrentDeveloper();
        var project = await RequireAdmissionLead(input.ProjectId, actor.Id);
        if (project.Status == ProjectStatus.Complete || !Enum.IsDefined(input.AdmissionPolicy))
            throw new UserFriendlyException("Choose a valid admission policy for an active project.");
        if (project.Type == ProjectType.Personal && input.AdmissionPolicy != ProjectAdmissionPolicy.InvitationOnly)
            throw new UserFriendlyException("Solo projects are invitation only.");
        project.AdmissionPolicy = input.AdmissionPolicy;
        project.IsPublic = input.AdmissionPolicy != ProjectAdmissionPolicy.InvitationOnly;
        project.RoleRosterVersion += 1;
        await _projectRepository.UpdateAsync(project);
        await CurrentUnitOfWork.SaveChangesAsync();
        return (await MapProjects(new List<Project> { project })).Single();
    }

    private async Task<ProjectJoinRequest> FindPendingJoinRequest(Guid projectId, Guid requestId) =>
        await _joinRequests.GetAll().FirstOrDefaultAsync(item => item.ProjectId == projectId && item.Id == requestId && item.Status == ProjectJoinRequestStatus.Pending)
        ?? throw new UserFriendlyException("This request is no longer pending.");

    private async Task ResolvePendingRequestAfterAdmission(Guid projectId, Guid developerId, CareerRole role)
    {
        var request = await _joinRequests.GetAll().FirstOrDefaultAsync(item => item.ProjectId == projectId && item.DeveloperId == developerId && item.Status == ProjectJoinRequestStatus.Pending);
        if (request == null) return;
        request.Status = ProjectJoinRequestStatus.Approved;
        request.ProfessionalRole = role;
        request.DecidedAtUtc = DateTime.UtcNow;
        request.DecisionReason = "Membership was accepted directly.";
    }

    private async Task NotifyAdmission(Project project, IEnumerable<long> userIds, string notification, string message)
    {
        try { await _notificationEventDispatcher.NotifyUsersAsync(project.TenantId, userIds, notification, message, url: $"/app/build/{project.Id}?tab=team"); }
        catch (Exception error) { Logger.Warn("Join request saved; notification delivery failed.", error); }
    }
}
