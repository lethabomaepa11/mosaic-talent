using Abp.BackgroundJobs;
using Abp.Dependency;
using Abp.Domain.Repositories;
using Abp.Domain.Uow;
using Microsoft.Extensions.Configuration;
using MosaicTalent.Authorization.Users;
using MosaicTalent.MultiTenancy;
using System;
using System.Buffers.Binary;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;

namespace MosaicTalent.Authorization.Accounts;

public class EmailSignInDeliveryArgs
{
    public int TenantId { get; set; }
    public long UserId { get; set; }
    public Guid Nonce { get; set; }
}

public class EmailSignInDeliveryJob : AsyncBackgroundJob<EmailSignInDeliveryArgs>, ITransientDependency
{
    private readonly IRepository<EmailSignInChallenge, long> _challenges;
    private readonly IRepository<User, long> _users;
    private readonly IRepository<Tenant, int> _tenants;
    private readonly IUnitOfWorkManager _units;
    private readonly IEmailSignInSender _sender;
    private readonly IConfiguration _configuration;

    public EmailSignInDeliveryJob(IRepository<EmailSignInChallenge, long> challenges, IRepository<User, long> users,
        IRepository<Tenant, int> tenants, IUnitOfWorkManager units, IEmailSignInSender sender, IConfiguration configuration)
    {
        _challenges = challenges; _users = users; _tenants = tenants; _units = units;
        _sender = sender; _configuration = configuration;
    }

    [UnitOfWork]
    public override async Task ExecuteAsync(EmailSignInDeliveryArgs args)
    {
        using (_units.Current.SetTenantId(args.TenantId))
        {
            var challenge = await _challenges.FirstOrDefaultAsync(args.UserId);
            if (challenge?.CodeHash == null || challenge.Nonce != args.Nonce || challenge.ExpiresAtUtc <= DateTime.UtcNow) return;
            var user = await _users.FirstOrDefaultAsync(args.UserId);
            var tenant = await _tenants.FirstOrDefaultAsync(args.TenantId);
            if (tenant?.IsActive != true || user?.IsActive != true || user.TenantId != args.TenantId ||
                user.NormalizedEmailAddress != challenge.NormalizedEmail) return;
            var secret = _configuration["Authentication:JwtBearer:SecurityKey"];
            if (string.IsNullOrWhiteSpace(secret)) return;
            var code = EmailSignInCode.Derive(challenge, secret);
            if (EmailSignInCode.Hash(challenge, code, secret) != challenge.CodeHash) return;
            await _sender.SendCodeAsync(user.EmailAddress, code);
        }
    }
}

internal static class EmailSignInCode
{
    internal static string Derive(EmailSignInChallenge challenge, string secret)
    {
        var bytes = Digest(challenge, secret, "issue");
        return (BinaryPrimitives.ReadUInt32BigEndian(bytes) % 1_000_000).ToString("D6", CultureInfo.InvariantCulture);
    }

    internal static string Hash(EmailSignInChallenge challenge, string code, string secret) =>
        Convert.ToHexString(Digest(challenge, secret, $"verify:{code}"));

    private static byte[] Digest(EmailSignInChallenge challenge, string secret, string purpose) =>
        HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret),
            Encoding.UTF8.GetBytes($"email-sign-in:v1:{purpose}:{challenge.TenantId}:{challenge.Id}:{challenge.Nonce:N}"));
}
