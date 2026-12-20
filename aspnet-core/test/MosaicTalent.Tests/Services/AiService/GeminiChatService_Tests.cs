using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MosaicTalent.Services.AiService;
using NSubstitute;
using Shouldly;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.AiService;

public class GeminiChatService_Tests
{
    [Fact]
    public async Task Sends_json_generation_request_and_returns_candidate_text()
    {
        var handler = new StubHandler(
            HttpStatusCode.OK,
            """{"candidates":[{"content":{"parts":[{"text":"{\"title\":\"A new scenario\"}"}]}}]}""");
        var factory = Substitute.For<IHttpClientFactory>();
        factory.CreateClient(Arg.Any<string>()).Returns(new HttpClient(handler));
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(
            new Dictionary<string, string>
            {
                ["Gemini:ApiKey"] = "test-api-key",
                ["Gemini:Model"] = "test-model"
            }).Build();
        var service = new GeminiChatService(
            factory,
            configuration,
            Substitute.For<ILogger<GeminiChatService>>());

        var result = await service.TryCompleteAsync("system instruction", "create a scenario");

        service.IsConfigured().ShouldBeTrue();
        result.ShouldBe("{\"title\":\"A new scenario\"}");
        handler.RequestUri.ShouldBe("https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent");
        handler.ApiKey.ShouldBe("test-api-key");
        handler.UserAgent.ShouldBe("MosaicTalent/1.0");
        handler.RequestBody.ShouldContain("\"responseMimeType\":\"application/json\"");
        handler.RequestBody.ShouldContain("system instruction");
        handler.RequestBody.ShouldContain("create a scenario");
    }

    [Fact]
    public async Task Returns_null_when_api_key_is_missing_or_provider_rejects_request()
    {
        var factory = Substitute.For<IHttpClientFactory>();
        var missingKey = new GeminiChatService(
            factory,
            new ConfigurationBuilder().Build(),
            Substitute.For<ILogger<GeminiChatService>>());

        missingKey.IsConfigured().ShouldBeFalse();
        (await missingKey.TryCompleteAsync("system", "user")).ShouldBeNull();
        factory.DidNotReceive().CreateClient(Arg.Any<string>());

        var handler = new StubHandler(HttpStatusCode.ServiceUnavailable, "{}");
        factory.CreateClient(Arg.Any<string>()).Returns(new HttpClient(handler));
        var configured = new GeminiChatService(
            factory,
            new ConfigurationBuilder().AddInMemoryCollection(
                new Dictionary<string, string> { ["Gemini:ApiKey"] = "test-api-key" }).Build(),
            Substitute.For<ILogger<GeminiChatService>>());

        (await configured.TryCompleteAsync("system", "user")).ShouldBeNull();
        handler.RequestUri.ShouldBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent");
    }

    [Fact]
    public async Task Ignores_thought_parts_and_combines_candidate_text()
    {
        var handler = new StubHandler(HttpStatusCode.OK,
            """{"candidates":[{"content":{"parts":[{"thought":true,"text":"internal reasoning"},{"text":"{\"title\":"},{"text":"\"scenario\"}"}]}}]}""");
        var factory = Substitute.For<IHttpClientFactory>();
        factory.CreateClient(Arg.Any<string>()).Returns(new HttpClient(handler));
        var service = new GeminiChatService(factory,
            new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string> { ["Gemini:ApiKey"] = "test-key" }).Build(),
            Substitute.For<ILogger<GeminiChatService>>());
        (await service.TryCompleteAsync("system", "user")).ShouldBe("{\"title\":\"scenario\"}");
    }

    private sealed class StubHandler(HttpStatusCode statusCode, string responseBody) : HttpMessageHandler
    {
        public string RequestUri { get; private set; }
        public string ApiKey { get; private set; }
        public string RequestBody { get; private set; }
        public string UserAgent { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            RequestUri = request.RequestUri.ToString();
            ApiKey = request.Headers.GetValues("x-goog-api-key").Single();
            UserAgent = request.Headers.UserAgent.ToString();
            RequestBody = await request.Content.ReadAsStringAsync(cancellationToken);
            return new HttpResponseMessage(statusCode)
            {
                Content = new StringContent(responseBody, Encoding.UTF8, "application/json")
            };
        }
    }
}
