using Abp.BackgroundJobs;
using Castle.MicroKernel.Registration;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Authorization.Accounts;
using MosaicTalent.Authorization.Users;
using NSubstitute;
using Shouldly;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Authentication;

public class EmailSignInService_Tests : MosaicTalentTestBase
{
    [Fact]
    public async Task Codes_are_delivered_once_tenant_bound_expiring_and_attempt_limited()
    {
        var email = "otp-user@example.test";
        const int tenant = 1;
        var user = new User
        {
            TenantId = tenant, UserName = "otp-user", EmailAddress = email, Name = "Email", Surname = "Tester",
            Password = "unused-test-password-hash", IsActive = true, IsEmailConfirmed = true
        };
        user.SetNormalizedNames();
        await UsingDbContextAsync(async db =>
        {
            db.Users.Add(user);
            await db.SaveChangesAsync();
        });

        var jobs = Substitute.For<IBackgroundJobManager>();
        var deliveries = new List<EmailSignInDeliveryArgs>();
        jobs.EnqueueAsync<EmailSignInDeliveryJob, EmailSignInDeliveryArgs>(Arg.Any<EmailSignInDeliveryArgs>(),
            Arg.Any<BackgroundJobPriority>(), Arg.Any<TimeSpan?>())
            .Returns(call => { deliveries.Add(call.Arg<EmailSignInDeliveryArgs>()); return Task.FromResult("job"); });
        var sender = Substitute.For<IEmailSignInSender>();
        var deliveredCode = "";
        sender.SendCodeAsync(Arg.Any<string>(), Arg.Any<string>())
            .Returns(call => { deliveredCode = call.ArgAt<string>(1); return Task.CompletedTask; });
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string>
            { ["Authentication:JwtBearer:SecurityKey"] = "test-only-email-sign-in-key-123456789" }).Build();
        LocalIocManager.IocContainer.Register(Component.For<IConfiguration>().Instance(config).IsDefault(),
            Component.For<IBackgroundJobManager>().Instance(jobs).IsDefault(), Component.For<IEmailSignInSender>().Instance(sender).IsDefault());
        var service = Resolve<EmailSignInService>();
        var job = Resolve<EmailSignInDeliveryJob>();

        await service.RequestCodeAsync(tenant, "unknown@example.test");
        await service.RequestCodeAsync(null, email);
        deliveries.ShouldBeEmpty();
        await service.RequestCodeAsync(tenant, email.ToUpperInvariant());
        await service.RequestCodeAsync(tenant, email);
        deliveries.ShouldHaveSingleItem();
        await job.ExecuteAsync(deliveries[0]);
        deliveredCode.Length.ShouldBe(6);
        await sender.Received(1).SendCodeAsync(email, deliveredCode);
        var hash = await UsingDbContextAsync(async db => (await db.EmailSignInChallenges.SingleAsync()).CodeHash);
        hash.ShouldNotBe(deliveredCode);
        hash.Length.ShouldBe(64);
        (await service.VerifyCodeAsync(null, email, deliveredCode)).ShouldBeNull();
        (await service.VerifyCodeAsync(tenant + 1, email, deliveredCode)).ShouldBeNull();
        (await service.VerifyCodeAsync(tenant, email, deliveredCode)).Id.ShouldBe(user.Id);
        (await service.VerifyCodeAsync(tenant, email, deliveredCode)).ShouldBeNull();

        await MakeResendAvailable();
        await service.RequestCodeAsync(tenant, email);
        deliveries.Count.ShouldBe(2);
        await job.ExecuteAsync(deliveries[0]); // Stale jobs cannot deliver replaced challenges.
        await sender.Received(1).SendCodeAsync(Arg.Any<string>(), Arg.Any<string>());
        await job.ExecuteAsync(deliveries[1]);
        var wrong = deliveredCode == "000000" ? "000001" : "000000";
        for (var attempt = 0; attempt < 5; attempt++)
            (await service.VerifyCodeAsync(tenant, email, wrong)).ShouldBeNull();
        (await service.VerifyCodeAsync(tenant, email, deliveredCode)).ShouldBeNull();

        await MakeResendAvailable();
        await service.RequestCodeAsync(tenant, email);
        await job.ExecuteAsync(deliveries[2]);
        await UsingDbContextAsync(async db =>
        {
            var challenge = await db.EmailSignInChallenges.SingleAsync();
            challenge.ExpiresAtUtc = DateTime.UtcNow.AddSeconds(-1);
        });
        (await service.VerifyCodeAsync(tenant, email, deliveredCode)).ShouldBeNull();
        await MakeResendAvailable();
        await UsingDbContextAsync(async db => { (await db.Users.SingleAsync(item => item.Id == user.Id)).IsActive = false; });
        await service.RequestCodeAsync(tenant, email);
        deliveries.Count.ShouldBe(3);
    }

    private Task MakeResendAvailable() => UsingDbContextAsync(async db =>
    {
        var challenge = await db.EmailSignInChallenges.SingleAsync();
        challenge.LastIssuedAtUtc = DateTime.UtcNow.AddMinutes(-2);
    });
}
