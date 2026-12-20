using Abp.UI;
using Castle.MicroKernel.Registration;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Authorization.Users;
using MosaicTalent.Domains.Careers;
using MosaicTalent.Domains.Developers;
using MosaicTalent.Domains.Projects;
using MosaicTalent.Services.DeveloperProjectService;
using MosaicTalent.Services.DeveloperProjectService.DTO;
using NSubstitute;
using Shouldly;
using System;
using System.Linq;
using System.Net.Http;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.DeveloperProjectService;

public class ProjectAdmission_Tests : MosaicTalentTestBase
{
    [Fact]
    public async Task Approval_required_project_keeps_requests_pending_until_an_authorized_lead_approves()
    {
        LocalIocManager.IocContainer.Register(
            Component.For<IConfiguration>().Instance(new ConfigurationBuilder().Build()),
            Component.For<IHttpClientFactory>().Instance(Substitute.For<IHttpClientFactory>()));
        var ownerUserId = AbpSession.UserId.Value;
        var ownerId = Guid.NewGuid();
        var applicantId = Guid.NewGuid();
        var ordinaryId = Guid.NewGuid();
        const long applicantUserId = 987654;
        const long ordinaryUserId = 987655;
        await UsingDbContextAsync(async db =>
        {
            db.Developers.AddRange(new Developer { Id = ownerId, UserId = ownerUserId },
                new Developer { Id = applicantId, UserId = applicantUserId }, new Developer { Id = ordinaryId, UserId = ordinaryUserId });
            var user = new User { Id = applicantUserId, TenantId = 1, UserName = "applicant", Name = "QA", Surname = "Applicant", EmailAddress = "applicant@example.test", Password = "test-only", IsActive = true };
            user.SetNormalizedNames();
            db.Users.Add(user);
            await db.SaveChangesAsync();
        });
        var service = Resolve<IDeveloperProjectAppService>();
        var project = await service.CreateProject(new CreateDeveloperProjectInput
        {
            Title = "Inventory", Description = "Plan and test", ProblemStatement = "Discrepancies",
            AdmissionPolicy = ProjectAdmissionPolicy.ApprovalRequired, ProfessionalRole = CareerRole.BusinessAnalyst,
            RolePlan = new ProjectRolePlanDto { BusinessAnalyst = 1, SoftwareDeveloper = 1, QualityAssurance = 1 }
        });
        project.IsPublic.ShouldBeTrue();
        project.AdmissionPolicy.ShouldBe(ProjectAdmissionPolicy.ApprovalRequired);
        await UsingDbContextAsync(async db =>
        {
            db.ProjectMembers.Add(new ProjectMember { Id = Guid.NewGuid(), TenantId = 1, ProjectId = project.Id, DeveloperId = ordinaryId, ProfessionalRole = CareerRole.SoftwareDeveloper, Role = MemberRole.Member });
            await db.SaveChangesAsync();
        });
        var join = new JoinDeveloperProjectInput { ProjectId = project.Id, ProfessionalRole = CareerRole.QualityAssurance, ConfirmHighWorkload = true };
        AbpSession.UserId = applicantUserId;
        try
        {
            await Should.ThrowAsync<UserFriendlyException>(() => service.JoinProject(join));
            var first = await service.RequestJoin(join);
            first.Status.ShouldBe(ProjectJoinRequestStatus.Pending);
            (await service.RequestJoin(join)).Id.ShouldBe(first.Id);
            (await service.GetMyProjects()).ShouldBeEmpty();
            (await service.GetProject(new GetDeveloperProjectInput { ProjectId = project.Id })).MyJoinRequest.Id.ShouldBe(first.Id);
            AbpSession.UserId = ownerUserId;
            var declined = await service.ReviewJoinRequest(new ReviewJoinRequestInput { ProjectId = project.Id, RequestId = first.Id, Approve = false, Reason = "Please revisit the brief." });
            declined.Status.ShouldBe(ProjectJoinRequestStatus.Declined);
            AbpSession.UserId = applicantUserId;
            (await service.GetMyJoinRequests()).Single().DecisionReason.ShouldBe("Please revisit the brief.");
            (await service.RequestJoin(join)).Id.ShouldBe(first.Id);
            var withdrew = await service.WithdrawJoinRequest(new WithdrawJoinRequestInput { ProjectId = project.Id, RequestId = first.Id });
            withdrew.Status.ShouldBe(ProjectJoinRequestStatus.Withdrawn);
            var pending = await service.RequestJoin(join);
            var decision = new ReviewJoinRequestInput { ProjectId = project.Id, RequestId = pending.Id, Approve = true };
            AbpSession.UserId = ordinaryUserId;
            await Should.ThrowAsync<UserFriendlyException>(() => service.ReviewJoinRequest(decision));
            AbpSession.UserId = ownerUserId;
            (await service.GetJoinRequests(new GetDeveloperProjectInput { ProjectId = project.Id })).Single().Status.ShouldBe(ProjectJoinRequestStatus.Pending);
            (await service.ReviewJoinRequest(decision)).Status.ShouldBe(ProjectJoinRequestStatus.Approved);
            await Should.ThrowAsync<UserFriendlyException>(() => service.ReviewJoinRequest(decision));
            AbpSession.UserId = applicantUserId;
            var joined = (await service.GetMyProjects()).Single();
            joined.Members.Single(member => member.Id == applicantId).ProfessionalRole.ShouldBe(CareerRole.QualityAssurance);
            (await service.GetMyJoinRequests()).Single().Status.ShouldBe(ProjectJoinRequestStatus.Approved);
            await service.LeaveProject(new LeaveProjectInput { ProjectId = project.Id, Reason = "Returning after exams." });
            (await service.RequestJoin(join)).Status.ShouldBe(ProjectJoinRequestStatus.Pending);
            AbpSession.UserId = ownerUserId;
            (await service.ReviewJoinRequest(decision)).Status.ShouldBe(ProjectJoinRequestStatus.Approved);
            AbpSession.UserId = applicantUserId;
            (await service.GetMyProjects()).Single().Members.Count(member => member.Id == applicantId).ShouldBe(1);
        }
        finally { AbpSession.UserId = ownerUserId; }
    }
}
