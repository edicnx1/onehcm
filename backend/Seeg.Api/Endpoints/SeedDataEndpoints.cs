using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using System.Security.Claims;

namespace Seeg.Api.Endpoints;

public static class SeedDataEndpoints
{
    public static void Map(WebApplication app)
    {
        app.MapPost("/v1/debug/seed", async (
            [FromServices] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            await using var tx = await conn.BeginTransactionAsync();

            try
            {
                // 1. Get all active employees
                var employees = (await conn.QueryAsync<long>("SELECT id FROM hr.employee WHERE status = 'active'")).ToList();

                foreach (var empId in employees)
                {
                    // 2. Seed Leave Balances (CP, Vaccances, Maternite, Maladie)
                    await conn.ExecuteAsync(@"
                        INSERT INTO time_.leave_balance (employee_id, leave_type, accrued_days, used_days, as_of_date)
                        VALUES (@empId, 'CP', 45.0, 0, '2026-05-01'),
                               (@empId, 'Vaccances', 30.0, 0, '2026-05-01'),
                               (@empId, 'Maternité', 120.0, 0, '2026-05-01'),
                               (@empId, 'Maladie', 30.0, 0, '2026-05-01')
                        ON CONFLICT (employee_id, leave_type, as_of_date) DO UPDATE SET accrued_days = EXCLUDED.accrued_days", 
                        new { empId }, tx);

                    // 3. Seed 3 Leave Requests (1 Approuvée, 1 En Attente, 1 Rejetée)
                    await conn.ExecuteAsync(@"
                        INSERT INTO time_.absence (employee_id, absence_type, period, days_count, is_paid, status, motif)
                        VALUES 
                          (@empId, 'CP', daterange('2026-04-01', '2026-04-05', '[]'), 5, true, 'APPROUVE', 'Congé passé'),
                          (@empId, 'Vaccances', daterange('2026-06-01', '2026-06-05', '[]'), 5, true, 'EN_ATTENTE', 'Vacances été'),
                          (@empId, 'CP', daterange('2026-03-01', '2026-03-02', '[]'), 2, true, 'REJETE', 'Besoin de service')
                        ON CONFLICT DO NOTHING", new { empId }, tx);

                    // 4. Seed Overtime with comments for the new workflow
                    if (empId % 3 == 0)
                    {
                        await conn.ExecuteAsync(@"
                            INSERT INTO time_.overtime (employee_id, work_date, rate_code, hours, status, motif, commentaire_chef)
                            VALUES (@empId, '2026-05-10', 'HS150', 4.5, 'EN_ATTENTE_EMPLOYE', 'Maintenance exceptionnelle', 'Merci de confirmer par un commentaire')
                            ON CONFLICT DO NOTHING", new { empId }, tx);
                    }

                    // 5. Seed 3 Payslips for all agents
                    for (int i = 1; i <= 3; i++)
                    {
                        await conn.ExecuteAsync(@"
                            INSERT INTO pay.payslip (org_id, period_id, employee_id, matricule, full_name, total_brut, net_a_payer, status, source)
                            VALUES (1, @i, @empId, @empId::text, 'Agent ' || @empId, 1200000, 950000, 'validated', 'meta4')
                            ON CONFLICT (period_id, employee_id) DO NOTHING", new { empId, i }, tx);
                    }

                    // 6. Seed a welcome notification
                    await conn.ExecuteAsync(@"
                        INSERT INTO core.app_notifications (user_id, title, message, type)
                        VALUES (@empId::text, 'Bienvenue', 'Votre portail RH est prêt.', 'info')
                        ON CONFLICT DO NOTHING", new { empId = empId.ToString() }, tx);
                }

                await tx.CommitAsync();
                return Results.Ok(new { message = "Seeding completed successfully", agents_processed = employees.Count });
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync();
                return Results.Problem(ex.Message);
            }
        })
        .WithTags("Debug")
        .WithGroupName("system");

        app.MapGet("/v1/debug/me", (ClaimsPrincipal u) => 
        {
            return Results.Ok(new {
                u.Identity?.IsAuthenticated,
                Claims = u.Claims.Select(c => new { c.Type, c.Value }).ToList(),
                Roles = u.Roles().ToList()
            });
        }).WithTags("Debug");
    }
}
