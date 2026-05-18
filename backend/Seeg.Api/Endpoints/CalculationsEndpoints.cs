using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Engine;
using Seeg.Engine.Dsl;
using Seeg.Engine.Runner;

namespace Seeg.Api.Endpoints;

public static class CalculationsEndpoints
{
    public static void Map(RouteGroupBuilder v1)
    {
        var g = v1.MapGroup("/calculations")
                  .WithTags("Gestionnaire Paie | Préparation & Calcul")
                  .WithGroupName("paie");

        // POST /v1/calculations/preview
        g.MapPost("/preview", (
            [FromBody] PreviewRequest req) =>
        {
            try
            {
                var f = CompiledFormula.Parse("preview", 1, req.Formula);
                var inputs = (req.Context ?? new())
                    .ToDictionary(kv => kv.Key, kv => Value.Of(kv.Value), StringComparer.Ordinal);
                var v = f.Evaluate(new EvalContext(inputs));
                return Results.Ok(new PreviewResponse(true, v.AsNumber(), null));
            }
            catch (Exception ex) when (ex is ParseException or LexException or EvalException)
            {
                return Results.Ok(new PreviewResponse(false, 0, ex.Message));
            }
        }).RequireAuthorization(RbacPolicies.CanRunPayroll)
          .WithName("PreviewFormula")
          .WithTags("Gestionnaire Paie | Préparation & Calcul")
          .WithSummary("Tester une formule DSL")
          .WithDescription("Évalue une formule DSL. Corps : `{\"formula\": \"SALAIRE_BASE * 0.075\", \"context\": {\"SALAIRE_BASE\": 450000}}`.");

        // POST /v1/calculations/run
        g.MapPost("/run", async (
            HttpContext http,
            NpgsqlDataSource db,
            PayslipBuilder builder,
            [FromBody] CalculateRequest req) =>
        {
            try {
                var id = req.PeriodId; 
                await using var conn = await db.OpenConnectionAsync();
                var period = await conn.QueryFirstOrDefaultAsync<(long Id, string Label, DateOnly PayDate, DateOnly StartDate, DateOnly EndDate)?>(@"
                    SELECT id, label, pay_date, period_start, period_end FROM pay.period WHERE id=@id", new { id });
                
                if (period is null) return Results.NotFound(new ApiError("not_found", "period"));

                var dryRun = req.DryRun ?? false;
                var runId = await conn.QuerySingleAsync<long>(@"
                    INSERT INTO rules.calculation_run (period_id, status, dry_run, triggered_by)
                    VALUES (@id, 'running', @dry, @who) RETURNING id", 
                    new { id, dry = dryRun, who = http.User.Sub() ?? "system" });

                var employeeIds = req.Employees ?? new List<long>();
                if (employeeIds.Count == 0)
                {
                    employeeIds = (await conn.QueryAsync<long>(@"
                        SELECT employee_id FROM hr.assignment 
                        WHERE upper_inf(effective_period) AND org_id = 1")).ToList();
                }

                var who = http.User.Sub() ?? "system";
                _ = Task.Run(async () =>
                {
                    using var scopeConn = await db.OpenConnectionAsync();
                    int ok = 0, err = 0;
                    foreach (var empId in employeeIds)
                    {
                        try {
                            var inputs = new PayslipInputs(
                                empId, 
                                id, 
                                period.Value.PayDate, 
                                period.Value.StartDate, 
                                period.Value.EndDate,
                                new Dictionary<string, Value>());

                            var result = await builder.BuildAsync(inputs);
                            if (!dryRun) {
                                await using var tx = await scopeConn.BeginTransactionAsync();
                                try {
                                    // Fetch employee meta for schema constraints
                                    var meta = await scopeConn.QueryFirstOrDefaultAsync(@"
                                        SELECT e.org_id, e.matricule, p.family_name || ' ' || p.first_name as full_name
                                        FROM hr.employee e JOIN hr.person p ON e.id = p.id WHERE e.id = @empId", new { empId }, tx);

                                    if (meta == null) throw new Exception($"Employee {empId} meta not found");

                                    var totalBrut = result.Lines
                                        .Where(l => l.Section == "GAIN_IMP" || l.Section == "GAIN_NIMP")
                                        .Sum(l => l.Amount);

                                    var psId = await scopeConn.QuerySingleAsync<long>(@"
                                        INSERT INTO pay.payslip (
                                            org_id, period_id, employee_id, matricule, full_name, 
                                            total_brut, net_a_payer, status, calculated_by, source
                                        )
                                        VALUES (
                                            @orgId, @pId, @empId, @mat, @name, 
                                            @brut, @net, 'draft', @who, 'engine'
                                        ) RETURNING id",
                                        new { 
                                            orgId = (short)meta.org_id, 
                                            pId = id, 
                                            empId, 
                                            mat = (string)meta.matricule, 
                                            name = (string)meta.full_name,
                                            brut = totalBrut,
                                            net = result.NetAPayer,
                                            who = who
                                        }, tx);
                                    
                                    foreach(var line in result.Lines) {
                                        await scopeConn.ExecuteAsync(@"
                                            INSERT INTO pay.payslip_line (payslip_id, rubrique_code, amount, section, source)
                                            VALUES (@psId, @code, @amt, @sec, 'engine')",
                                            new { psId, code = line.RubriqueCode, amt = line.Amount, sec = line.Section }, tx);
                                    }
                                    await tx.CommitAsync();
                                } catch (Exception) {
                                    await tx.RollbackAsync();
                                    throw;
                                }
                            }
                            
                            await scopeConn.ExecuteAsync(@"
                                INSERT INTO rules.calculation_run_employee (run_id, employee_id, status, net_a_payer)
                                VALUES (@r, @e, 'ok', @net)", new { r = runId, e = empId, net = result.NetAPayer });
                            ok++;
                        }
                        catch (Exception ex) {
                            await scopeConn.ExecuteAsync(@"
                                INSERT INTO rules.calculation_run_employee (run_id, employee_id, status, error_message)
                                VALUES (@r, @e, 'error', @msg)", new { r = runId, e = empId, msg = ex.Message });
                            err++;
                        }
                    }
                    await scopeConn.ExecuteAsync(@"
                        UPDATE rules.calculation_run SET status = 'succeeded', finished_at = now(), 
                        employees_count = @n, errors_count = @e WHERE id = @r", 
                        new { r = runId, n = ok + err, e = err });
                });

                return Results.Created($"/v1/calculations/runs/{runId}", new { runId });
            } catch (Exception ex) {
                Console.WriteLine($"[FATAL] Calculation Run Error: {ex}");
                return Results.InternalServerError(new { message = ex.Message, detail = ex.ToString() });
            }
        }).RequireAuthorization(RbacPolicies.CanRunPayroll)
          .WithTags("Gestionnaire Paie | Préparation & Calcul")
          .WithSummary("Lancer un calcul de paie")
          .ExcludeFromDescription()
          .WithDescription("Déclenche le calcul asynchrone des bulletins de paie pour une période donnée. Retourne immédiatement un identifiant de run (runId) pour le suivi de la progression.");

        // GET /v1/calculations/runs/{id}
        g.MapGet("/runs/{id:long}", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db, long id) =>
        {
            try {
                await using var conn = await db.OpenConnectionAsync();
                var run = await conn.QueryFirstOrDefaultAsync(@"
                    SELECT id, period_id, status, employees_count, errors_count, dry_run 
                    FROM rules.calculation_run WHERE id=@id", new { id });
                
                if (run is null) return Results.NotFound();

                var sampleRows = await conn.QueryAsync(@"
                    SELECT employee_id as EmployeeId, status as Status, 
                           net_a_payer::float as NetAPayer, 
                           net_a_payer_ref::float as NetAPayerRef, 
                           (COALESCE(net_a_payer, 0) - COALESCE(net_a_payer_ref, 0))::float as Delta, 
                           error_message as ErrorMessage
                    FROM rules.calculation_run_employee 
                    WHERE run_id = @id 
                    ORDER BY ABS(COALESCE(net_a_payer, 0) - COALESCE(net_a_payer_ref, 0)) DESC
                    LIMIT 50", new { id });

                return Results.Ok(new { 
                    run = new CalculationRunSummary(
                        (long)run.id, (long)run.period_id,
                        (int?)run.employees_count ?? 0,
                        ((int?)run.employees_count ?? 0) - ((int?)run.errors_count ?? 0),
                        (int?)run.errors_count ?? 0,
                        (string)run.status, (bool)run.dry_run),
                    sample = sampleRows.ToList()
                });
            } catch (Exception ex) {
                return Results.InternalServerError(new { error = ex.Message });
            }
        }).RequireAuthorization()
          .WithTags("Gestionnaire Paie | Préparation & Calcul")
          .WithSummary("Consulter l'état d'un run de calcul")
          .WithDescription("Permet de suivre la progression d'un calcul de paie via son identifiant (runId). Retourne le statut, le nombre d'employés traités et les éventuelles erreurs.");
    }
}

public sealed record PreviewRequest(string Formula, Dictionary<string, decimal>? Context);
public sealed record PreviewResponse(bool Ok, decimal Value, string? Error);
