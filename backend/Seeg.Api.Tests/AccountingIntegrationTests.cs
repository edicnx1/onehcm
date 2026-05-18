using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class AccountingIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public AccountingIntegrationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth(string role = "admin")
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
    public async Task GlAccount_FullLifecycle_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        string uniqueCode = "TEST_" + Guid.NewGuid().ToString().Substring(0, 8);

        // 1. Create
        var createReq = new CreateGlAccountRequest(
            Code: uniqueCode,
            LabelFr: "Compte de Test Integration",
            Type: "expense"
        );

        var createResp = await client.PostAsJsonAsync("/v1/accounting/accounts", createReq);
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        
        using var doc = System.Text.Json.JsonDocument.Parse(await createResp.Content.ReadAsStringAsync());
        long id = doc.RootElement.GetProperty("id").GetInt64();

        // 2. List
        var listResp = await client.GetAsync("/v1/accounting/accounts");
        var accounts = await listResp.Content.ReadFromJsonAsync<List<GlAccountDto>>();
        Assert.NotNull(accounts);
        Assert.Contains(accounts, a => a.Id == id);

        // 3. Update
        var updateReq = new UpdateGlAccountRequest(
            LabelFr: "Compte Modifié",
            Type: "liability"
        );
        var putResp = await client.PutAsJsonAsync($"/v1/accounting/accounts/{id}", updateReq);
        Assert.Equal(HttpStatusCode.NoContent, putResp.StatusCode);
    }

    [Fact]
    public async Task GetPostings_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/accounting/postings");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
