using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Features.Audit;

namespace Seeg.Api.Endpoints;

public static class CasiEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        var casi = g.MapGroup("/casi")
                    .WithTags("Gestion DFC | Prêts CASI")
                    .RequireAuthorization();

        // --- Helper pour Multipart & JSON ---
        async Task<CreateCasiLoanRequest?> ReadCreateCasiLoanRequestAsync(HttpContext http)
        {
            if (http.Request.HasFormContentType)
            {
                var form = await http.Request.ReadFormAsync();
                return new CreateCasiLoanRequest(
                    MontantDevis: decimal.TryParse(form["montantDevis"], out var m) ? m : 0,
                    Date: DateOnly.TryParse(form["date"], out var d) ? d : DateOnly.FromDateTime(DateTime.Today),
                    NbMois: int.TryParse(form["nbMois"], out var nb) ? nb : null,
                    Justification: form["justification"].ToString()
                );
            }
            return await http.Request.ReadFromJsonAsync<CreateCasiLoanRequest>();
        }

        // --- Portail Agent ---
        casi.MapGet("/my-loans", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var empId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            var rows = (await conn.QueryAsync(@"
                SELECT id, employee_id, montant_devis as MontantDevis, date_demande as DateDemande, 
                       status, motif_refus as MotifRefus, decided_at as DecidedAt,
                       unite, nb_mois as NbMois, justification, created_at, updated_at
                FROM pay.casi_loan_request
                WHERE employee_id = @empId
                ORDER BY date_demande DESC", new { empId })).ToList();

            return Results.Ok(rows.Select(r => {
                var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                return new CasiLoanRequestDto(
                    Convert.ToInt64(d["id"]),
                    Convert.ToInt64(d["employee_id"]),
                    Convert.ToDecimal(d["montantdevis"]),
                    d["datedemande"] is DateOnly doval ? doval : DateOnly.FromDateTime(Convert.ToDateTime(d["datedemande"] ?? DateTime.MinValue)),
                    d["status"]?.ToString() ?? "EN_ATTENTE",
                    d.GetValueOrDefault("motifrefus")?.ToString(),
                    d.GetValueOrDefault("decidedat") as DateTime?,
                    d.GetValueOrDefault("unite")?.ToString(),
                    d.TryGetValue("nbmois", out var nb) && nb != null ? Convert.ToInt32(nb) : null,
                    d.GetValueOrDefault("justification")?.ToString(),
                    d.GetValueOrDefault("created_at") as DateTime?,
                    d.GetValueOrDefault("updated_at") as DateTime?
                );
            }));
        }).WithTags("Portail Agent | Mon Dossier")
          .WithGroupName("employee")
          .WithSummary("Mes demandes CASI")
          .WithDescription("Récupère la liste des demandes de prêts CASI soumises par l'utilisateur connecté.");

        casi.MapPost("/loans", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit) =>
        {
            var req = await ReadCreateCasiLoanRequestAsync(http);
            if (req == null) return Results.BadRequest();

            var empId = http.User.EmployeeId();
            if (empId == 0) return Results.Unauthorized();

            await using var conn = await db.OpenConnectionAsync();
            
            // Auto-retrieval of matricule and unite (agency)
            var info = await conn.QueryFirstOrDefaultAsync(@"
                SELECT e.matricule, u.code as unite
                FROM hr.employee e
                LEFT JOIN hr.assignment a ON a.employee_id = e.id AND a.effective_period @> CURRENT_DATE
                LEFT JOIN core.work_unit u ON u.id = a.work_unit_id
                WHERE e.id = @empId", new { empId });

            var matricule = (string?)info?.matricule;
            var unite = (string?)info?.unite ?? "INCONNU";

            var id = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO pay.casi_loan_request (employee_id, montant_devis, date_demande, status, unite, nb_mois, justification)
                VALUES (@empId, @MontantDevis, @Date, 'EN_ATTENTE', @unite, @NbMois, @Justification)
                RETURNING id",
                new { 
                    empId, 
                    req.MontantDevis, 
                    Date = req.Date.ToDateTime(TimeOnly.MinValue),
                    unite,
                    req.NbMois,
                    req.Justification
                });

            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub(),
                Action = "CREATE_CASI_LOAN",
                EntityName = "CasiLoanRequest",
                EntityId = id.ToString(),
                NewValues = System.Text.Json.JsonSerializer.Serialize(new { req, matricule })
            });

            return Results.Created($"/v1/casi/loans/{id}", new { id, req.MontantDevis });
        }).WithTags("Portail Agent | Mon Dossier")
          .WithGroupName("employee")
          .WithSummary("Demander un prêt CASI")
          .WithDescription("Soumet une nouvelle demande de prêt CASI. Le matricule et l'agence sont récupérés automatiquement via le token de l'agent. Supporte JSON et Multipart.")
          .Accepts<CreateCasiLoanRequest>("application/json", "multipart/form-data");

        // --- Gestion DFC / RH ---
        casi.MapGet("/requests", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long? employee_id) =>
        {
            var u = http.User;
            if (!u.HasAny("admin", "hr", "paie", "DFC") && u.EmployeeId() != employee_id)
                return Results.Forbid();

            const string sql = @"
                SELECT id, employee_id, montant_devis as MontantDevis,
                       status, date_demande as DateDemande, decided_at as DecidedAt, motif_refus as MotifRefus,
                       unite, nb_mois as NbMois, justification, created_at, updated_at
                  FROM pay.casi_loan_request
                  WHERE (@employee_id::bigint IS NULL OR employee_id = @employee_id)
                  ORDER BY id DESC";

            await using var conn = await db.OpenConnectionAsync();
            var rows = (await conn.QueryAsync(sql, new { employee_id })).Select(r => {
                var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                return new CasiLoanRequestDto(
                    Convert.ToInt64(d["id"]),
                    Convert.ToInt64(d["employee_id"]),
                    Convert.ToDecimal(d["montantdevis"]),
                    d["datedemande"] is DateOnly doval ? doval : DateOnly.FromDateTime(Convert.ToDateTime(d["datedemande"] ?? DateTime.MinValue)),
                    d["status"]?.ToString() ?? "EN_ATTENTE",
                    d.GetValueOrDefault("motifrefus")?.ToString(),
                    d.GetValueOrDefault("decidedat") as DateTime?,
                    d.GetValueOrDefault("unite")?.ToString(),
                    d.TryGetValue("nbmois", out var nb) && nb != null ? Convert.ToInt32(nb) : null,
                    d.GetValueOrDefault("justification")?.ToString(),
                    d.GetValueOrDefault("created_at") as DateTime?,
                    d.GetValueOrDefault("updated_at") as DateTime?
                );
            });

            return Results.Ok(rows);
        }).WithTags("DFC | Prêts CASI")
          .WithGroupName("dfc")
          .WithSummary("Lister les demandes CASI (DFC)")
          .WithDescription("Récupère toutes les demandes CASI filtrables par employé. Utilisé par la Direction Financière.");

        casi.MapPatch("/loans/{id:long}/decide", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id,
            [FromBody] DecideCasiLoanRequest req) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            
            var rows = await conn.ExecuteAsync(@"
                UPDATE pay.casi_loan_request 
                SET status = @Decision, 
                    motif_refus = @Motif, 
                    decided_at = now(), 
                    decided_by = @userId 
                WHERE id = @id", 
                new { id, req.Decision, Motif = req.MotifRefus, userId });

            if (rows == 0) return Results.NotFound();

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "DECIDE",
                EntityName = "CasiLoan",
                EntityId = id.ToString(),
                NewValues = req.Decision
            });

            return Results.Ok();
        }).RequireAuthorization(p => p.RequireRole("admin", "hr", "DFC"))
          .WithTags("DFC | Prêts CASI")
          .WithGroupName("dfc")
          .WithSummary("Décider sur un prêt (DFC)")
          .WithDescription("Permet à la DFC d'approuver (VALIDE) ou rejeter (REFUSE) une demande de prêt CASI.");
    }
}
