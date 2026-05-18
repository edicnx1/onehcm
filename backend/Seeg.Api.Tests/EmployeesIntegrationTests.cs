using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class EmployeesIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public EmployeesIntegrationTests(IntegrationTestFactory factory)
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
        }).CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
        });

        client.DefaultRequestHeaders.Add("X-Test-Role", role);
        return client;
    }

    [Fact]
    public async Task CreateEmployee_ReturnsCreated()
    {
        var client = CreateClientWithAuth();
        
        // Random matricule to avoid unique constraint failures on multiple runs
        var matricule = "MAT-" + Guid.NewGuid().ToString().Substring(0, 8);

        var req = new CreateEmployeeRequest(
            Matricule: matricule,
            FamilyName: "Test",
            FirstName: "Integration",
            BirthDate: new DateOnly(1990, 1, 1),
            Cnss: "12345678",
            ContractType: "CDI",
            WorkUnitId: 1, // Assume 1 exists
            College: null,  // csp_code is optional
            CatConvId: null,
            Echelon: null,
            BaseSalary: 500000,
            FteRatio: 1.0m,
            EffectiveFrom: DateOnly.FromDateTime(DateTime.UtcNow),
            BankAccounts: new List<BankAccountRequest>()
        );

        var response = await client.PostAsJsonAsync("/v1/employees", req);
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == System.Net.HttpStatusCode.Created, $"Expected Created but got {response.StatusCode}: {body}");

        // Test Update
        using var doc = System.Text.Json.JsonDocument.Parse(body);
        long empId = doc.RootElement.GetProperty("id").GetInt64();
        Assert.True(empId > 0);

        var updateReq = new UpdateEmployeeRequest(
            FamilyName: "Test Updated",
            FirstName: "Integration Updated",
            BirthDate: new DateOnly(1990, 1, 1),
            Cnss: "12345678",
            ContractType: "CDD"
        );

        var putResponse = await client.PutAsJsonAsync($"/v1/employees/{empId}", updateReq);
        Assert.Equal(HttpStatusCode.NoContent, putResponse.StatusCode);

        // Test Assignment
        var assignReq = new UpdateAssignmentRequest(
            WorkUnitId: 1,
            College: null, // csp_code is optional
            CatConvId: null,
            Echelon: null,
            BaseSalary: 600000,
            FteRatio: 1.0m,
            EffectiveFrom: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1))
        );

        var assignResponse = await client.PostAsJsonAsync($"/v1/employees/{empId}/assignment", assignReq);
        Assert.Equal(HttpStatusCode.NoContent, assignResponse.StatusCode);
    }

    [Fact]
    public async Task CreateEmployee_WithoutAdmin_ReturnsForbidden()
    {
        var client = CreateClientWithAuth("employee");
        
        var req = new CreateEmployeeRequest(
            Matricule: "FAIL-MAT",
            FamilyName: "Test",
            FirstName: "Fail",
            BirthDate: null, Cnss: null, ContractType: "CDI", WorkUnitId: 1,
            College: null, CatConvId: null, Echelon: null, BaseSalary: 0, FteRatio: 1.0m, EffectiveFrom: DateOnly.MinValue,
            BankAccounts: null
        );

        var response = await client.PostAsJsonAsync("/v1/employees", req);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
