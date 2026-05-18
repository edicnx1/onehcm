using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Services;

namespace Seeg.Api.Endpoints;

public static class PeriodsEndpoints
{
    public static void Map(RouteGroupBuilder v1)
    {
        var g = v1.MapGroup("/periods")
                  .WithTags("Gestionnaire Paie | Préparation & Calcul")
                  .WithGroupName("paie")
                  .RequireAuthorization();

        g.MapGet("/", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] string? status,
            [FromQuery] int? year) =>
        {
            const string sql = @"
                SELECT id, label, period_start, period_end, pay_date, frequency, status
                  FROM pay.period
                 WHERE (@status IS NULL OR status=@status)
                   AND (@year IS NULL OR EXTRACT(YEAR FROM pay_date)=@year)
                 ORDER BY pay_date DESC";
            await using var conn = await db.OpenConnectionAsync();
            var rows = (await conn.QueryAsync(sql, new { status, year })).ToList();
            
            var result = rows.Select(r => {
                var d = (IDictionary<string, object>)r;
                return new Period(
                    Convert.ToInt64(d["id"]),
                    d["label"]?.ToString() ?? "",
                    ToDateOnly(d["period_start"]),
                    ToDateOnly(d["period_end"]),
                    ToDateOnly(d["pay_date"]),
                    d["frequency"]?.ToString() ?? "",
                    d["status"]?.ToString() ?? ""
                );
            });

            return Results.Ok(result);
        }).WithSummary("Lister les périodes de paie")
          .WithDescription("Récupère les périodes (mois) de paie configurées, filtrables par année et statut.")
          .CacheOutput("periods");

        // POST /v1/periods - Create a new pay period
        g.MapPost("/", async (
            HttpContext http,
            NpgsqlDataSource db,
            [FromBody] CreatePeriodRequest req) =>
        {
            var validMonths = new[] { "Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre" };
            var parts = req.Label.Split(' ');
            if (parts.Length != 2 || !validMonths.Contains(parts[0]) || !int.TryParse(parts[1], out int year) || year < 2000 || year > 2100)
            {
                return Results.BadRequest(new ApiError("invalid_label", "Le libellé doit être au format 'Mois Année' (ex: 'Janvier 2026') avec la majuscule."));
            }

            await using var conn = await db.OpenConnectionAsync();
            try
            {
                // Unicité : on vérifie si une période avec le même label existe déjà
                var exists = await conn.ExecuteScalarAsync<bool>(@"
                    SELECT EXISTS(SELECT 1 FROM pay.period 
                    WHERE label = @Label)", req);

                if (exists)
                    return Results.Conflict(new ApiError("period_exists", $"Une période avec le libellé '{req.Label}' existe déjà."));

                var id = await conn.ExecuteScalarAsync<long>(@"
                    INSERT INTO pay.period (org_id, label, period_start, period_end, pay_date, frequency, status)
                    VALUES (1, @Label, @PeriodStart, @PeriodEnd, @PayDate, @Frequency, 'open')
                    RETURNING id", req);

                return Results.Created($"/v1/periods/{id}", new { id, req.Label, Status = "open" });
            }
            catch (Exception ex)
            {
                return Results.Problem(ex.Message);
            }
        }).RequireAuthorization(RbacPolicies.CanRunPayroll)
          .WithSummary("Créer une période de paie")
          .WithDescription("Initialise un nouveau mois de paie. Le libellé doit être strict (ex: 'Janvier 2026').");

        // PUT /v1/periods/{id} - Update a pay period
        g.MapPut("/{id:long}", async (
            HttpContext http,
            NpgsqlDataSource db,
            long id,
            [FromBody] CreatePeriodRequest req) =>
        {
            var validMonths = new[] { "Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre" };
            var parts = req.Label.Split(' ');
            if (parts.Length != 2 || !validMonths.Contains(parts[0]) || !int.TryParse(parts[1], out int year) || year < 2000 || year > 2100)
            {
                return Results.BadRequest(new ApiError("invalid_label", "Le libellé doit être au format 'Mois Année' (ex: 'Janvier 2026')."));
            }

            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var period = await conn.QueryFirstOrDefaultAsync("SELECT status FROM pay.period WHERE id = @id", new { id });
                if (period == null) return Results.NotFound();
                if (period.status == "validated") return Results.BadRequest(new ApiError("period_locked", "Impossible de modifier une période déjà validée."));

                // Vérification unicité (excluant soi-même)
                var exists = await conn.ExecuteScalarAsync<bool>(@"
                    SELECT EXISTS(SELECT 1 FROM pay.period WHERE label = @Label AND id <> @id)", new { req.Label, id });
                if (exists) return Results.Conflict(new ApiError("period_exists", "Une autre période porte déjà ce libellé."));

                await conn.ExecuteAsync(@"
                    UPDATE pay.period 
                    SET label = @Label, period_start = @PeriodStart, period_end = @PeriodEnd, 
                        pay_date = @PayDate, frequency = @Frequency
                    WHERE id = @id", new { req.Label, req.PeriodStart, req.PeriodEnd, req.PayDate, req.Frequency, id });

                return Results.Ok(new { id, req.Label, message = "Période mise à jour." });
            }
            catch (Exception ex)
            {
                return Results.Problem(ex.Message);
            }
        }).RequireAuthorization(RbacPolicies.CanRunPayroll)
          .WithSummary("Modifier une période de paie")
          .WithDescription("Met à jour les dates ou le libellé d'une période ouverte.");

        // POST /v1/periods/{id}/validate
        g.MapPost("/{id:long}/validate", async (
            HttpContext http,
            NpgsqlDataSource db,
            AccountingService accounting,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            // 1. Get all draft payslips for this period
            var payslipIds = (await conn.QueryAsync<long>(
                "SELECT id FROM pay.payslip WHERE period_id = @id AND status = 'draft'", new { id })).ToList();

            if (!payslipIds.Any())
                return Results.BadRequest(new ApiError("no_drafts", "Aucun bulletin en brouillon à valider pour cette période."));

            var actorId = http.User.Sub() ?? "system";

            // 2. Validate each payslip and generate accounting postings
            int count = 0;
            foreach (var psId in payslipIds)
            {
                await conn.ExecuteAsync("UPDATE pay.payslip SET status = 'validated', validated_at = NOW(), validated_by = @actorId WHERE id = @psId", new { psId, actorId });
                await accounting.PostPayslipAsync(psId, actorId);
                count++;
            }

            // 3. Update period status if all validated
            await conn.ExecuteAsync("UPDATE pay.period SET status = 'calculated' WHERE id = @id", new { id });

            return Results.Ok(new { message = $"{count} bulletins validés et imputés en comptabilité.", count });
        }).RequireAuthorization(RbacPolicies.CanValidatePayroll)
          .WithSummary("Valider la période de paie")
          .ExcludeFromDescription()
          .WithDescription("Passe tous les bulletins de la période au statut 'validé' et génère les écritures comptables correspondantes.");
    }

    private static DateOnly ToDateOnly(object? val) => 
        val is DateOnly d ? d :
        val is DateTime dt ? DateOnly.FromDateTime(dt) : 
        val is DateTimeOffset dto ? DateOnly.FromDateTime(dto.DateTime) :
        DateOnly.MinValue;
}
