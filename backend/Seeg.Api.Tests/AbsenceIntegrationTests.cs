using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class AbsenceIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public AbsenceIntegrationTests(IntegrationTestFactory factory)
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
    public async Task GetAbsences_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/absences");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Absence_FullLifecycle_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        
        // 1. Create
        var createReq = new CreateAbsenceRequest(
            EmployeeId: 5082, 
            AbsenceType: "CONGE_ANNUEL",
            StartDate: new DateOnly(2025, 8, 1),
            EndDate: new DateOnly(2025, 8, 15),
            DaysCount: 10.5m,
            IsPaid: true,
            Motif: "Vacances",
            PieceJointeId: null
        );

        var createResp = await client.PostAsJsonAsync("/v1/absences", createReq);
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        
        using var doc = System.Text.Json.JsonDocument.Parse(await createResp.Content.ReadAsStringAsync());
        long id = doc.RootElement.GetProperty("id").GetInt64();

        // 2. Update
        var updateReq = new UpdateAbsenceRequest(
            AbsenceType: "CONGE_MALADIE",
            StartDate: new DateOnly(2025, 8, 1),
            EndDate: new DateOnly(2025, 8, 10),
            DaysCount: 7m,
            IsPaid: true
        );
        var updateResp = await client.PutAsJsonAsync($"/v1/absences/{id}", updateReq);
        Assert.Equal(HttpStatusCode.NoContent, updateResp.StatusCode);

        // 3. Delete
        var deleteResp = await client.DeleteAsync($"/v1/absences/{id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResp.StatusCode);
    }

    [Fact]
    public async Task LeaveBalance_Adjustment_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        long empId = 5082;

        var adjustReq = new AdjustLeaveBalanceRequest(
            LeaveType: "CP",
            AdjustmentAmount: 2.5m,
            Note: "Test adjustment"
        );

        var response = await client.PostAsJsonAsync($"/v1/employees/{empId}/leave-balances/adjust", adjustReq);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        // Verify list
        var listResp = await client.GetAsync($"/v1/employees/{empId}/leave-balances");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
        var balances = await listResp.Content.ReadFromJsonAsync<List<LeaveBalanceDto>>();
        Assert.NotNull(balances);
        Assert.Contains(balances, b => b.LeaveType == "CP");
    }
}
