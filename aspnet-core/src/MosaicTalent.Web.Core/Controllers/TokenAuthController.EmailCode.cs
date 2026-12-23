using Abp.Auditing;
using Abp.Authorization;
using Abp.UI;
using Microsoft.AspNetCore.Mvc;
using MosaicTalent.Authorization.Accounts;
using MosaicTalent.Models.TokenAuth;
using System.Security.Claims;
using System.Threading.Tasks;

namespace MosaicTalent.Controllers
{
    public partial class TokenAuthController
    {
        public EmailSignInService EmailSignIn { get; set; }

        [HttpPost, AbpAllowAnonymous, DisableAuditing]
        public async Task RequestEmailCode([FromBody] RequestEmailCodeModel input)
        {
            await EmailSignIn.RequestCodeAsync(AbpSession.TenantId, input.Email);
        }

        [HttpPost, AbpAllowAnonymous, DisableAuditing]
        public async Task<AuthenticateResultModel> VerifyEmailCode([FromBody] VerifyEmailCodeModel input)
        {
            var user = await EmailSignIn.VerifyCodeAsync(AbpSession.TenantId, input.Email, input.Code);
            if (user == null) throw new UserFriendlyException("The code is invalid or expired. Request a new code and try again.");
            var principal = await _userClaimsPrincipalFactory.CreateAsync(user);
            var identity = principal.Identity as ClaimsIdentity;
            if (identity == null) throw new UserFriendlyException("Unable to sign in. Request another code.");
            var accessToken = CreateAccessToken(CreateJwtClaims(identity));
            return new AuthenticateResultModel
            {
                AccessToken = accessToken,
                EncryptedAccessToken = GetEncryptedAccessToken(accessToken),
                ExpireInSeconds = (int)_configuration.Expiration.TotalSeconds,
                UserId = user.Id,
            };
        }
    }
}
