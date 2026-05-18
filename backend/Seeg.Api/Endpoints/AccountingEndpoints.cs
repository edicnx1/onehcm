using System.Security.Claims;
using System.Text;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Services;

namespace Seeg.Api.Endpoints;

public static class AccountingEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        var acc = g.MapGroup("/accounting")
                   .WithTags("DFC | Comptabilité & Virements")
                   .WithGroupName("dfc")
                   .RequireAuthorization(RbacPolicies.IsDfc);

        // --- GL Accounts ---
        
        acc.MapGet("/accounts", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, code, label_fr AS LabelFr, type 
                FROM pay.gl_account 
                WHERE org_id = 1
                ORDER BY code");
            return Results.Ok(rows);
        }).WithTags("DFC | Comptabilité & Virements")
          .WithSummary("Lister les comptes comptables")
          .WithDescription("Récupère le plan comptable utilisé pour l'imputation de la paie.");

        acc.MapPost("/accounts", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromBody] CreateGlAccountRequest req) =>
        {
            var userId = http.User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";
            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var id = await conn.ExecuteScalarAsync<long>(@"
                    INSERT INTO pay.gl_account (org_id, code, label_fr, type)
                    VALUES (1, @Code, @LabelFr, @Type)
                    RETURNING id", new { req.Code, req.LabelFr, req.Type });
                await LogAsync(conn, userId, "ACCOUNTING", "CREATE_ACC", $"Compte {req.Code} créé");
                return Results.Created($"/v1/accounting/accounts/{id}", new { id });
            }
            catch (PostgresException ex) when (ex.SqlState == "23505")
            {
                return Results.Conflict(new ApiError("conflict", "Ce code de compte existe déjà."));
            }
        }).WithTags("DFC | Comptabilité & Virements")
          .WithSummary("Créer un compte comptable")
          .WithDescription("Ajoute un nouveau compte au plan comptable.");

        acc.MapPut("/accounts/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            long id,
            [FromBody] UpdateGlAccountRequest req) =>
        {
            var userId = http.User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync(@"
                UPDATE pay.gl_account SET label_fr = @LabelFr, type = @Type 
                WHERE id = @id", new { id, req.LabelFr, req.Type });
            if (rows == 0) return Results.NotFound();
            await LogAsync(conn, userId, "ACCOUNTING", "UPDATE_ACC", $"Compte {id} modifié");
            return Results.NoContent();
        }).WithTags("DFC | Comptabilité & Virements")
          .WithSummary("Modifier un compte")
          .WithDescription("Met à jour le libellé ou le type d'un compte existant.");

        // --- GL Postings ---

        acc.MapGet("/postings", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long? periodId = null,
            [FromQuery] long? accountId = null) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, period_id AS PeriodId, payslip_id AS PayslipId, account_id AS AccountId, 
                       debit_amount AS DebitAmount, credit_amount AS CreditAmount, 
                       cost_center AS CostCenter, work_unit_code AS WorkUnitCode, posted_at AS PostedAt
                FROM pay.gl_posting
                WHERE (@periodId::bigint IS NULL OR period_id = @periodId::bigint)
                  AND (@accountId::bigint IS NULL OR account_id = @accountId::bigint)
                ORDER BY posted_at DESC", new { periodId, accountId });
            
            var items = rows.Select(r => new GlPostingDto(
                (long)r.id, (long)r.periodid, (long?)r.payslipid, (long)r.accountid,
                (decimal)r.debitamount, (decimal)r.creditamount, (string?)r.costcenter,
                (string?)r.workunitcode, (DateTime)r.postedat)).ToList();
            return Results.Ok(items);
        }).WithTags("DFC | Comptabilité & Virements")
          .WithSummary("Consulter les écritures")
          .WithDescription("Récupère les écritures comptables (OD de paie) générées par le système.");

        // GET /v1/accounting/export
        acc.MapGet("/export", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long periodId) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            var period = await conn.QueryFirstOrDefaultAsync("SELECT label FROM pay.period WHERE id = @periodId", new { periodId });
            if (period == null) return Results.NotFound();

            var rows = await conn.QueryAsync(@"
                SELECT p.posted_at, a.code AS account_code, a.label_fr AS account_label, 
                       p.debit_amount, p.credit_amount, p.cost_center, p.work_unit_code,
                       ps.matricule, ps.full_name
                FROM pay.gl_posting p
                JOIN pay.gl_account a ON a.id = p.account_id
                LEFT JOIN pay.payslip ps ON ps.id = p.payslip_id
                WHERE p.period_id = @periodId
                ORDER BY p.posted_at, a.code", new { periodId });

            var sb = new StringBuilder();
            sb.AppendLine("Date;Compte;Libelle;Debit;Credit;Section;Unite;Matricule;Employe");
            foreach (var r in rows)
            {
                sb.AppendLine($"{r.posted_at:dd/MM/yyyy};{r.account_code};{r.account_label};{r.debit_amount};{r.credit_amount};{r.cost_center};{r.work_unit_code};{r.matricule};{r.full_name}");
            }

            var bytes = Encoding.UTF8.GetBytes(sb.ToString());
            return Results.File(bytes, "text/csv", $"Journal_Paie_{period.label.Replace(" ", "_")}.csv");
        }).WithTags("DFC | Comptabilité & Virements")
          .WithSummary("Exporter le journal de paie (CSV)")
          .WithDescription("Génère un fichier CSV contenant toutes les écritures comptables pour une période donnée.");

        // GET /v1/accounting/export/pdf
        acc.MapGet("/export/pdf", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromServices] AccountingPdfService pdfService,
            [FromQuery] long periodId) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            var period = await conn.QueryFirstOrDefaultAsync("SELECT label FROM pay.period WHERE id = @periodId", new { periodId });
            if (period == null) return Results.NotFound();

            var rows = await conn.QueryAsync(@"
                SELECT p.posted_at, a.code AS account_code, a.label_fr AS account_label, 
                       p.debit_amount, p.credit_amount, p.work_unit_code,
                       ps.matricule, ps.full_name
                FROM pay.gl_posting p
                JOIN pay.gl_account a ON a.id = p.account_id
                LEFT JOIN pay.payslip ps ON ps.id = p.payslip_id
                WHERE p.period_id = @periodId
                ORDER BY p.posted_at, a.code", new { periodId });

            var pdfBytes = await pdfService.GenerateJournalAsync((string)period.label, rows);
            return Results.File(pdfBytes, "application/pdf", $"Journal_Paie_{period.label.Replace(" ", "_")}.pdf");
        }).WithTags("DFC | Comptabilité & Virements")
          .WithSummary("Exporter le journal de paie (PDF)")
          .WithDescription("Génère un document PDF officiel contenant toutes les écritures comptables pour une période donnée.");
    }

    private static async Task LogAsync(NpgsqlConnection conn, string actorId, string module, string action, string details)
    {
        await conn.ExecuteAsync(@"
            INSERT INTO audit.event_log (actor_user_id, actor_role, target_kind, action, note)
            VALUES (@actorId, 'ADMIN_SIRH', @module, @action, @details)",
            new { actorId, module, action, details });
    }
}
