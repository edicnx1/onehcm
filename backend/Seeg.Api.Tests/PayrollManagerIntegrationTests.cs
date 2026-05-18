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

public class PayrollManagerIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private const long EmployeeId = 993001;
    private const long OtherEmployeeId = 993002;
    private const string Matricule = "TEST-GP-001";
    private const string OtherMatricule = "TEST-GP-002";

    private readonly IntegrationTestFactory _factory;

    public PayrollManagerIntegrationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth(string role = "GESTIONNAIRE_PAIE", long employeeId = EmployeeId)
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
    public async Task PayrollManager_DashboardPeriodsPreBulletinsAndValidation_ReturnExpectedStatusCodes()
    {
        var periodId = await SeedPeriodWithDraftPayslipsAsync(2031, 1, "Janvier 2031");
        var client = CreateClientWithAuth();

        var dashboardResp = await client.GetAsync("/v1/payroll/dashboard");
        Assert.Equal(HttpStatusCode.OK, dashboardResp.StatusCode);

        var periodsResp = await client.GetAsync("/v1/periods?year=2031");
        Assert.Equal(HttpStatusCode.OK, periodsResp.StatusCode);
        Assert.Contains("Janvier 2031", await periodsResp.Content.ReadAsStringAsync());

        var statusResp = await client.GetAsync("/v1/payroll/periods/2031/1/status");
        Assert.Equal(HttpStatusCode.OK, statusResp.StatusCode);
        Assert.Contains("PRE_BULLETINS_GENERES", await statusResp.Content.ReadAsStringAsync());

        var preBulletinsByDateResp = await client.GetAsync("/v1/payroll/pre-bulletins?year=2031&month=1");
        Assert.Equal(HttpStatusCode.OK, preBulletinsByDateResp.StatusCode);
        Assert.Contains(Matricule, await preBulletinsByDateResp.Content.ReadAsStringAsync());

        var preBulletinsByIdResp = await client.GetAsync($"/v1/payroll/pre-bulletins?periodId={periodId}");
        Assert.Equal(HttpStatusCode.OK, preBulletinsByIdResp.StatusCode);
        var preBulletinId = await ReadFirstArrayItemIdAsync(preBulletinsByIdResp);

        var preBulletinDetailResp = await client.GetAsync($"/v1/payroll/pre-bulletins/{preBulletinId}");
        Assert.Equal(HttpStatusCode.OK, preBulletinDetailResp.StatusCode);
        Assert.Contains("prebulletin", await preBulletinDetailResp.Content.ReadAsStringAsync());

        var simulateResp = await client.PostAsJsonAsync("/v1/payroll/simulate", new PayrollCalculateRequest(2031, 1));
        Assert.Equal(HttpStatusCode.OK, simulateResp.StatusCode);

        var validateResp = await client.PostAsJsonAsync("/v1/payroll/pre-bulletins/validate", new PayrollPeriodActionRequest(periodId));
        Assert.Equal(HttpStatusCode.OK, validateResp.StatusCode);
        Assert.Contains("validés", await validateResp.Content.ReadAsStringAsync());

        var validateAgainResp = await client.PostAsJsonAsync("/v1/payroll/pre-bulletins/validate", new PayrollPeriodActionRequest(periodId));
        Assert.Equal(HttpStatusCode.BadRequest, validateAgainResp.StatusCode);
        Assert.Contains("no_drafts", await validateAgainResp.Content.ReadAsStringAsync());

        var cancelResp = await client.PostAsJsonAsync("/v1/payroll/pre-bulletins/cancel", new PayrollPeriodActionRequest(periodId));
        Assert.Equal(HttpStatusCode.BadRequest, cancelResp.StatusCode);
        Assert.Contains("no_drafts", await cancelResp.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task PayrollManager_PeriodStatus_ReturnsIncompleteAndRunningStates()
    {
        await SeedPeriodAsync(2031, 2, "Fevrier 2031");
        var runningPeriodId = await SeedPeriodAsync(2031, 3, "Mars 2031");
        await SeedPendingOvertimeAsync(2031, 2);
        await SeedRunningCalculationAsync(runningPeriodId);
        var client = CreateClientWithAuth();

        var incompleteResp = await client.GetAsync("/v1/payroll/periods/2031/2/status");
        Assert.Equal(HttpStatusCode.OK, incompleteResp.StatusCode);
        Assert.Contains("DONNEES_INCOMPLETES", await incompleteResp.Content.ReadAsStringAsync());

        var runningResp = await client.GetAsync("/v1/payroll/periods/2031/3/status");
        Assert.Equal(HttpStatusCode.OK, runningResp.StatusCode);
        Assert.Contains("EN_COURS_DE_CALCUL", await runningResp.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task PayrollManager_CalculateAndPreview_ErrorCases_ReturnExpectedStatusCodes()
    {
        await SeedPeriodAsync(2031, 4, "Avril 2031");
        await SeedPendingOvertimeAsync(2031, 4);
        var client = CreateClientWithAuth();

        var incompleteCalcResp = await client.PostAsJsonAsync("/v1/payroll/calculate", new PayrollCalculateRequest(2031, 4, DryRun: false));
        Assert.Equal(HttpStatusCode.BadRequest, incompleteCalcResp.StatusCode);
        Assert.Contains("donnees_incompletes", await incompleteCalcResp.Content.ReadAsStringAsync());

        var missingPeriodResp = await client.PostAsJsonAsync("/v1/payroll/calculate", new PayrollCalculateRequest(2099, 1, DryRun: false));
        Assert.Equal(HttpStatusCode.BadRequest, missingPeriodResp.StatusCode);
        Assert.Contains("period_not_found", await missingPeriodResp.Content.ReadAsStringAsync());

        var targetedNoMatriculesResp = await client.PostAsJsonAsync(
            "/v1/payroll/calculate/targeted",
            new PayrollTargetedCalculateRequest(2031, 4, new List<string>(), DryRun: true));
        Assert.Equal(HttpStatusCode.BadRequest, targetedNoMatriculesResp.StatusCode);
        Assert.Contains("no_matricules", await targetedNoMatriculesResp.Content.ReadAsStringAsync());

        var previewResp = await client.PostAsJsonAsync(
            "/v1/calculations/preview",
            new
            {
                formula = "SALAIRE_BASE * 0.075",
                context = new Dictionary<string, decimal> { ["SALAIRE_BASE"] = 5_000_000m }
            });
        Assert.Equal(HttpStatusCode.OK, previewResp.StatusCode);
        Assert.Contains("375000", await previewResp.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task PayrollManager_Payments_ReturnExpectedStatusCodes()
    {
        var periodId = await SeedPeriodWithValidatedPayslipsAndBankAsync(2031, 5, "Mai 2031");
        var client = CreateClientWithAuth();

        var banksResp = await client.GetAsync($"/v1/payments/banks?periodId={periodId}");
        Assert.Equal(HttpStatusCode.OK, banksResp.StatusCode);
        Assert.Contains("BGFI", await banksResp.Content.ReadAsStringAsync());

        var batchesResp = await client.GetAsync($"/v1/payments/batches?periodId={periodId}");
        Assert.Equal(HttpStatusCode.OK, batchesResp.StatusCode);

        var invalidFormatResp = await client.PostAsJsonAsync(
            "/v1/payments/batches",
            new CreatePaymentBatchRequest(periodId, "BGFI", "SINGA"));
        Assert.Equal(HttpStatusCode.BadRequest, invalidFormatResp.StatusCode);
        Assert.Contains("invalid_format", await invalidFormatResp.Content.ReadAsStringAsync());

        var noPayslipResp = await client.PostAsJsonAsync(
            "/v1/payments/batches",
            new CreatePaymentBatchRequest(periodId, "UBA", "XML"));
        Assert.Equal(HttpStatusCode.BadRequest, noPayslipResp.StatusCode);
        Assert.Contains("no_payslips", await noPayslipResp.Content.ReadAsStringAsync());
    }

    private async Task SeedBaseDataAsync()
    {
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();

        await conn.ExecuteAsync(@"
            INSERT INTO core.organization (id, code, name)
            VALUES (1, 'SEEG', 'SEEG')
            ON CONFLICT (id) DO NOTHING;

            INSERT INTO core.work_unit (id, org_id, code, name)
            VALUES (993001, 1, 'TEST-GP-SECTOR', 'Secteur Test GP')
            ON CONFLICT (id) DO NOTHING;

            INSERT INTO pay.rubrique (code, label_fr, classification, template, section, display_order)
            VALUES ('TEST_GP_BASE', 'Base test GP', 'GAIN_IMP', 'amount', 'GAIN_IMP', 1)
            ON CONFLICT (code) DO NOTHING;

            INSERT INTO time_.overtime_types (code, label, rate_percent)
            VALUES ('SFR_AMT_SUN_OVERTIME_R1', 'Test heures dimanche', 140)
            ON CONFLICT (code) DO NOTHING;

            INSERT INTO hr.person (id, org_id, family_name, first_name, nationality, email)
            VALUES
                (@EmployeeId, 1, 'Payroll', 'Agent One', 'GA', 'payroll-agent-one@seeg.ga'),
                (@OtherEmployeeId, 1, 'Payroll', 'Agent Two', 'GA', 'payroll-agent-two@seeg.ga')
            ON CONFLICT (id) DO UPDATE SET
                family_name = EXCLUDED.family_name,
                first_name = EXCLUDED.first_name;

            INSERT INTO hr.employee (id, org_id, matricule, status, first_hire_date)
            VALUES
                (@EmployeeId, 1, @Matricule, 'active', DATE '2020-01-01'),
                (@OtherEmployeeId, 1, @OtherMatricule, 'active', DATE '2020-01-01')
            ON CONFLICT (id) DO UPDATE SET
                matricule = EXCLUDED.matricule,
                status = EXCLUDED.status;

            DELETE FROM hr.assignment
            WHERE employee_id IN (@EmployeeId, @OtherEmployeeId);

            INSERT INTO hr.assignment (employee_id, work_unit_id, manager_id, base_salary, fte_ratio, effective_period)
            VALUES
                (@EmployeeId, 993001, NULL, 500000, 1.0, daterange(DATE '2020-01-01', NULL::date)),
                (@OtherEmployeeId, 993001, NULL, 600000, 1.0, daterange(DATE '2020-01-01', NULL::date));",
            new { EmployeeId, OtherEmployeeId, Matricule, OtherMatricule });
    }

    private async Task<long> SeedPeriodAsync(int year, int month, string label)
    {
        await SeedBaseDataAsync();
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();

        return await conn.ExecuteScalarAsync<long>(@"
            DELETE FROM pay.payment
            WHERE batch_id IN (SELECT id FROM pay.payment_batch WHERE period_id IN (SELECT id FROM pay.period WHERE label = @label));

            DELETE FROM pay.payment_batch
            WHERE period_id IN (SELECT id FROM pay.period WHERE label = @label);

            DELETE FROM pay.payment
            WHERE payslip_id IN (
                SELECT ps.id
                FROM pay.payslip ps
                JOIN pay.period pe ON pe.id = ps.period_id
                WHERE pe.label = @label
            );

            DELETE FROM pay.payslip_line
            WHERE payslip_id IN (
                SELECT ps.id
                FROM pay.payslip ps
                JOIN pay.period pe ON pe.id = ps.period_id
                WHERE pe.label = @label
            );

            DELETE FROM pay.payslip
            WHERE period_id IN (SELECT id FROM pay.period WHERE label = @label);

            DELETE FROM rules.calculation_run
            WHERE period_id IN (SELECT id FROM pay.period WHERE label = @label);

            DELETE FROM pay.period WHERE label = @label;

            INSERT INTO pay.period (org_id, label, period_start, period_end, pay_date, frequency, status)
            VALUES (1, @label, make_date(@year, @month, 1), make_date(@year, @month, 28), make_date(@year, @month, 25), 'monthly', 'open')
            RETURNING id", new { year, month, label });
    }

    private async Task<long> SeedPeriodWithDraftPayslipsAsync(int year, int month, string label)
    {
        var periodId = await SeedPeriodAsync(year, month, label);
        await SeedPayslipAsync(periodId, EmployeeId, Matricule, "Payroll Agent One", "draft");
        await SeedPayslipAsync(periodId, OtherEmployeeId, OtherMatricule, "Payroll Agent Two", "draft");
        return periodId;
    }

    private async Task<long> SeedPeriodWithValidatedPayslipsAndBankAsync(int year, int month, string label)
    {
        var periodId = await SeedPeriodAsync(year, month, label);
        await SeedPayslipAsync(periodId, EmployeeId, Matricule, "Payroll Agent One", "validated");

        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();
        await conn.ExecuteAsync(@"
            INSERT INTO hr.bank_account (employee_id, bank_code, bank_name, iban, rib, holder_name, is_primary, effective_period)
            VALUES (@EmployeeId, 'BGFI', 'BGFI', 'GA214000000000000000000001', 'RIB-TEST-GP-001', 'Payroll Agent One', true, daterange(DATE '2020-01-01', NULL::date))",
            new { EmployeeId });
        return periodId;
    }

    private async Task<long> SeedPayslipAsync(long periodId, long employeeId, string matricule, string fullName, string status)
    {
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();

        var payslipId = await conn.ExecuteScalarAsync<long>(@"
            DELETE FROM pay.payslip_line
            WHERE payslip_id IN (
                SELECT id FROM pay.payslip WHERE period_id = @periodId AND employee_id = @employeeId
            );

            INSERT INTO pay.payslip (org_id, period_id, employee_id, matricule, full_name, total_brut, net_a_payer, status, calculated_by, source)
            VALUES (1, @periodId, @employeeId, @matricule, @fullName, 500000, 425000, @status, 'test', 'manual')
            ON CONFLICT (period_id, employee_id)
            DO UPDATE SET status = @status, total_brut = 500000, net_a_payer = 425000, full_name = @fullName
            RETURNING id", new { periodId, employeeId, matricule, fullName, status });

        await conn.ExecuteAsync(@"
            INSERT INTO pay.payslip_line (payslip_id, rubrique_code, amount, section, source)
            VALUES (@payslipId, 'TEST_GP_BASE', 500000, 'GAIN_IMP', 'manual')",
            new { payslipId });

        return payslipId;
    }

    private async Task SeedPendingOvertimeAsync(int year, int month)
    {
        await SeedBaseDataAsync();
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();

        await conn.ExecuteAsync(@"
            DELETE FROM time_.overtime
            WHERE employee_id = @EmployeeId
              AND work_date = make_date(@year, @month, 10)
              AND motif = 'HS pending test';

            INSERT INTO time_.overtime (employee_id, work_date, rate_code, hours, status, motif, start_time, end_time)
            VALUES (@EmployeeId, make_date(@year, @month, 10), 'SFR_AMT_SUN_OVERTIME_R1', 2.00, 'Nouvelle', 'HS pending test', TIME '08:00', TIME '10:00')",
            new { EmployeeId, year, month });
    }

    private async Task SeedRunningCalculationAsync(long periodId)
    {
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();

        await conn.ExecuteAsync(@"
            INSERT INTO rules.calculation_run (period_id, status, dry_run, triggered_by, started_at)
            VALUES (@periodId, 'running', false, 'test', now())", new { periodId });
    }

    private static async Task<long> ReadFirstArrayItemIdAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement.EnumerateArray().First().GetProperty("id").GetInt64();
    }
}
