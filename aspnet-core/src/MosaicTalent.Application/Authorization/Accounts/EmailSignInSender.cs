using Abp.Dependency;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace MosaicTalent.Authorization.Accounts;

public interface IEmailSignInSender
{
    Task SendCodeAsync(string email, string code);
}

public class EmailSignInSender : IEmailSignInSender, ITransientDependency
{
    private readonly IHttpClientFactory _factory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<EmailSignInSender> _logger;

    public EmailSignInSender(IHttpClientFactory factory, IConfiguration configuration, ILogger<EmailSignInSender> logger)
    {
        _factory = factory; _configuration = configuration; _logger = logger;
    }

    public async Task SendCodeAsync(string email, string code)
    {
        var apiKey = _configuration["Brevo:ApiKey"];
        var sender = _configuration["Brevo:SenderEmail"];
        if (string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(sender))
        {
            _logger.LogWarning("Email sign-in delivery is not configured.");
            return;
        }
        try
        {
            var payload = new
            {
                sender = new { name = _configuration["Brevo:SenderName"] ?? "Mosaic Talent", email = sender },
                to = new[] { new { email } },
                subject = "Your Mosaic Talent sign-in code",
                textContent = $"Your one-time sign-in code is {code}. It expires in 10 minutes. If you did not request this code, ignore this email.",
            };
            using var client = _factory.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(15);
            using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.brevo.com/v3/smtp/email");
            request.Headers.TryAddWithoutValidation("api-key", apiKey);
            request.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
            using var response = await client.SendAsync(request);
            if (!response.IsSuccessStatusCode)
                _logger.LogWarning("Email sign-in delivery returned status {StatusCode}.", response.StatusCode);
        }
        catch (Exception)
        {
            _logger.LogWarning("Email sign-in delivery failed.");
        }
    }
}
