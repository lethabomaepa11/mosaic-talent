using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MosaicTalent.Services.AiService;
using NSubstitute;
using Shouldly;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Xunit;

namespace MosaicTalent.Tests.Services.AiService;

public class GroqChatService_Tests
{
    [Theory]
    [InlineData(null, "openai/gpt-oss-20b")]
    [InlineData("custom-model", "custom-model")]
    public async Task Uses_supported_default_or_explicit_override_and_identifies_client(string configured, string expected)
    {
        var handler = new StubHandler(HttpStatusCode.OK);
        var factory = Substitute.For<IHttpClientFactory>();
        factory.CreateClient(Arg.Any<string>()).Returns(new HttpClient(handler));
        var settings = new Dictionary<string, string> { ["Groq:ApiKey"] = "test-key" };
        if (configured != null) settings["Groq:Model"] = configured;
        var service = new GroqChatService(factory, new ConfigurationBuilder().AddInMemoryCollection(settings).Build(),
            Substitute.For<ILogger<GroqChatService>>());
        (await service.TryCompleteAsync("system", "user")).ShouldBe("{\"ok\":true}");
        handler.Model.ShouldBe(expected);
        handler.UserAgent.ShouldBe("MosaicTalent/1.0");
    }

    [Fact]
    public async Task Unavailable_provider_returns_null()
    {
        var factory = Substitute.For<IHttpClientFactory>();
        factory.CreateClient(Arg.Any<string>()).Returns(new HttpClient(new StubHandler(HttpStatusCode.NotFound)));
        var service = new GroqChatService(factory, new ConfigurationBuilder().AddInMemoryCollection(
            new Dictionary<string, string> { ["Groq:ApiKey"] = "test-key" }).Build(), Substitute.For<ILogger<GroqChatService>>());
        (await service.TryCompleteAsync("system", "user")).ShouldBeNull();
    }

    private sealed class StubHandler(HttpStatusCode status) : HttpMessageHandler
    {
        public string Model { get; private set; }
        public string UserAgent { get; private set; }
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            using var document = System.Text.Json.JsonDocument.Parse(await request.Content.ReadAsStringAsync(cancellationToken));
            Model = document.RootElement.GetProperty("model").GetString();
            UserAgent = request.Headers.UserAgent.ToString();
            return new HttpResponseMessage(status)
            {
                Content = new StringContent("""{"choices":[{"message":{"content":"{\"ok\":true}"}}]}""", Encoding.UTF8, "application/json"),
            };
        }
    }
}
