using System.Net;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Seeg.Api.Tests;

public class DashboardIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public DashboardIntegrationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth()
    {
        return _factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureTestServices(services =>
            {
                services.AddAuthentication(TestAuthHandler.AuthenticationScheme)
                    .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(
                        TestAuthHandler.AuthenticationScheme, options => { });
            });
        }).CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
        });
    }

    [Fact]
    public async Task GetKpis_WithoutToken_ReturnsUnauthorized()
    {
        // Arrange
        var client = CreateClientWithAuth();

        // Act
        var response = await client.GetAsync("/v1/dashboard/admin/kpis");

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetKpis_WithEmployeeRole_ReturnsForbidden()
    {
        // Arrange
        var client = CreateClientWithAuth();
        client.DefaultRequestHeaders.Add("X-Test-Role", "employee"); // Role employee is not admin

        // Act
        var response = await client.GetAsync("/v1/dashboard/admin/kpis");

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetKpis_WithAdminRole_ReturnsOk()
    {
        // Arrange
        var client = CreateClientWithAuth();
        client.DefaultRequestHeaders.Add("X-Test-Role", "admin"); // Role admin is required by IsAdmin policy

        // Act
        var response = await client.GetAsync("/v1/dashboard/admin/kpis");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetAlerts_WithAdminRole_ReturnsOk()
    {
        // Arrange
        var client = CreateClientWithAuth();
        client.DefaultRequestHeaders.Add("X-Test-Role", "admin");

        // Act
        var response = await client.GetAsync("/v1/dashboard/admin/alerts");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetActivityLogs_WithAdminRole_ReturnsOk()
    {
        // Arrange
        var client = CreateClientWithAuth();
        client.DefaultRequestHeaders.Add("X-Test-Role", "admin");

        // Act
        var response = await client.GetAsync("/v1/logs/activity");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
