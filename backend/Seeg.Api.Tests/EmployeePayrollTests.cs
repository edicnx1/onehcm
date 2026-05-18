using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Xunit;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class EmployeePayrollTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public EmployeePayrollTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth(string role = "ADMIN_SIRH")
    {
        var client = _factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureTestServices(services =>
            {
                services.AddAuthentication(TestAuthHandler.AuthenticationScheme)
                    .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(
                        TestAuthHandler.AuthenticationScheme, options => { });
            });
        }).CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        client.DefaultRequestHeaders.Add("X-Test-Role", role);
        return client;
    }

    [Fact]
    public async Task GetEmployeeGainsRetenues_ReturnsOk_ForExistingEmployee()
    {
        var client = CreateClientWithAuth();
        
        // On teste avec l'ID 6079 qui a des bulletins avec montants sur Render
        var response = await client.GetAsync("/v1/employees/6079/gains-retenues");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        
        var result = await response.Content.ReadFromJsonAsync<dynamic>();
        Assert.NotNull(result);
        
        // On vérifie qu'on a bien des sections
        string json = result.ToString();
        Assert.Contains("GAIN_IMP", json);
        Assert.Contains("RET", json);
    }
}
