using Abp.Domain.Entities;
using System;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Authorization.Users;

public class EmailSignInChallenge : Entity<long>, IMustHaveTenant
{
    public int TenantId { get; set; }
    [MaxLength(256)] public string NormalizedEmail { get; set; }
    public Guid Nonce { get; set; }
    [MaxLength(64)] public string CodeHash { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public DateTime LastIssuedAtUtc { get; set; }
    public DateTime WindowStartedAtUtc { get; set; }
    public int IssuedInWindow { get; set; }
    public int FailedAttempts { get; set; }
    [ConcurrencyCheck] public Guid Version { get; set; }
}
