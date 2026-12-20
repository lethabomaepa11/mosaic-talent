using Abp.Dependency;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace MosaicTalent.Services.AiService;

public class GeminiChatService : IGeminiChatService, ITransientDependency
{
    private const string GeminiEndpoint = "https://generativelanguage.googleapis.com/v1beta/models";
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<GeminiChatService> _logger;

    public GeminiChatService(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<GeminiChatService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;
    }

    public bool IsConfigured() =>
        !string.IsNullOrWhiteSpace(_configuration["Gemini:ApiKey"]);

    public async Task<string> TryCompleteAsync(string systemPrompt, string userPrompt)
    {
        if (!IsConfigured())
        {
            return null;
        }

        var apiKey = _configuration["Gemini:ApiKey"];
        var model = string.IsNullOrWhiteSpace(_configuration["Gemini:Model"])
            ? AiProviderDefaults.GeminiModel : _configuration["Gemini:Model"].Trim();
        var payload = new
        {
            systemInstruction = new { parts = new[] { new { text = systemPrompt } } },
            contents = new[] { new { role = "user", parts = new[] { new { text = userPrompt } } } },
            generationConfig = new { temperature = 0.3, responseMimeType = "application/json" }
        };

        var client = _httpClientFactory.CreateClient();
        client.Timeout = TimeSpan.FromSeconds(30);

        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"{GeminiEndpoint}/{Uri.EscapeDataString(model)}:generateContent");
        request.Headers.TryAddWithoutValidation("x-goog-api-key", apiKey);
        request.Headers.UserAgent.ParseAdd(AiProviderDefaults.UserAgent);
        request.Content = new StringContent(
            JsonSerializer.Serialize(payload),
            Encoding.UTF8,
            "application/json");

        try
        {
            using var response = await client.SendAsync(request);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Gemini model {Model} returned non-success status: {StatusCode}", model, response.StatusCode);
                return null;
            }

            var body = await response.Content.ReadAsStringAsync();
            using var document = JsonDocument.Parse(body);
            if (!document.RootElement.TryGetProperty("candidates", out var candidates) ||
                candidates.ValueKind != JsonValueKind.Array ||
                candidates.GetArrayLength() == 0)
            {
                return null;
            }

            var parts = candidates[0].GetProperty("content").GetProperty("parts");
            var content = new StringBuilder();
            foreach (var part in parts.EnumerateArray())
            {
                if (part.TryGetProperty("thought", out var thought) && thought.ValueKind == JsonValueKind.True)
                    continue;
                if (part.TryGetProperty("text", out var text))
                {
                    content.Append(text.GetString());
                }
            }

            var result = content.ToString();
            return string.IsNullOrWhiteSpace(result) ? null : result;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Gemini completion failed.");
            return null;
        }
    }
}
