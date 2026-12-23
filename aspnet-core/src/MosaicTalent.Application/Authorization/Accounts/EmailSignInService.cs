using Abp.Dependency;
using Abp.BackgroundJobs;
using Abp.Domain.Repositories;
using Abp.Domain.Uow;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MosaicTalent.Authorization.Users;
using MosaicTalent.MultiTenancy;
using System;
using System.Linq;
using System.Security.Cryptography;
using System.Threading.Tasks;
using System.Transactions;

namespace MosaicTalent.Authorization.Accounts;

public class EmailSignInService : ITransientDependency
{
    private readonly IRepository<EmailSignInChallenge, long> _challenges;
    private readonly IRepository<User, long> _users;
    private readonly IRepository<Tenant, int> _tenants;
    private readonly IUnitOfWorkManager _units;
    private readonly IBackgroundJobManager _jobs;
    private readonly IConfiguration _configuration;
    private readonly ILogger<EmailSignInService> _logger;

    public EmailSignInService(IRepository<EmailSignInChallenge, long> challenges,
        IRepository<User, long> users, IRepository<Tenant, int> tenants, IUnitOfWorkManager units,
        IBackgroundJobManager jobs, IConfiguration configuration, ILogger<EmailSignInService> logger)
    {
        _challenges = challenges; _users = users; _tenants = tenants; _units = units;
        _jobs = jobs; _configuration = configuration; _logger = logger;
    }

    [UnitOfWork(IsDisabled = true)]
    public virtual async Task RequestCodeAsync(int? tenantId, string email)
    {
        if (!tenantId.HasValue || string.IsNullOrWhiteSpace(email) || !Configured()) return;
        var normalized = email.Trim().ToUpperInvariant();
        try
        {
            using var unit = _units.Begin(TransactionScopeOption.RequiresNew);
            using (_units.Current.SetTenantId(tenantId))
            {
                var now = DateTime.UtcNow;
                var user = await FindEligibleUser(tenantId.Value, normalized, now);
                if (user == null) return;
                var challenge = await _challenges.FirstOrDefaultAsync(user.Id);
                if (challenge != null && (now - challenge.LastIssuedAtUtc < TimeSpan.FromMinutes(1) ||
                    (now - challenge.WindowStartedAtUtc < TimeSpan.FromHours(1) && challenge.IssuedInWindow >= 5)))
                    return;
                if (challenge == null)
                {
                    challenge = new EmailSignInChallenge { Id = user.Id, TenantId = tenantId.Value, WindowStartedAtUtc = now };
                    await _challenges.InsertAsync(challenge);
                }
                if (now - challenge.WindowStartedAtUtc >= TimeSpan.FromHours(1))
                {
                    challenge.WindowStartedAtUtc = now;
                    challenge.IssuedInWindow = 0;
                }
                challenge.NormalizedEmail = normalized;
                challenge.Nonce = Guid.NewGuid();
                var secret = _configuration["Authentication:JwtBearer:SecurityKey"];
                challenge.CodeHash = EmailSignInCode.Hash(challenge, EmailSignInCode.Derive(challenge, secret), secret);
                challenge.ExpiresAtUtc = now.AddMinutes(10);
                challenge.LastIssuedAtUtc = now;
                challenge.IssuedInWindow++;
                challenge.FailedAttempts = 0;
                challenge.Version = Guid.NewGuid();
                await _units.Current.SaveChangesAsync();
                await _jobs.EnqueueAsync<EmailSignInDeliveryJob, EmailSignInDeliveryArgs>(new EmailSignInDeliveryArgs
                    { TenantId = tenantId.Value, UserId = user.Id, Nonce = challenge.Nonce });
                await unit.CompleteAsync();
            }
        }
        catch (Exception exception) when (exception is DbUpdateException || exception is Abp.Domain.Uow.AbpDbConcurrencyException)
        {
            _logger.LogWarning("A concurrent email sign-in request was rejected.");
            return;
        }
    }

    [UnitOfWork(IsDisabled = true)]
    public virtual async Task<User> VerifyCodeAsync(int? tenantId, string email, string code)
    {
        if (!tenantId.HasValue || string.IsNullOrWhiteSpace(email) || code?.Length != 6 ||
            code.Any(character => character < '0' || character > '9') || !Configured()) return null;
        var normalized = email.Trim().ToUpperInvariant();
        try
        {
            using var unit = _units.Begin(TransactionScopeOption.RequiresNew);
            using (_units.Current.SetTenantId(tenantId))
            {
                var now = DateTime.UtcNow;
                var user = await FindEligibleUser(tenantId.Value, normalized, now);
                if (user == null) return null;
                var challenge = await _challenges.FirstOrDefaultAsync(user.Id);
                if (challenge?.CodeHash == null || challenge.NormalizedEmail != normalized ||
                    challenge.ExpiresAtUtc <= now || challenge.FailedAttempts >= 5) return null;
                var valid = CryptographicOperations.FixedTimeEquals(
                    Convert.FromHexString(challenge.CodeHash), Convert.FromHexString(EmailSignInCode.Hash(challenge, code,
                        _configuration["Authentication:JwtBearer:SecurityKey"])));
                challenge.Version = Guid.NewGuid();
                if (valid) challenge.CodeHash = null;
                else
                {
                    challenge.FailedAttempts++;
                    if (challenge.FailedAttempts >= 5) challenge.CodeHash = null;
                }
                await unit.CompleteAsync();
                return valid ? user : null;
            }
        }
        catch (Exception exception) when (exception is DbUpdateException || exception is Abp.Domain.Uow.AbpDbConcurrencyException)
        {
            _logger.LogWarning("A concurrent email code verification was rejected.");
            return null;
        }
    }

    private bool Configured() => !string.IsNullOrWhiteSpace(_configuration["Authentication:JwtBearer:SecurityKey"]);

    private async Task<User> FindEligibleUser(int tenantId, string normalizedEmail, DateTime now)
    {
        if (!await _tenants.GetAll().AnyAsync(tenant => tenant.Id == tenantId && tenant.IsActive)) return null;
        var candidates = await _users.GetAll().Where(user => user.TenantId == tenantId &&
            user.NormalizedEmailAddress == normalizedEmail).Take(2).ToListAsync();
        var candidate = candidates.Count == 1 ? candidates[0] : null;
        return candidate != null && candidate.IsActive && candidate.IsEmailConfirmed && !candidate.IsTwoFactorEnabled &&
            (!candidate.LockoutEndDateUtc.HasValue || candidate.LockoutEndDateUtc <= now) ? candidate : null;
    }

}
