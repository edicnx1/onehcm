using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class CompanyIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public CompanyIntegrationTests(IntegrationTestFactory factory)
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
    public async Task GetCompany_WithAdminRole_ReturnsOkOrNotFound()
    {
        // Arrange
        var client = CreateClientWithAuth();
        client.DefaultRequestHeaders.Add("X-Test-Role", "admin");

        // Act
        var response = await client.GetAsync("/v1/company");

        // Assert
        // Depending on DB state, it could be 200 (if a profile exists) or 404 (if not).
        Assert.True(response.StatusCode == HttpStatusCode.OK || response.StatusCode == HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task PostCompany_WithoutToken_ReturnsUnauthorized()
    {
        // Arrange
        var client = CreateClientWithAuth();
        var req = new CreateCompanyProfileRequest(
            "Test SEEG", "RCCM-123", "NIF-123", "Libreville", "Energie", "DG", "01020304", "contact@seeg.ga"
        );

        // Act
        var response = await client.PostAsJsonAsync("/v1/company", req);

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task PostCompany_WithEmployeeRole_ReturnsForbidden()
    {
        // Arrange
        var client = CreateClientWithAuth();
        client.DefaultRequestHeaders.Add("X-Test-Role", "employee");
        var req = new CreateCompanyProfileRequest(
            "Test SEEG", "RCCM-123", "NIF-123", "Libreville", "Energie", "DG", "01020304", "contact@seeg.ga"
        );

        // Act
        var response = await client.PostAsJsonAsync("/v1/company", req);

        // Assert
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
