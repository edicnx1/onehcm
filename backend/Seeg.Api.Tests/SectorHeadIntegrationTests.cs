using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Dapper;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class SectorHeadIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private const long ChefId = 990001;
    private const long EmployeeId = 990002;
    private const long OtherEmployeeId = 990003;
    private const string RateCode = "SFR_AMT_SUN_OVERTIME_R1";

    private readonly IntegrationTestFactory _factory;

    public SectorHeadIntegrationTests(IntegrationTestFactory factory)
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
    public async Task SectorHead_AllRoutes_ReturnExpectedStatusCodes()
    {
        await SeedSectorDataAsync();
        var client = CreateClientWithAuth();

        var kpiResp = await client.GetAsync("/v1/chef-secteur/dashboard/kpi");
        Assert.Equal(HttpStatusCode.OK, kpiResp.StatusCode);

        var employeesResp = await client.GetAsync("/v1/chef-secteur/employees");
        Assert.Equal(HttpStatusCode.OK, employeesResp.StatusCode);
        var employeesBody = await employeesResp.Content.ReadAsStringAsync();
        Assert.Contains(EmployeeId.ToString(), employeesBody);

        var typesResp = await client.GetAsync("/v1/chef-secteur/overtime/types");
        Assert.Equal(HttpStatusCode.OK, typesResp.StatusCode);
        Assert.Contains(RateCode, await typesResp.Content.ReadAsStringAsync());

        var createReq = new CreateOvertimeRequest(
            EmployeeId,
            new DateOnly(2026, 5, 15),
            RateCode,
            "15:30",
            "20:00",
            "Test integration chef secteur",
            ChefId);

        var createResp = await client.PostAsJsonAsync("/v1/chef-secteur/overtime", createReq);
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        var overtimeId = await ReadIdAsync(createResp);

        var updateReq = createReq with
        {
            EndTime = "19:00",
            Motif = "Test integration chef secteur modifie"
        };
        var updateResp = await client.PutAsJsonAsync($"/v1/chef-secteur/overtime/{overtimeId}", updateReq);
        Assert.Equal(HttpStatusCode.OK, updateResp.StatusCode);

        var listOvertimeResp = await client.GetAsync("/v1/chef-secteur/overtime");
        Assert.Equal(HttpStatusCode.OK, listOvertimeResp.StatusCode);
        Assert.Contains(overtimeId.ToString(), await listOvertimeResp.Content.ReadAsStringAsync());

        var overtimeDetailResp = await client.GetAsync($"/v1/chef-secteur/overtime/{overtimeId}");
        Assert.Equal(HttpStatusCode.OK, overtimeDetailResp.StatusCode);

        var overtimeCommentResp = await client.PostAsJsonAsync(
            $"/v1/chef-secteur/overtime/{overtimeId}/comments",
            new CreateCommentRequest("Commentaire test HS"));
        Assert.Equal(HttpStatusCode.OK, overtimeCommentResp.StatusCode);

        var absenceId = await SeedAbsenceAsync();

        var leavesResp = await client.GetAsync("/v1/chef-secteur/leaves");
        Assert.Equal(HttpStatusCode.OK, leavesResp.StatusCode);
        Assert.Contains(absenceId.ToString(), await leavesResp.Content.ReadAsStringAsync());

        var leaveDetailResp = await client.GetAsync($"/v1/chef-secteur/leaves/{absenceId}");
        Assert.Equal(HttpStatusCode.OK, leaveDetailResp.StatusCode);

        var leaveCommentResp = await client.PostAsJsonAsync(
            $"/v1/chef-secteur/leaves/{absenceId}/comments",
            new CreateCommentRequest("Commentaire test conge"));
        Assert.Equal(HttpStatusCode.OK, leaveCommentResp.StatusCode);
    }

    [Fact]
    public async Task SectorHead_CreateOvertime_InvalidRateCode_Returns422()
    {
        await SeedSectorDataAsync();
        var client = CreateClientWithAuth();

        var req = new CreateOvertimeRequest(
            EmployeeId,
            new DateOnly(2026, 5, 15),
            "UNKNOWN_RATE_CODE",
            "08:00",
            "10:00",
            "Rate code invalide",
            ChefId);

        var resp = await client.PostAsJsonAsync("/v1/chef-secteur/overtime", req);

        Assert.Equal((HttpStatusCode)422, resp.StatusCode);
    }

    [Fact]
    public async Task SectorHead_UpdateProcessedOvertime_ReturnsConflict()
    {
        var overtimeId = await SeedOvertimeAsync("Valide");
        var client = CreateClientWithAuth();

        var req = new CreateOvertimeRequest(
            EmployeeId,
            new DateOnly(2026, 5, 15),
            RateCode,
            "08:00",
            "10:00",
            "Modification refusee",
            ChefId);

        var resp = await client.PutAsJsonAsync($"/v1/chef-secteur/overtime/{overtimeId}", req);

        Assert.Equal(HttpStatusCode.Conflict, resp.StatusCode);
    }

    [Fact]
    public async Task SectorHead_UpdateOvertimeOutsideSector_ReturnsForbidden()
    {
        var overtimeId = await SeedOvertimeAsync("Nouvelle", OtherEmployeeId, managerId: null);
        var client = CreateClientWithAuth();

        var req = new CreateOvertimeRequest(
            OtherEmployeeId,
            new DateOnly(2026, 5, 15),
            RateCode,
            "08:00",
            "10:00",
            "Hors secteur",
            ChefId);

        var resp = await client.PutAsJsonAsync($"/v1/chef-secteur/overtime/{overtimeId}", req);

        Assert.Equal(HttpStatusCode.Forbidden, resp.StatusCode);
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
            VALUES (990001, 1, 'TEST-SECTOR', 'Secteur Test')
            ON CONFLICT (id) DO NOTHING;

            INSERT INTO time_.overtime_types (code, label, rate_percent)
            VALUES (@RateCode, 'Test heures dimanche', 140)
            ON CONFLICT (code) DO NOTHING;

            INSERT INTO hr.person (id, org_id, family_name, first_name, nationality, email)
            VALUES
                (@ChefId, 1, 'Chef', 'Secteur Test', 'GA', 'chef-secteur-test@seeg.ga'),
                (@EmployeeId, 1, 'Agent', 'Secteur Test', 'GA', 'agent-secteur-test@seeg.ga'),
                (@OtherEmployeeId, 1, 'Agent', 'Hors Secteur', 'GA', 'agent-hors-secteur-test@seeg.ga')
            ON CONFLICT (id) DO UPDATE SET
                family_name = EXCLUDED.family_name,
                first_name = EXCLUDED.first_name;

            INSERT INTO hr.employee (id, org_id, matricule, status, first_hire_date)
            VALUES
                (@ChefId, 1, 'TEST-CDS-001', 'active', DATE '2020-01-01'),
                (@EmployeeId, 1, 'TEST-AGT-001', 'active', DATE '2020-01-01'),
                (@OtherEmployeeId, 1, 'TEST-AGT-002', 'active', DATE '2020-01-01')
            ON CONFLICT (id) DO UPDATE SET
                matricule = EXCLUDED.matricule,
                status = EXCLUDED.status;

            DELETE FROM hr.assignment
            WHERE employee_id IN (@ChefId, @EmployeeId, @OtherEmployeeId);

            INSERT INTO hr.assignment (employee_id, work_unit_id, manager_id, base_salary, fte_ratio, effective_period)
            VALUES
                (@ChefId, 990001, NULL, 1000000, 1.0, daterange(DATE '2020-01-01', NULL::date)),
                (@EmployeeId, 990001, @ChefId, 500000, 1.0, daterange(DATE '2020-01-01', NULL::date)),
                (@OtherEmployeeId, 990001, NULL, 500000, 1.0, daterange(DATE '2020-01-01', NULL::date));",
            new { ChefId, EmployeeId, OtherEmployeeId, RateCode });
    }

    private async Task<long> SeedOvertimeAsync(string status, long employeeId = EmployeeId, long? managerId = ChefId)
    {
        await SeedSectorDataAsync();

        if (managerId != ChefId)
        {
            await using var scope = _factory.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(@"
                UPDATE hr.assignment
                SET manager_id = @managerId
                WHERE employee_id = @employeeId", new { employeeId, managerId });
        }

        await using var insertScope = _factory.Services.CreateAsyncScope();
        var insertDb = insertScope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var insertConn = await insertDb.OpenConnectionAsync();
        return await insertConn.ExecuteScalarAsync<long>(@"
            INSERT INTO time_.overtime (employee_id, work_date, rate_code, hours, status, motif, chef_secteur_id, start_time, end_time)
            VALUES (@employeeId, DATE '2026-05-15', @RateCode, 2.00, @status, 'HS seed test', @ChefId, TIME '08:00', TIME '10:00')
            RETURNING id", new { employeeId, RateCode, status, ChefId });
    }

    private async Task<long> SeedAbsenceAsync()
    {
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();

        return await conn.ExecuteScalarAsync<long>(@"
            INSERT INTO time_.absence (employee_id, absence_type, period, days_count, is_paid, status, motif)
            VALUES (@EmployeeId, 'CONGE_ANNUEL', daterange(DATE '2026-06-01', DATE '2026-06-05', '[]'), 5, true, 'Nouvelle', 'Conge seed test')
            RETURNING id", new { EmployeeId });
    }

    private static async Task<long> ReadIdAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.GetProperty("id").GetInt64();
    }
}
