using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class SirhFilesAndRefsTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public SirhFilesAndRefsTests(IntegrationTestFactory factory)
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
    public async Task Referentiels_List_ReturnsData()
    {
        var client = CreateClientWithAuth();

        var resp = await client.GetAsync("/v1/referentiels/categories");
        if (resp.StatusCode != HttpStatusCode.OK)
        {
            var error = await resp.Content.ReadAsStringAsync();
            throw new Exception($"Failed with {resp.StatusCode}: {error}");
        }
        var categories = await resp.Content.ReadFromJsonAsync<List<ReferenceDto>>();
        Assert.NotNull(categories);

        var agences = await client.GetFromJsonAsync<List<ReferenceDto>>("/v1/referentiels/agences");
        Assert.NotNull(agences);

        var roles = await client.GetFromJsonAsync<List<dynamic>>("/v1/referentiels/roles");
        Assert.True(roles.Count > 0);

        var holidays = await client.GetFromJsonAsync<List<dynamic>>("/v1/referentiels/holidays/2025");
        Assert.True(holidays.Count > 0);
    }

    [Fact]
    public async Task Referentiels_CreateJob_ReturnsDatabaseGeneratedId()
    {
        var client = CreateClientWithAuth();
        var code = $"T{Guid.NewGuid():N}"[..10];
        var resp = await client.PostAsJsonAsync("/v1/referentiels/jobs", new { code, label = "Poste test intégration" });
        Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

        var job = await resp.Content.ReadFromJsonAsync<ReferenceDto>();
        Assert.NotNull(job);
        Assert.True(job.Id > 0);
        Assert.Equal(code, job.Code);
        Assert.Equal("Poste test intégration", job.Label);

        var list = await client.GetFromJsonAsync<List<ReferenceDto>>("/v1/referentiels/jobs");
        Assert.Contains(list!, j => j.Id == job.Id && j.Code == code);
    }

    [Fact]
    public async Task Referentiels_CreateJob_DuplicateCode_ReturnsConflict()
    {
        var client = CreateClientWithAuth();
        var code = $"D{Guid.NewGuid():N}"[..10];
        var body = new { code, label = "Premier libellé" };

        var first = await client.PostAsJsonAsync("/v1/referentiels/jobs", body);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);

        var second = await client.PostAsJsonAsync("/v1/referentiels/jobs", new { code, label = "Autre libellé" });
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
    }

    [Fact]
    public async Task ExternalFiles_Workflow_ReturnsOk()
    {
        var dsiClient = CreateClientWithAuth("DSI");
        
        // Mocking upload would require MultipartContent, let's just test the list for now
        var listResp = await dsiClient.GetAsync("/v1/dsi/external-files");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
    }

    [Fact]
    public async Task LegalDocs_List_ReturnsOk()
    {
        var client = CreateClientWithAuth("admin");
        var resp = await client.GetAsync("/v1/legal-docs");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
    }

    [Fact]
    public async Task Employee_FicheSignaletique_ReturnsMetadata()
    {
        var client = CreateClientWithAuth("admin");
        var resp = await client.GetAsync("/v1/employees/5082/fiche-signaletique");
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
        
        var meta = await resp.Content.ReadFromJsonAsync<dynamic>();
        Assert.Contains("/pdf", meta.GetProperty("url").GetString());
    }

    [Fact]
    public async Task RegulatoryWatch_Validation_Rbac_Enforced()
    {
        // 1. SIRH Admin must be Forbidden (403) from validating
        var sirhClient = CreateClientWithAuth("ADMIN_SIRH");
        var sirhResp = await sirhClient.PostAsJsonAsync("/v1/regulatory-watch/999999/validate-1", "Commentaire test");
        Assert.Equal(HttpStatusCode.Forbidden, sirhResp.StatusCode);

        // 2. Gestionnaire Paie must pass RBAC check (will enter endpoint and return 500 InternalServerError because of foreign key constraint on 999999, not 403 Forbidden!)
        var gpClient = CreateClientWithAuth("GESTIONNAIRE_PAIE");
        var gpResp = await gpClient.PostAsJsonAsync("/v1/regulatory-watch/999999/validate-1", "Commentaire test");
        Assert.Equal(HttpStatusCode.InternalServerError, gpResp.StatusCode);

        // 3. Correspondant RH must pass RBAC check
        var rhClient = CreateClientWithAuth("CORR_RH");
        var rhResp = await rhClient.PostAsJsonAsync("/v1/regulatory-watch/999999/validate-1", "Commentaire test");
        Assert.Equal(HttpStatusCode.InternalServerError, rhResp.StatusCode);
    }

    [Fact]
    public async Task Referentiels_DuplicatedToPayrollManager_ReturnsData()
    {
        // On s'authentifie en tant que Gestionnaire de Paie
        var gpClient = CreateClientWithAuth("GESTIONNAIRE_PAIE");

        // 1. Appel aux catégories
        var catResp = await gpClient.GetAsync("/v1/referentiels/categories");
        Assert.Equal(HttpStatusCode.OK, catResp.StatusCode);
        var categories = await catResp.Content.ReadFromJsonAsync<List<ReferenceDto>>();
        Assert.NotNull(categories);
        Assert.True(categories.Count > 0);

        // 2. Appel aux échelons
        var echResp = await gpClient.GetAsync("/v1/referentiels/echelons");
        Assert.Equal(HttpStatusCode.OK, echResp.StatusCode);
        var echelons = await echResp.Content.ReadFromJsonAsync<List<dynamic>>();
        Assert.NotNull(echelons);
        Assert.True(echelons.Count > 0);
    }
}
