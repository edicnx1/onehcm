using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Dapper;
using Npgsql;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class TimeIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private const long ChefId = 991001;
    private const long EmployeeId = 991002;
    private const string RateCode = "SFR_AMT_SUN_OVERTIME_R1";

    private readonly IntegrationTestFactory _factory;

    public TimeIntegrationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth(string role = "CHEF_SECTEUR", long employeeId = ChefId)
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
        client.DefaultRequestHeaders.Add("X-Test-EmployeeId", employeeId.ToString());
        return client;
    }

    [Fact]
    public async Task Overtime_FullLifecycle_ReturnsOk()
    {
        await SeedSectorDataAsync();
        var client = CreateClientWithAuth();

        // 1. Create
        var createReq = new CreateOvertimeRequest(
            EmployeeId: EmployeeId,
            WorkDate: new DateOnly(2025, 5, 10),
            RateCode: RateCode,
            StartTime: "08:00",
            EndTime: "12:30", // 4.5h
            Motif: "Test",
            ChefSecteurId: ChefId
        );

        var createResp = await client.PostAsJsonAsync("/v1/chef-secteur/overtime", createReq);
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        
        using var doc = System.Text.Json.JsonDocument.Parse(await createResp.Content.ReadAsStringAsync());
        long id = doc.RootElement.GetProperty("id").GetInt64();

        // 2. Update via Chef Secteur route
        var updateReq = new CreateOvertimeRequest(
            EmployeeId: EmployeeId,
            WorkDate: new DateOnly(2025, 5, 10),
            RateCode: RateCode,
            StartTime: "08:00",
            EndTime: "10:00", // 2h instead of 4.5h
            Motif: "Test Modifié",
            ChefSecteurId: ChefId
        );

        var updateResp = await client.PutAsJsonAsync($"/v1/chef-secteur/overtime/{id}", updateReq);
        Assert.Equal(HttpStatusCode.OK, updateResp.StatusCode);

        // 3. List
        var listResp = await client.GetAsync($"/v1/time/overtime?employee_id={EmployeeId}");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
        var ots = await listResp.Content.ReadFromJsonAsync<List<OvertimeDto>>();
        Assert.NotNull(ots);
        Assert.Contains(ots, o => o.Id == id && o.Hours == 2.0m && o.Motif == "Test Modifié");

        // 4. Delete
        var delResp = await client.DeleteAsync($"/v1/time/overtime/{id}");
        Assert.Equal(HttpStatusCode.NoContent, delResp.StatusCode);
    }

    [Fact]
    public async Task WorkHours_Upsert_ReturnsOk()
    {
        await SeedSectorDataAsync();
        var client = CreateClientWithAuth();

        var req = new CreateWorkHoursRequest(
            EmployeeId: EmployeeId,
            WorkDate: new DateOnly(2025, 5, 15),
            HoursPlanned: 8m,
            HoursWorked: 7.5m
        );

        var response = await client.PostAsJsonAsync("/v1/work-hours", req);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        // Verify
        var listResp = await client.GetAsync($"/v1/work-hours?employeeId={EmployeeId}&from=2025-05-15&to=2025-05-15");
        var items = await listResp.Content.ReadFromJsonAsync<List<WorkHoursDto>>();
        Assert.NotNull(items);
        Assert.Single(items);
        Assert.Equal(7.5m, items[0].HoursWorked);
    }

    private async Task SeedSectorDataAsync()
    {
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();

        await conn.ExecuteAsync(@"
            INSERT INTO core.organization (id, code, name)
            VALUES (1, 'SEEG', 'SEEG')
            ON CONFLICT (id) DO NOTHING;

            INSERT INTO core.work_unit (id, org_id, code, name)
            VALUES (991001, 1, 'TEST-TIME-SECTOR', 'Secteur Test Time')
            ON CONFLICT (id) DO NOTHING;

            INSERT INTO time_.overtime_types (code, label, rate_percent)
            VALUES (@RateCode, 'Test heures dimanche', 140)
            ON CONFLICT (code) DO NOTHING;

            INSERT INTO hr.person (id, org_id, family_name, first_name, nationality, email)
            VALUES
                (@ChefId, 1, 'Chef', 'Time Test', 'GA', 'chef-time-test@seeg.ga'),
                (@EmployeeId, 1, 'Agent', 'Time Test', 'GA', 'agent-time-test@seeg.ga')
            ON CONFLICT (id) DO UPDATE SET
                family_name = EXCLUDED.family_name,
                first_name = EXCLUDED.first_name;

            INSERT INTO hr.employee (id, org_id, matricule, status, first_hire_date)
            VALUES
                (@ChefId, 1, 'TEST-TIME-CDS-001', 'active', DATE '2020-01-01'),
                (@EmployeeId, 1, 'TEST-TIME-AGT-001', 'active', DATE '2020-01-01')
            ON CONFLICT (id) DO UPDATE SET
                matricule = EXCLUDED.matricule,
                status = EXCLUDED.status;

            DELETE FROM hr.assignment
            WHERE employee_id IN (@ChefId, @EmployeeId);

            INSERT INTO hr.assignment (employee_id, work_unit_id, manager_id, base_salary, fte_ratio, effective_period)
            VALUES
                (@ChefId, 991001, NULL, 1000000, 1.0, daterange(DATE '2020-01-01', NULL::date)),
                (@EmployeeId, 991001, @ChefId, 500000, 1.0, daterange(DATE '2020-01-01', NULL::date));",
            new { ChefId, EmployeeId, RateCode });
    }
}
