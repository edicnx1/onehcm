using System.Security.Claims;
using System.Text;
using System.Xml.Linq;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Storage;
using Seeg.Api.Features.Audit;

namespace Seeg.Api.Endpoints;

public static class PaymentEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        var pay = g.MapGroup("/payments")
                   .WithTags("Gestionnaire Paie | Virements")
                   .WithGroupName("paie")
                   .RequireAuthorization(RbacPolicies.CanRunPayroll);

        // GET /v1/payments/banks — Lister les banques de la période
        pay.MapGet("/banks", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long periodId) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var banks = (await conn.QueryAsync<string>(@"
                SELECT DISTINCT ba.bank_code 
                FROM pay.payslip p
                JOIN hr.bank_account ba ON ba.employee_id = p.employee_id AND ba.is_primary = true
                WHERE p.period_id = @periodId AND p.status = 'validated'
                ORDER BY 1", new { periodId })).ToList();
            return Results.Ok(banks);
        }).WithSummary("Lister les banques de la période")
          .WithDescription("Liste les codes banques pour lesquels des bulletins validés existent.");

        // GET /v1/payments/batches
        pay.MapGet("/batches", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long? periodId = null) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, period_id AS PeriodId, bank_code AS BankCode, file_format AS FileFormat, 
                       total_amount AS TotalAmount, item_count AS ItemCount, status, 
                       file_blob_id AS FileBlobId, transmitted_at AS TransmittedAt, object_key AS ObjectKey
                FROM pay.payment_batch
                WHERE org_id = 1
                  AND (@periodId::bigint IS NULL OR period_id = @periodId::bigint)
                ORDER BY id DESC", new { periodId });
            
            return Results.Ok(rows);
        }).WithSummary("Lister les lots de virement")
          .WithDescription("Récupère l'historique des lots de virements bancaires générés.");

        // POST /v1/payments/batches — Génère un lot de virement (XML ou CSV)
        pay.MapPost("/batches", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            MinioStorage minio,
            [FromBody] CreatePaymentBatchRequest req) =>
        {
            var format = req.FileFormat?.ToUpper() ?? "XML";
            if (format != "XML" && format != "CSV")
                return Results.BadRequest(new ApiError("invalid_format", "Format supporté: XML, CSV"));

            var userId = http.User.Sub() ?? "system";
            await using var conn = await db.OpenConnectionAsync();
            var result = await GenerateBatchInternal(conn, req.PeriodId, req.BankCode, format, userId, minio, audit);
            
            if (result is ApiError err) return Results.BadRequest(err);
            return Results.Created($"/v1/payments/batches/{((dynamic)result).id}", result);
        }).WithSummary("Générer un lot de virement")
          .WithDescription("Crée un lot de virement (XML ou CSV) pour une banque et une période données.");

        // POST /v1/payments/batches/generate-all — Génère les lots pour TOUTES les banques
        pay.MapPost("/batches/generate-all", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            MinioStorage minio,
            [FromQuery] long periodId,
            [FromQuery] string fileFormat = "XML") =>
        {
            if (fileFormat != "XML" && fileFormat != "CSV")
                return Results.BadRequest(new ApiError("invalid_format", "Format supporté: XML, CSV"));

            var userId = http.User.Sub() ?? "system";
            await using var conn = await db.OpenConnectionAsync();

            // Trouver toutes les banques ayant des bulletins validés
            var banks = (await conn.QueryAsync<string>(@"
                SELECT DISTINCT ba.bank_code 
                FROM pay.payslip p
                JOIN hr.bank_account ba ON ba.employee_id = p.employee_id AND ba.is_primary = true
                WHERE p.period_id = @periodId AND p.status = 'validated'", new { periodId })).ToList();

            if (!banks.Any())
                return Results.BadRequest(new ApiError("no_data", "Aucun bulletin validé pour cette période."));

            var results = new List<object>();
            foreach (var bankCode in banks)
            {
                var result = await GenerateBatchInternal(conn, periodId, bankCode, fileFormat, userId, minio, audit);
                results.Add(result);
            }

            return Results.Ok(new { message = $"{banks.Count} lots générés.", batches = results });
        }).WithSummary("Générer les virements pour toutes les banques")
          .WithDescription("Crée un lot par banque pour tous les bulletins validés de la période.");

        // GET /v1/payments/batches/{id}/file — Télécharger le fichier
        pay.MapGet("/batches/{id:long}/file", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            MinioStorage minio,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var batch = await conn.QueryFirstOrDefaultAsync(
                "SELECT object_key, bank_code, file_format FROM pay.payment_batch WHERE id = @id",
                new { id });
            
            if (batch == null) return Results.NotFound(new ApiError("not_found", "Lot de virement introuvable."));
            if (batch.object_key == null) return Results.NotFound(new ApiError("no_file", "Aucun fichier généré pour ce lot."));

            string key = (string)batch.object_key;
            string format = (string)batch.file_format;
            string contentType = format == "XML" ? "application/xml" : "text/csv";
            string extension = format.ToLower();

            var ms = new MemoryStream();
            try {
                await minio.GetAsync(minio.Bucket, key, async (s) => await s.CopyToAsync(ms));
                ms.Position = 0;
            } catch (Exception ex) {
                return Results.Problem($"Erreur de stockage: {ex.Message}");
            }

            return Results.File(ms, contentType, $"virement_{batch.bank_code}_{id}.{extension}");
        }).WithSummary("Télécharger le fichier de virement")
          .WithDescription("Récupère le fichier de virement (XML ou CSV).");
    }

    private static async Task<object> GenerateBatchInternal(
        NpgsqlConnection conn, long periodId, string bankCode, string format, 
        string userId, MinioStorage minio, IAuditService audit)
    {
        var payslips = (await conn.QueryAsync(@"
            SELECT p.id AS payslip_id, p.net_a_payer, p.matricule, p.full_name,
                   ba.id AS bank_account_id, ba.iban, ba.holder_name, ba.bank_code
            FROM pay.payslip p
            JOIN hr.bank_account ba ON ba.employee_id = p.employee_id AND ba.is_primary = true
            WHERE p.period_id = @periodId AND p.status = 'validated' AND ba.bank_code = @bankCode", 
            new { periodId, bankCode })).ToList();

        if (!payslips.Any()) return new ApiError("no_payslips", $"Aucun bulletin pour {bankCode}");

        decimal total = payslips.Sum(p => (decimal)p.net_a_payer);
        int count = payslips.Count;

        var batchId = await conn.ExecuteScalarAsync<long>(@"
            INSERT INTO pay.payment_batch (org_id, period_id, bank_code, file_format, total_amount, item_count, status)
            VALUES (1, @periodId, @bankCode, @format, @total, @count, 'draft') RETURNING id", 
            new { periodId, bankCode, format, total, count });

        foreach (var ps in payslips)
            await conn.ExecuteAsync(@"
                INSERT INTO pay.payment (payslip_id, batch_id, bank_account_id, amount, payment_date, status)
                VALUES (@payslip_id, @batchId, @bank_account_id, @net_a_payer, CURRENT_DATE, 'pending')",
                new { ps.payslip_id, batchId, ps.bank_account_id, ps.net_a_payer });

        var period = await conn.QueryFirstOrDefaultAsync("SELECT label FROM pay.period WHERE id = @id", new { id = periodId });
        string periodLabel = period?.label ?? periodId.ToString();

        byte[] fileBytes;
        string objectKey;
        string contentType;

        if (format == "XML") {
            var xmlDoc = GenerateVirementXml(batchId, bankCode, periodLabel, total, payslips);
            fileBytes = Encoding.UTF8.GetBytes(xmlDoc.ToString());
            objectKey = $"payments/{DateTime.UtcNow:yyyy/MM}/virement_{bankCode}_{batchId}.xml";
            contentType = "application/xml";
        } else {
            var sb = new StringBuilder("Sequence;Matricule;Beneficiaire;IBAN;Montant;Motif\n");
            for (int i = 0; i < payslips.Count; i++) {
                var ps = payslips[i];
                sb.AppendLine($"{i+1};{ps.matricule};{ps.holder_name ?? ps.full_name};{ps.iban};{ps.net_a_payer};Salaire {periodLabel}");
            }
            fileBytes = Encoding.UTF8.GetBytes(sb.ToString());
            objectKey = $"payments/{DateTime.UtcNow:yyyy/MM}/virement_{bankCode}_{batchId}.csv";
            contentType = "text/csv";
        }
        
        using var ms = new MemoryStream(fileBytes);
        await minio.PutAsync(minio.Bucket, objectKey, ms, contentType);

        await conn.ExecuteAsync(
            "UPDATE pay.payment_batch SET object_key = @objectKey, status = 'ready' WHERE id = @batchId",
            new { objectKey, batchId });

        await audit.LogAsync(new AuditLog {
            UserId = userId, Action = "CREATE_PAYMENT_BATCH", EntityName = "PaymentBatch", EntityId = batchId.ToString(),
            NewValues = $"Lot {format} {bankCode} généré ({count} lignes, total: {total:N0})"
        });

        return new { id = batchId, bankCode, total, count, format };
    }

    private static XDocument GenerateVirementXml(
        long batchId, string bankCode, string periodLabel,
        decimal totalAmount, List<dynamic> payslips)
    {
        var virements = new XElement("Virements",
            payslips.Select((ps, i) => new XElement("Virement",
                new XElement("Sequence", i + 1),
                new XElement("Matricule", (string)ps.matricule),
                new XElement("Beneficiaire", (string)(ps.holder_name ?? ps.full_name)),
                new XElement("IBAN", (string)(ps.iban ?? "")),
                new XElement("BanqueBeneficiaire", (string)(ps.bank_code ?? bankCode)),
                new XElement("Montant", ((decimal)ps.net_a_payer).ToString("F2")),
                new XElement("Devise", "XAF"),
                new XElement("Motif", $"Salaire {periodLabel}")
            ))
        );

        return new XDocument(
            new XDeclaration("1.0", "UTF-8", null),
            new XElement("DocumentVirement",
                new XElement("Header",
                    new XElement("IdLot", batchId),
                    new XElement("DateGeneration", DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ")),
                    new XElement("Emetteur", "SEEG"),
                    new XElement("BanqueOrdonnatrice", bankCode),
                    new XElement("Periode", periodLabel),
                    new XElement("NombreVirements", payslips.Count),
                    new XElement("MontantTotal", totalAmount.ToString("F2")),
                    new XElement("Devise", "XAF")
                ),
                virements
            )
        );
    }
}
