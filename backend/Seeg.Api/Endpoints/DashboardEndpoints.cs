using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;

namespace Seeg.Api.Endpoints;

public static class DashboardEndpoints
{
    public static void Map(RouteGroupBuilder v1)
    {
        var g = v1.MapGroup("/dashboard")
                  .WithTags("Admin SIRH | Tableaux de Bord")
                  .WithGroupName("sirh")
                  .RequireAuthorization(RbacPolicies.IsAdmin);

        // Module 1: Dashboard KPIs
        g.MapGet("/admin/kpis", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            // Note: Since 'dsi_external_files' might not exist yet, we mock the last two values
            // based on the backlog.
            var sql = @"
                SELECT 
                    (SELECT count(*) FROM hr.employee WHERE status = 'active') AS employees_total,
                    (SELECT count(*) FROM hr.employee WHERE status = 'suspended') AS employees_to_activate,
                    (SELECT count(*) FROM core.external_file WHERE status = 'DISPONIBLE') AS files_to_integrate,
                    (SELECT count(*) FROM core.legal_document WHERE status = 'EN_ATTENTE') AS external_files_pending;
            ";
            
            var row = await conn.QueryFirstOrDefaultAsync(sql);

            var kpis = new KpiSummary(
                EmployeesTotal: (int)(row?.employees_total ?? 0),
                EmployeesToActivate: (int)(row?.employees_to_activate ?? 0),
                FilesToIntegrate: (int)(row?.files_to_integrate ?? 0),
                ExternalFilesPending: (int)(row?.external_files_pending ?? 0)
            );

            return Results.Ok(kpis);
        })
        .RequireAuthorization(RbacPolicies.IsAdmin)
        .WithTags("Admin SIRH | Tableaux de Bord")
        .WithSummary("Consulter les KPIs")
        .WithDescription("Récupère les indicateurs de performance du SIRH.")
        .CacheOutput(c => c.Expire(TimeSpan.FromSeconds(60)));

        // Module 1: Alerts
        g.MapGet("/admin/alerts", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            // For now, return a mocked list of alerts as the alert engine isn't fully defined
            var alerts = new List<AlertDto>
            {
                new AlertDto("a1", "Fichiers externes en attente", "Warning", "3 fichiers SINGA en attente d'intégration", DateTime.UtcNow)
            };

            return Results.Ok(alerts);
        })
        .RequireAuthorization(RbacPolicies.IsAdmin)
        .WithTags("Admin SIRH | Tableaux de Bord")
        .WithSummary("Alertes système")
        .WithDescription("Récupère les alertes administratives et les erreurs d'intégration.");

        // --- Employee Dashboard ---
        v1.MapGet("/me/dashboard", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var empId = http.User.EmployeeId();
            if (empId == 0) return Results.Unauthorized();

            await using var conn = await db.OpenConnectionAsync();
            
            var kpis = await conn.QueryFirstOrDefaultAsync(@"
                SELECT 
                    (SELECT COALESCE(sum(balance_days), 0) FROM time_.leave_balance WHERE employee_id = @empId AND date_part('year', as_of_date) = date_part('year', CURRENT_DATE)) as LeaveBalance,
                    (SELECT COALESCE(sum(hours), 0) FROM time_.overtime WHERE employee_id = @empId AND status = 'Valide' AND date_trunc('month', work_date) = date_trunc('month', CURRENT_DATE)) as OvertimeMonth,
                    (SELECT id FROM pay.payslip WHERE employee_id = @empId ORDER BY id DESC LIMIT 1) as LastPayslipId
            ", new { empId });

            return Results.Ok(new {
                leaveBalance = Convert.ToDecimal(kpis?.leavebalance ?? 0),
                overtimeMonth = Convert.ToDecimal(kpis?.overtimemonth ?? 0),
                lastPayslipId = kpis?.lastpayslipid != null ? Convert.ToInt64(kpis.lastpayslipid) : (long?)null
            });
        }).RequireAuthorization()
          .WithTags("Portail Agent | Dashboard")
          .WithGroupName("employee")
          .WithSummary("Tableau de bord de l'agent")
          .WithDescription("Récupère les KPIs personnels de l'agent (solde congés, heures supp validées, dernier bulletin).");
    }
}
