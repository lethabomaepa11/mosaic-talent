using Abp.Auditing;
using System.ComponentModel.DataAnnotations;

namespace MosaicTalent.Models.TokenAuth
{
    public class RequestEmailCodeModel
    {
        [Required, EmailAddress, MaxLength(256)]
        public string Email { get; set; }
    }

    public class VerifyEmailCodeModel : RequestEmailCodeModel
    {
        [Required, RegularExpression("^[0-9]{6}$"), DisableAuditing]
        public string Code { get; set; }
    }
}
