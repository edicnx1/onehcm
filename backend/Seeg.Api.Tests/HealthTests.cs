using System.Net;
using System.Net.Http.Json;

namespace Seeg.Api.Tests;

public class HealthTests : IClassFixture<IntegrationTestFactory>
{
    private readonly HttpClient _client;

    public HealthTests(IntegrationTestFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task GetHealthReady_ReturnsOk()
    {
        var response = await _client.GetAsync("/health/ready");
        
        // Note: this might return 503 if the DB is not reachable from the test runner
        // but since we are running on the same host as the dev docker, it should work.
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetHealthLive_ReturnsOk()
    {
        var response = await _client.GetAsync("/health/live");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
