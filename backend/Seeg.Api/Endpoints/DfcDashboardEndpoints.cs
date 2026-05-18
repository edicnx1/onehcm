using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Storage;
using Seeg.Api.Features.Audit;

namespace Seeg.Api.Endpoints;

public static class DfcDashboardEndpoints
{
    public static void Map(RouteGroupBuilder v1)
    {
        var g = v1.MapGroup("/dashboard/dfc")
                  .WithTags("DFC | Tableaux de Bord")
                  .WithGroupName("dfc")
                  .RequireAuthorization(RbacPolicies.IsDfc);

        // GET /v1/dashboard/dfc/summary
        g.MapGet("/summary", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long periodId) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            var period = await conn.QueryFirstOrDefaultAsync("SELECT label FROM pay.period WHERE id = @periodId", new { periodId });
            if (period == null) return Results.NotFound(new ApiError("not_found", "Période non trouvée"));

            var sql = @"
                SELECT 
                    SUM(total_brut) AS total_brut,
                    SUM(net_a_payer) AS net_a_payer,
                    SUM(total_cot_patr) AS total_cot_patr,
                    SUM(total_irpp) AS total_irpp,
                    COUNT(*) AS count
                FROM pay.payslip
                WHERE period_id = @periodId AND status = 'validated'
            ";
            
            var stats = await conn.QueryFirstOrDefaultAsync(sql, new { periodId });

            var kpis = new DfcSummaryKpis(
                TotalGross: (decimal)(stats?.total_brut ?? 0m),
                TotalNetToPay: (decimal)(stats?.net_a_payer ?? 0m),
                TotalEmployerCharges: (decimal)(stats?.total_cot_patr ?? 0m),
                TotalIrpp: (decimal)(stats?.total_irpp ?? 0m),
                PayslipCount: (long)(stats?.count ?? 0),
                PeriodName: (string)period.label
            );

            return Results.Ok(kpis);
        })
        .WithSummary("Récapitulatif financier")
        .WithDescription("Affiche les masses salariales globales (Brut, Net, Patronal) pour une période donnée.");

        // GET /v1/dashboard/dfc/distribution
        g.MapGet("/distribution", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long periodId,
            [FromQuery] string groupBy = "direction") =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            string column = groupBy.ToLower() switch {
                "direction" => "direction_code",
                "service" => "service_code",
                "unite" => "work_unit_code",
                _ => "direction_code"
            };

            var sql = $@"
                SELECT 
                    {column} AS Name,
                    SUM(total_brut) AS TotalGross,
                    SUM(net_a_payer) AS TotalNet,
                    COUNT(*) AS Count
                FROM pay.payslip
                WHERE period_id = @periodId AND status = 'validated'
                GROUP BY {column}
                ORDER BY TotalGross DESC
            ";
            
            var items = (await conn.QueryAsync<PayrollDistributionItem>(sql, new { periodId })).ToList();
            return Results.Ok(items);
        })
        .WithSummary("Répartition de la masse salariale")
        .WithDescription("Affiche la distribution des coûts par direction, service ou unité de travail.");

        // ──────────────────────────────────────────────────────────────
        // DFC | Fichiers de Virement
        // ──────────────────────────────────────────────────────────────

        // GET /v1/dashboard/dfc/virements — Liste les lots de virement disponibles pour la DFC
        g.MapGet("/virements", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long? periodId = null) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT pb.id, pb.period_id, p.label AS period_label,
                       pb.bank_code, pb.file_format, pb.total_amount, pb.item_count,
                       pb.status, pb.transmitted_at, pb.object_key
                FROM pay.payment_batch pb
                JOIN pay.period p ON p.id = pb.period_id
                WHERE pb.org_id = 1
                  AND pb.object_key IS NOT NULL
                  AND (@periodId::bigint IS NULL OR pb.period_id = @periodId::bigint)
                ORDER BY pb.id DESC", new { periodId });

            var items = rows.Select(r => new {
                id            = (long)r.id,
                period_id     = (long)r.period_id,
                period_label  = (string)r.period_label,
                bank_code     = (string)r.bank_code,
                file_format   = (string)r.file_format,
                total_amount  = (decimal)r.total_amount,
                item_count    = (int)r.item_count,
                status        = (string)r.status,
                transmitted_at = (DateTime?)r.transmitted_at,
                has_file      = r.object_key != null
            }).ToList();

            return Results.Ok(items);
        }).WithTags("DFC | Fichiers de Virement")
          .WithSummary("Lister les fichiers de virement")
          .WithDescription("Récupère la liste des lots de virement XML générés par la paie, disponibles pour la DFC.");

        // GET /v1/dashboard/dfc/virements/{id}/download — Télécharger le fichier
        g.MapGet("/virements/{id:long}/download", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            MinioStorage minio,
            [FromServices] IAuditService audit,
            HttpContext http,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var batch = await conn.QueryFirstOrDefaultAsync(
                "SELECT object_key, bank_code, file_format FROM pay.payment_batch WHERE id = @id AND org_id = 1",
                new { id });

            if (batch == null)
                return Results.NotFound(new ApiError("not_found", "Lot de virement introuvable."));
            if (batch.object_key == null)
                return Results.NotFound(new ApiError("no_file", "Aucun fichier n'a été généré pour ce lot."));

            var ms = await minio.GetStreamAsync(minio.Bucket, (string)batch.object_key);
            if (ms == null || ms.Length == 0)
                return Results.NotFound(new ApiError("storage_error", "Fichier introuvable dans le stockage."));

            // Tracer le téléchargement dans l'audit
            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub() ?? "dfc_agent",
                Action = "DOWNLOAD_VIREMENT",
                EntityName = "PaymentBatch",
                EntityId = id.ToString(),
                NewValues = $"Téléchargement fichier virement {batch.bank_code} (lot #{id})"
            });

            string format = (string)(batch.file_format ?? "XML");
            string contentType = format == "XML" ? "application/xml" : "text/csv";
            string extension = format.ToLower();
            string filename = $"virement_{batch.bank_code}_{id}.{extension}";

            return Results.File(ms, contentType, filename);
        }).WithTags("DFC | Fichiers de Virement")
          .WithSummary("Télécharger un fichier de virement")
          .WithDescription("Télécharge le fichier de virement (XML ou CSV) d'un lot spécifique. Tracé dans l'audit.");

        // PATCH /v1/dashboard/dfc/virements/{id}/transmit — Marquer comme transmis à la banque
        g.MapPatch("/virements/{id:long}/transmit", async (
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            HttpContext http,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var batch = await conn.QueryFirstOrDefaultAsync(
                "SELECT status FROM pay.payment_batch WHERE id = @id AND org_id = 1",
                new { id });

            if (batch == null)
                return Results.NotFound(new ApiError("not_found", "Lot de virement introuvable."));

            if ((string)batch.status == "transmitted")
                return Results.Conflict(new ApiError("already_transmitted", "Ce lot a déjà été marqué comme transmis."));

            await conn.ExecuteAsync(@"
                UPDATE pay.payment_batch 
                SET status = 'transmitted', transmitted_at = now() 
                WHERE id = @id", new { id });

            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub() ?? "dfc_agent",
                Action = "TRANSMIT_VIREMENT",
                EntityName = "PaymentBatch",
                EntityId = id.ToString(),
                NewValues = "Lot marqué comme transmis à la banque"
            });

            return Results.Ok(new { status = "transmitted", transmitted_at = DateTime.UtcNow });
        }).WithTags("DFC | Fichiers de Virement")
          .WithSummary("Marquer un virement comme transmis")
          .WithDescription("La DFC confirme que le fichier de virement a été transmis à la banque. Met à jour le statut et la date de transmission.");
    }
}
