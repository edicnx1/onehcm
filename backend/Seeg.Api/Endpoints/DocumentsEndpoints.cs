using System.Security.Cryptography;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Storage;

namespace Seeg.Api.Endpoints;

public static class DocumentsEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        // GET /v1/payslips/{id}/document — latest doc + presigned URL
        g.MapGet("/payslips/{id:long}/document", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            MinioStorage minio,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var doc = await conn.QueryFirstOrDefaultAsync(@"
                SELECT d.id, d.payslip_id, d.employee_id, d.kind, d.size_bytes,
                       d.page_count, d.sha256, d.generated_at, d.bucket, d.object_key
                  FROM pay.payslip_document d
                 WHERE d.payslip_id=@id AND d.superseded_at IS NULL
                 ORDER BY d.generated_at DESC LIMIT 1", new { id });
            if (doc is null) return Results.NotFound(new ApiError("not_found", "document"));

            var u = http.User;
            if (!u.HasAny("admin", "hr", "paie") && u.EmployeeId() != (long)doc.employee_id)
                return Results.Forbid();

            var url = await minio.PresignGetAsync((string)doc.bucket, (string)doc.object_key,
                                                  TimeSpan.FromMinutes(5));
            var sha = Convert.ToHexString((byte[])doc.sha256).ToLowerInvariant();
            return Results.Ok(new PayslipDocument(
                (long)doc.id, (long)doc.payslip_id, (string)doc.kind, (long)doc.size_bytes,
                (int?)doc.page_count, sha, (DateTime)doc.generated_at, url));
        }).RequireAuthorization()
          .RequireRateLimiting("pdf")
          .WithTags("Portail Agent | Mes Bulletins")
          .WithGroupName("employee")
          .WithSummary("Récupérer un document archivé")
          .WithDescription("Récupère les métadonnées et un lien de téléchargement présigné pour le dernier bulletin archivé d'une fiche de paie.");

        // POST /v1/payslips/{id}/document  (multipart) — HR/admin only
        g.MapPost("/payslips/{id:long}/document", async (
            HttpContext http,
            NpgsqlDataSource db,                        // RW pool
            MinioStorage minio,
            long id) =>
        {
            if (!http.Request.HasFormContentType) return Results.BadRequest(new ApiError("invalid_form", "expected multipart"));
            var form = await http.Request.ReadFormAsync();
            var file = form.Files.GetFile("file");
            if (file is null) return Results.BadRequest(new ApiError("missing_file", "file is required"));
            var kind = form["kind"].ToString();
            if (string.IsNullOrEmpty(kind)) kind = "payslip";

            await using var conn = await db.OpenConnectionAsync();
            var ps = await conn.QueryFirstOrDefaultAsync(@"
                SELECT employee_id, period_id FROM pay.payslip WHERE id=@id", new { id });
            if (ps is null) return Results.NotFound(new ApiError("not_found", "payslip"));

            // hash + upload
            using var ms = new MemoryStream();
            await file.CopyToAsync(ms);
            ms.Position = 0;
            byte[] sha = SHA256.HashData(ms.ToArray());
            ms.Position = 0;

            var bucket = minio.Bucket;
            var key = $"{DateTime.UtcNow:yyyy/MM}/{ps.employee_id}/{id}-{Guid.NewGuid():N}.pdf";
            await minio.PutAsync(bucket, key, ms, file.ContentType ?? "application/pdf");

            // supersede old + insert new
            await conn.ExecuteAsync(@"
                UPDATE pay.payslip_document SET superseded_at = now(), superseded_by = NULL
                 WHERE payslip_id = @id AND superseded_at IS NULL", new { id });

            var newId = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO pay.payslip_document
                       (payslip_id, employee_id, period_id, bucket, object_key,
                        content_type, size_bytes, sha256, kind, generated_by)
                VALUES (@id, @emp, @per, @bucket, @key, @ct, @size, @sha, @kind, @who)
                RETURNING id",
                new {
                    id, emp = (long)ps.employee_id, per = (long)ps.period_id,
                    bucket, key, ct = file.ContentType ?? "application/pdf",
                    size = ms.Length, sha, kind,
                    who = http.User.Sub()
                });

            var url = await minio.PresignGetAsync(bucket, key, TimeSpan.FromMinutes(5));
            return Results.Created($"/v1/payslips/{id}/document",
                new PayslipDocument(newId, id, kind, ms.Length, null,
                    Convert.ToHexString(sha).ToLowerInvariant(), DateTime.UtcNow, url));
        }).RequireAuthorization(RbacPolicies.CanManageDocuments)
          .WithTags("Gestionnaire Paie | Editions & Etats")
          .WithGroupName("paie")
          .WithSummary("Archiver un bulletin manuellement")
          .WithDescription("Permet de téléverser manuellement un fichier PDF pour un bulletin de paie. L'ancien document est marqué comme obsolète.");

        // GET /v1/documents/search — full-text search
        g.MapGet("/documents/search", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            MinioStorage minio,
            [FromQuery] string q,
            [FromQuery] long? employee_id, [FromQuery] long? period_id,
            [FromQuery] string? kind,
            [FromQuery] int page = 1, [FromQuery] int page_size = 25) =>
        {
            if (string.IsNullOrWhiteSpace(q)) return Results.BadRequest(new ApiError("missing_q", "q required"));
            page = Math.Max(1, page);
            page_size = Math.Clamp(page_size, 1, 100);

            const string sql = @"
                WITH base AS (
                    SELECT d.id AS document_id, d.payslip_id, d.employee_id, d.kind,
                           p.full_name, pe.label AS period_label,
                           ts_rank(t.fts, plainto_tsquery('french', @q)) AS rank,
                           ts_headline('french', t.text, plainto_tsquery('french', @q),
                                       'MaxFragments=2,MinWords=5,MaxWords=20') AS snippet,
                           d.bucket, d.object_key
                      FROM pay.document_text t
                      JOIN pay.payslip_document d ON d.id = t.document_id
                      JOIN pay.payslip p          ON p.id = d.payslip_id
                      JOIN pay.period  pe         ON pe.id = d.period_id
                     WHERE t.fts @@ plainto_tsquery('french', @q)
                       AND (@emp::bigint IS NULL OR d.employee_id = @emp)
                       AND (@per::bigint IS NULL OR d.period_id   = @per)
                       AND (@kind IS NULL OR d.kind = @kind)
                )
                SELECT (SELECT count(*) FROM base) AS total, b.*
                  FROM base b
                 ORDER BY rank DESC
                 LIMIT @lim OFFSET @off";

            await using var conn = await db.OpenConnectionAsync();
            var rows = (await conn.QueryAsync(sql, new {
                q, emp = employee_id, per = period_id, kind,
                lim = page_size, off = (page - 1) * page_size
            })).ToList();
            long total = rows.Count == 0 ? 0L : (long)rows[0].total;

            var items = new List<DocumentHit>();
            foreach (var r in rows)
            {
                var url = await minio.PresignGetAsync((string)r.bucket, (string)r.object_key, TimeSpan.FromMinutes(5));
                items.Add(new DocumentHit(
                    (long)r.document_id, (long)r.payslip_id, (long)r.employee_id,
                    (string)r.full_name, (string)r.period_label, (string)r.kind,
                    (string)r.snippet, (double)r.rank, url));
            }
            return Results.Ok(new Page<DocumentHit>(page, page_size, total, items));
        }).RequireAuthorization()
          .WithTags("Gestionnaire Paie | Editions & Etats")
          .WithGroupName("paie")
          .WithSummary("Recherche plein texte dans les documents")
          .WithDescription("Effectue une recherche textuelle avancée (OCR) à travers tous les bulletins archivés. Supporte le filtrage par employé et période.");
    }
}
