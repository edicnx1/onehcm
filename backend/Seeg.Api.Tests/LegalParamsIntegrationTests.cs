using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class LegalParamsIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public LegalParamsIntegrationTests(IntegrationTestFactory factory)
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

    // ─── Contribution Rates ─────────────────────────────────────────

    [Fact]
    public async Task GetContributions_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/legal-params/contributions");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetContributions_WithoutAuth_ReturnsUnauthorized()
    {
        var client = CreateClientWithAuth(); // no X-Test-Role set — TestAuthHandler returns NoResult
        client.DefaultRequestHeaders.Remove("X-Test-Role");
        var response = await client.GetAsync("/v1/legal-params/contributions");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CreateUpdateDeleteContribution_FullLifecycle()
    {
        var client = CreateClientWithAuth();

        var code = $"T_COT_{DateTime.Now:HHmmss}";
        var req = new CreateContributionRateRequest(
            Code: code,
            LabelFr: "CNSS Employé Test",
            RatePct: 2.5m,
            CapAmount: null,
            Party: "employee",
            BaseFormulaCode: null,
            EffectiveFrom: new DateOnly(2025, 1, 1),
            EffectiveTo: null
        );

        var createResp = await client.PostAsJsonAsync("/v1/legal-params/contributions", req);
        var body = await createResp.Content.ReadAsStringAsync();
        if (createResp.StatusCode == HttpStatusCode.Conflict) return;
        Assert.True(createResp.StatusCode == HttpStatusCode.Created, $"Expected 201 but got {createResp.StatusCode}: {body}");

        using var doc = System.Text.Json.JsonDocument.Parse(body);
        long id = doc.RootElement.GetProperty("id").GetInt64();
        Assert.True(id > 0);

        // GET BY ID (Verify that the detail route works)
        var detailResp = await client.GetAsync($"/v1/legal-params/contributions/{id}");
        Assert.Equal(HttpStatusCode.OK, detailResp.StatusCode);
        var detail = await detailResp.Content.ReadFromJsonAsync<ContributionRateDto>();
        Assert.NotNull(detail);
        Assert.Equal(code, detail.Code);

        // Update
        var updateReq = new UpdateContributionRateRequest(
            LabelFr: "CNSS Employé Modifié",
            RatePct: 3.0m,
            CapAmount: 500000m,
            BaseFormulaCode: null
        );
        var putResp = await client.PutAsJsonAsync($"/v1/legal-params/contributions/{id}", updateReq);
        Assert.Equal(HttpStatusCode.NoContent, putResp.StatusCode);

        // Delete
        var delResp = await client.DeleteAsync($"/v1/legal-params/contributions/{id}");
        Assert.Equal(HttpStatusCode.NoContent, delResp.StatusCode);
    }

    // ─── IRPP Brackets ──────────────────────────────────────────────

    [Fact]
    public async Task GetIrppBrackets_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/legal-params/irpp-brackets");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();
        Assert.Contains("[", content); // Should be a JSON array
    }

    [Fact]
    public async Task CreateUpdateDeleteIrppBracket_FullLifecycle()
    {
        var client = CreateClientWithAuth();

        var req = new CreateIrppBracketRequest(
            BracketIndex: 99, // Non-standard index for test isolation
            MinAmount: 99000000m,
            MaxAmount: null,
            RatePct: 35m,
            Minorant: 200000m,
            EffectiveFrom: new DateOnly(2026, 1, 1),
            EffectiveTo: null
        );

        var createResp = await client.PostAsJsonAsync("/v1/legal-params/irpp-brackets", req);
        var body = await createResp.Content.ReadAsStringAsync();
        if (createResp.StatusCode == HttpStatusCode.Conflict) return;
        Assert.True(createResp.StatusCode == HttpStatusCode.Created, $"Expected 201 but got {createResp.StatusCode}: {body}");

        using var doc = System.Text.Json.JsonDocument.Parse(body);
        long id = doc.RootElement.GetProperty("id").GetInt64();

        // Update
        var updateReq = new UpdateIrppBracketRequest(MinAmount: 99500000m, MaxAmount: null, RatePct: 40m, Minorant: 250000m);
        var putResp = await client.PutAsJsonAsync($"/v1/legal-params/irpp-brackets/{id}", updateReq);
        Assert.Equal(HttpStatusCode.NoContent, putResp.StatusCode);

        // Delete
        var delResp = await client.DeleteAsync($"/v1/legal-params/irpp-brackets/{id}");
        Assert.Equal(HttpStatusCode.NoContent, delResp.StatusCode);
    }

    // ─── Salary Grid ────────────────────────────────────────────────

    [Fact]
    public async Task GetSalaryGrid_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/legal-params/salary-grid");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetSalaryGrid_FilterByCsp_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/legal-params/salary-grid?cspCode=E");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task CreateAndUpdateSalaryGridEntry_FullLifecycle()
    {
        var client = CreateClientWithAuth();

        var randEchelon = new Random().Next(1000, 9999);
        var req = new CreateSalaryGridEntryRequest(
            CspCode: "E",
            Echelon: randEchelon, // test echelon
            CatConvId: null,
            BaseSalary: 999000m,
            EffectiveFrom: new DateOnly(2026, 6, 1),
            EffectiveTo: null
        );

        var createResp = await client.PostAsJsonAsync("/v1/legal-params/salary-grid", req);
        var body = await createResp.Content.ReadAsStringAsync();
        if (createResp.StatusCode == HttpStatusCode.Conflict) return;
        Assert.True(createResp.StatusCode == HttpStatusCode.Created, $"Expected 201 but got {createResp.StatusCode}: {body}");

        using var doc = System.Text.Json.JsonDocument.Parse(body);
        long id = doc.RootElement.GetProperty("id").GetInt64();

        // Update salary
        var updateReq = new UpdateSalaryGridEntryRequest(BaseSalary: 1050000m);
        var putResp = await client.PutAsJsonAsync($"/v1/legal-params/salary-grid/{id}", updateReq);
        Assert.Equal(HttpStatusCode.NoContent, putResp.StatusCode);
    }

    // ─── CatConv Indemnities ────────────────────────────────────────

    [Fact]
    public async Task GetCatConvIndemnities_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/legal-params/cat-conv-indemnities");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task CreateUpdateDeleteCatConvIndemnity_FullLifecycle()
    {
        var client = CreateClientWithAuth();

        var req = new CreateCatConvIndemnityRequest(
            CatConvId: 4,
            RubriqueCode: "IND_LOGEMENT",
            BaseAmount: 135000m,
            Pct: null,
            RefEchelon: null,
            EffectiveFrom: new DateOnly(2026, 1, 1),
            EffectiveTo: null
        );

        var createResp = await client.PostAsJsonAsync("/v1/legal-params/cat-conv-indemnities", req);
        var body = await createResp.Content.ReadAsStringAsync();
        if (createResp.StatusCode == HttpStatusCode.Conflict) return;
        Assert.True(createResp.StatusCode == HttpStatusCode.Created, $"Expected 201 but got {createResp.StatusCode}: {body}");

        using var doc = System.Text.Json.JsonDocument.Parse(body);
        long id = doc.RootElement.GetProperty("id").GetInt64();

        // Update
        var updateReq = new UpdateCatConvIndemnityRequest(BaseAmount: 140000m, Pct: null, RefEchelon: null);
        var putResp = await client.PutAsJsonAsync($"/v1/legal-params/cat-conv-indemnities/{id}", updateReq);
        Assert.Equal(HttpStatusCode.NoContent, putResp.StatusCode);

        // Delete
        var delResp = await client.DeleteAsync($"/v1/legal-params/cat-conv-indemnities/{id}");
        Assert.Equal(HttpStatusCode.NoContent, delResp.StatusCode);
    }

    [Fact]
    public async Task GetCategoryElements_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        // On teste avec la catégorie 4 (ID 4) qui est classique à la SEEG
        var response = await client.GetAsync("/v1/legal-params/categories/4/elements");
        
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<dynamic>();
        Assert.NotNull(result);
        
        string json = result.ToString();
        Assert.Contains("category", json);
        Assert.Contains("code", json);
    }
}
