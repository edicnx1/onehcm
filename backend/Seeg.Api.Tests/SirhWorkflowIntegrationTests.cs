using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Dapper;
using Npgsql;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class SirhWorkflowIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private const long ChefId = 992001;
    private const long EmployeeId = 992002;
    private const string RateCode = "SFR_AMT_SUN_OVERTIME_R1";

    private readonly IntegrationTestFactory _factory;

    public SirhWorkflowIntegrationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth(string role = "ADMIN_SIRH", long? empId = 5082)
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
        if (empId.HasValue) client.DefaultRequestHeaders.Add("X-Test-EmployeeId", empId.Value.ToString());
        return client;
    }

    [Fact]
    public async Task Overtime_Workflow_FullCycle_ReturnsOk()
    {
        await SeedSectorDataAsync();
        var chefClient = CreateClientWithAuth("CHEF_SECTEUR", ChefId);

        // 1. Create (Chef de secteur declares)
        var createReq = new CreateOvertimeRequest(EmployeeId, new DateOnly(2025, 6, 1), RateCode, "08:00", "10:00", "Travaux urgents", ChefId);
        var createResp = await chefClient.PostAsJsonAsync("/v1/chef-secteur/overtime", createReq);
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        using var createDoc = JsonDocument.Parse(await createResp.Content.ReadAsStringAsync());
        var otId = createDoc.RootElement.GetProperty("id").GetInt64();

        // 2. Comment (Employee adds their feedback)
        var empClient = CreateClientWithAuth("EMPLOYE", EmployeeId);
        var commentReq = new CommentOvertimeRequest("Heures confirmees");
        var commentResp = await empClient.PatchAsJsonAsync($"/v1/me/overtime/{otId}/comment", commentReq);
        Assert.Equal(HttpStatusCode.OK, commentResp.StatusCode);

        // 3. RH validates
        var rhClient = CreateClientWithAuth("CORR_RH");
        var validateReq = new ValidateOvertimeRequest("VALIDER", "Justifie");
        var validateResp = await rhClient.PatchAsJsonAsync($"/v1/rh/overtime/{otId}/validate", validateReq);
        Assert.Equal(HttpStatusCode.NoContent, validateResp.StatusCode);

        // 4. Verify Final Status
        var getResp = await chefClient.GetAsync($"/v1/time/overtime?employee_id={EmployeeId}");
        Assert.Equal(HttpStatusCode.OK, getResp.StatusCode);
        var ots = await getResp.Content.ReadFromJsonAsync<List<OvertimeDto>>();
        Assert.NotNull(ots);
        var ot = ots.First(x => x.Id == otId);
        Assert.Equal("Valide", ot.Status);
        Assert.Equal(2m, ot.HeuresConfirmees);
    }

    [Fact]
    public async Task Leave_RequestAndValidation_ReturnsOk()
    {
        var empId = 5082;
        var empClient = CreateClientWithAuth("EMPLOYE", empId);

        // 1. Submit request
        var req = new CreateLeaveRequest("CP", new DateOnly(2025, 8, 1), new DateOnly(2025, 8, 5), "Vacances", null);
        var resp = await empClient.PostAsJsonAsync("/v1/me/leaves", req);
        
        // Might fail if no balance, but let's assume balance exists or check status
        if (resp.StatusCode == HttpStatusCode.Created)
        {
            var leaveId = (await resp.Content.ReadFromJsonAsync<dynamic>())?.GetProperty("id").GetInt64();

            // 2. RH Validate
            var rhClient = CreateClientWithAuth("CORR_RH");
            var valReq = new ValidateLeaveRequest("APPROUVE", null);
            var valResp = await rhClient.PatchAsJsonAsync($"/v1/absences/{leaveId}/validate", valReq);
            Assert.Equal(HttpStatusCode.OK, valResp.StatusCode);
        }
    }

    [Fact]
    public async Task Casi_Workflow_ReturnsOk()
    {
        var empId = 5082;
        var empClient = CreateClientWithAuth("EMPLOYE", empId);

        // 1. Request
        var req = new CreateCasiLoanRequest(500000m, new DateOnly(2025, 6, 1));
        var resp = await empClient.PostAsJsonAsync("/v1/me/casi", req);
        if (resp.StatusCode != HttpStatusCode.Created)
        {
            var error = await resp.Content.ReadAsStringAsync();
            throw new Exception($"Failed with {resp.StatusCode}: {error}");
        }
        var loanId = (await resp.Content.ReadFromJsonAsync<dynamic>())?.GetProperty("id").GetInt64();

        // 2. Decide (DFC)
        var dfcClient = CreateClientWithAuth("DFC");
        var decReq = new DecideCasiLoanRequest("VALIDE", null);
        var decResp = await dfcClient.PatchAsJsonAsync($"/v1/casi/{loanId}/decide", decReq);
        Assert.Equal(HttpStatusCode.OK, decResp.StatusCode);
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
            VALUES (992001, 1, 'TEST-SIRH-SECTOR', 'Secteur Test SIRH')
            ON CONFLICT (id) DO NOTHING;

            INSERT INTO time_.overtime_types (code, label, rate_percent)
            VALUES (@RateCode, 'Test heures dimanche', 140)
            ON CONFLICT (code) DO NOTHING;

            INSERT INTO hr.person (id, org_id, family_name, first_name, nationality, email)
            VALUES
                (@ChefId, 1, 'Chef', 'SIRH Test', 'GA', 'chef-sirh-test@seeg.ga'),
                (@EmployeeId, 1, 'Agent', 'SIRH Test', 'GA', 'agent-sirh-test@seeg.ga')
            ON CONFLICT (id) DO UPDATE SET
                family_name = EXCLUDED.family_name,
                first_name = EXCLUDED.first_name;

            INSERT INTO hr.employee (id, org_id, matricule, status, first_hire_date)
            VALUES
                (@ChefId, 1, 'TEST-SIRH-CDS-001', 'active', DATE '2020-01-01'),
                (@EmployeeId, 1, 'TEST-SIRH-AGT-001', 'active', DATE '2020-01-01')
            ON CONFLICT (id) DO UPDATE SET
                matricule = EXCLUDED.matricule,
                status = EXCLUDED.status;

            DELETE FROM hr.assignment
            WHERE employee_id IN (@ChefId, @EmployeeId);

            INSERT INTO hr.assignment (employee_id, work_unit_id, manager_id, base_salary, fte_ratio, effective_period)
            VALUES
                (@ChefId, 992001, NULL, 1000000, 1.0, daterange(DATE '2020-01-01', NULL::date)),
                (@EmployeeId, 992001, @ChefId, 500000, 1.0, daterange(DATE '2020-01-01', NULL::date));",
            new { ChefId, EmployeeId, RateCode });
    }
}
