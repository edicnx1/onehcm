using System.Security.Claims;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Storage;
using Seeg.Api.Features.Audit;
using System.Linq;

namespace Seeg.Api.Endpoints;

public static class RegulatoryWatchEndpoints
{
    private static DateTime ToDateTime(DateOnly d) => d.ToDateTime(TimeOnly.MinValue);
    private static DateTime? ToDateTime(DateOnly? d) => d?.ToDateTime(TimeOnly.MinValue);

    public static void Map(RouteGroupBuilder g)
    {
        var watch = g.MapGroup("/regulatory-watch")
                     .RequireAuthorization()
                     .WithTags("Admin SIRH | Veille Légale et Réglementaire")
                     .WithGroupName("sirh");

        // Assurer le schéma au premier appel (Solution de repli Render)
        watch.MapPost("/setup-schema", async (NpgsqlDataSource db) => {
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(@"
                ALTER TABLE core.legal_document 
                  ADD COLUMN IF NOT EXISTS type_document TEXT,
                  ADD COLUMN IF NOT EXISTS organisme_emetteur TEXT,
                  ADD COLUMN IF NOT EXISTS date_vigueur DATE,
                  ADD COLUMN IF NOT EXISTS date_expiration DATE,
                  ADD COLUMN IF NOT EXISTS id_remplace BIGINT,
                  ADD COLUMN IF NOT EXISTS note_observation TEXT,
                  ADD COLUMN IF NOT EXISTS note_configurateur TEXT,
                  ADD COLUMN IF NOT EXISTS demande_integration_at TIMESTAMP,
                  ADD COLUMN IF NOT EXISTS valide_par_1 TEXT,
                  ADD COLUMN IF NOT EXISTS valide_at_1 TIMESTAMP,
                  ADD COLUMN IF NOT EXISTS valide_par_2 TEXT,
                  ADD COLUMN IF NOT EXISTS valide_at_2 TIMESTAMP;

                CREATE TABLE IF NOT EXISTS core.regulatory_comment (
                    id BIGSERIAL PRIMARY KEY,
                    document_id BIGINT REFERENCES core.legal_document(id) ON DELETE CASCADE,
                    author_id TEXT NOT NULL,
                    author_name TEXT,
                    content TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT NOW()
                );
            ");
            return Results.Ok("Schema updated.");
        }).ExcludeFromDescription();

        // 1. IMPORTER (POST /v1/regulatory-watch)
        watch.MapPost("/", async (
            HttpContext http,
            NpgsqlDataSource db,
            MinioStorage minio,
            [FromServices] IAuditService audit,
            IFormFile file,
            [FromForm] string titre,
            [FromForm] string referenceCode,
            [FromForm] string typeDocument,
            [FromForm] string organismeEmetteur,
            [FromForm] string datePublication,
            [FromForm] string dateVigueur,
            [FromForm] string? dateExpiration,
            [FromForm] long? idRemplace,
            [FromForm] string? noteObservation) =>
        {
            var allowedMimeTypes = new[] { 
                "application/pdf", 
                "text/plain", 
                "text/csv", 
                "application/xml", "text/xml",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // xlsx
                "application/vnd.ms-excel", // xls
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // docx
                "application/msword" // doc
            };

            if (file == null || !allowedMimeTypes.Contains(file.ContentType)) 
                return Results.BadRequest(new ApiError("invalid_file", $"Type de fichier non supporté ({file?.ContentType}). Formats acceptés : PDF, Word, Excel, CSV, XML, TXT."));
            
            var user = http.User;
            var bucket = minio.Bucket;
            var extension = Path.GetExtension(file.FileName).ToLower();
            var key = $"regulatory/{DateTime.UtcNow:yyyy/MM}/{Guid.NewGuid():N}{extension}";
            
            using var stream = file.OpenReadStream();
            await minio.PutAsync(bucket, key, stream, file.ContentType);

            await using var conn = await db.OpenConnectionAsync();
            var id = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO core.legal_document (
                    titre, reference_code, type_document, organisme_emetteur, 
                    date_parution, date_vigueur, date_expiration, id_remplace, 
                    note_observation, status, bucket, object_key, size_bytes, uploaded_by
                )
                VALUES (
                    @titre, @reference, @type, @org, 
                    @pub::date, @vig::date, @exp::date, @remp, 
                    @obs, 'À vérifier', @bucket, @key, @size, @who
                )
                RETURNING id",
                new { 
                    titre, reference = referenceCode, type = typeDocument, org = organismeEmetteur,
                    pub = datePublication, vig = dateVigueur, exp = dateExpiration, remp = idRemplace,
                    obs = noteObservation, bucket, key, size = file.Length, who = user.Sub()
                });

            await audit.LogAsync(new AuditLog {
                UserId = user.Sub(),
                Action = "IMPORT_REGULATORY",
                EntityName = "RegulatoryDocument",
                EntityId = id.ToString(),
                NewValues = titre
            });

            return Results.Created($"/v1/regulatory-watch/{id}", new { id });
        }).DisableAntiforgery().WithSummary("Importer un nouveau document de veille");

        // 2. CONSULTER (GET /v1/regulatory-watch)
        watch.MapGet("/", async ([FromKeyedServices("ro")] NpgsqlDataSource db) => {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, titre, reference_code, type_document, status, uploaded_at, date_vigueur
                FROM core.legal_document
                ORDER BY uploaded_at DESC");
            
            return Results.Ok(rows.Select(r => {
                var d = (IDictionary<string, object>)r;
                return new {
                    id = Convert.ToInt64(d["id"]),
                    titre = d["titre"]?.ToString(),
                    reference_code = d["reference_code"]?.ToString(),
                    type_document = d["type_document"]?.ToString(),
                    status = d["status"]?.ToString(),
                    uploaded_at = Convert.ToDateTime(d["uploaded_at"]),
                    date_vigueur = d["date_vigueur"] as DateOnly?
                };
            }));
        }).WithSummary("Lister les documents de veille");

        // DÉTAIL (GET /v1/regulatory-watch/{id})
        watch.MapGet("/{id:long}", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db, 
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var doc = await conn.QueryFirstOrDefaultAsync(@"
                SELECT * FROM core.legal_document WHERE id = @id", new { id });
            
            if (doc == null) return Results.NotFound();

            var comments = await conn.QueryAsync(@"
                SELECT id, author_id, author_name, content, created_at 
                FROM core.regulatory_comment 
                WHERE document_id = @id ORDER BY created_at ASC", new { id });

            var d = (IDictionary<string, object>)doc;
            return Results.Ok(new RegulatoryDocumentDetailDto(
                Convert.ToInt64(d["id"]),
                d["titre"]?.ToString() ?? "",
                d["reference_code"]?.ToString(),
                d["type_document"]?.ToString(),
                d["organisme_emetteur"]?.ToString(),
                d["date_parution"] as DateOnly?,
                d["date_vigueur"] as DateOnly?,
                d["date_expiration"] as DateOnly?,
                d.TryGetValue("id_remplace", out var ir) && ir != null ? Convert.ToInt64(ir) : null,
                d["note_observation"]?.ToString(),
                d["note_configurateur"]?.ToString(),
                d["status"]?.ToString() ?? "À vérifier",
                Convert.ToInt64(d["size_bytes"]),
                Convert.ToDateTime(d["uploaded_at"]),
                d["uploaded_by"]?.ToString(),
                d.TryGetValue("demande_integration_at", out var di) && di != null ? Convert.ToDateTime(di) : null,
                d["valide_par_1"]?.ToString(),
                d.TryGetValue("valide_at_1", out var v1) && v1 != null ? Convert.ToDateTime(v1) : null,
                d["valide_par_2"]?.ToString(),
                d.TryGetValue("valide_at_2", out var v2) && v2 != null ? Convert.ToDateTime(v2) : null,
                $"/v1/regulatory-watch/{id}/file",
                comments.Select(c => {
                    var cd = (IDictionary<string, object>)c;
                    return new RegulatoryCommentDto(
                        Convert.ToInt64(cd["id"]),
                        cd["author_id"]?.ToString() ?? "",
                        cd["author_name"]?.ToString() ?? "Anonyme",
                        cd["content"]?.ToString() ?? "",
                        Convert.ToDateTime(cd["created_at"])
                    );
                }).ToList()
            ));
        }).WithSummary("Détails d'un document (incluant circuit de validation)");

        // 3. MODIFIER (PUT /v1/regulatory-watch/{id})
        watch.MapPut("/{id:long}", async (
            HttpContext http,
            NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id,
            [FromBody] UpdateRegulatoryDocumentRequest req) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync(@"
                UPDATE core.legal_document
                SET titre = COALESCE(@Titre, titre),
                    reference_code = COALESCE(@ReferenceCode, reference_code),
                    type_document = COALESCE(@TypeDocument, type_document),
                    organisme_emetteur = COALESCE(@OrganismeEmetteur, organisme_emetteur),
                    date_parution = COALESCE(@DatePublication::date, date_parution),
                    date_vigueur = COALESCE(@DateVigueur::date, date_vigueur),
                    date_expiration = @DateExpiration::date,
                    id_remplace = @IdRemplace,
                    note_observation = COALESCE(@NoteObservation, note_observation),
                    note_configurateur = COALESCE(@NoteConfigurateur, note_configurateur)
                WHERE id = @id", 
                new { 
                    id, req.Titre, req.ReferenceCode, req.TypeDocument, req.OrganismeEmetteur,
                    DatePublication = req.DatePublication, DateVigueur = req.DateVigueur,
                    DateExpiration = req.DateExpiration, 
                    IdRemplace = (req.IdRemplace == 0) ? null : req.IdRemplace,
                    req.NoteObservation, req.NoteConfigurateur
                });

            if (rows == 0) return Results.NotFound();
            return Results.NoContent();
        }).WithSummary("Modifier les informations d'un document");

        // 4. TÉLÉCHARGER (Flux direct depuis MinIO)
        watch.MapGet("/{id:long}/file", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            MinioStorage minio,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var doc = await conn.QueryFirstOrDefaultAsync(
                "SELECT bucket, object_key, titre, type_document FROM core.legal_document WHERE id = @id", 
                new { id });

            if (doc == null) return Results.NotFound();

            string bucket = (string)doc.bucket;
            string key    = (string)doc.object_key;
            string titre  = (string)doc.titre;

            var ms = await minio.GetStreamAsync(bucket, key);
            if (ms == null) return Results.NotFound(new ApiError("not_found", "Le fichier n'existe plus dans le stockage."));

            var extension = Path.GetExtension(key).ToLower();
            var contentType = extension switch {
                ".pdf"  => "application/pdf",
                ".xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ".csv"  => "text/csv",
                ".xml"  => "application/xml",
                _       => "application/octet-stream"
            };

            return Results.File(ms, contentType, $"{titre}{extension}");
        }).WithSummary("Télécharger le fichier (PDF, Word, Excel, etc.)")
          .Produces(200, contentType: "application/pdf")
          .Produces(200, contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
          .Produces(200, contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
          .Produces(200, contentType: "application/octet-stream");

        // 5. ARCHIVER (PATCH /v1/regulatory-watch/{id}/archive)
        watch.MapPatch("/{id:long}/archive", async (NpgsqlDataSource db, long id) => {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync("UPDATE core.legal_document SET status = 'Archivé' WHERE id = @id", new { id });
            return rows > 0 ? Results.NoContent() : Results.NotFound();
        }).WithSummary("Archiver un document");

        // --- ACTIONS CIRCUIT DE VALIDATION ---
        
        // Demander intégration (Étape 2)
        watch.MapPost("/{id:long}/request-integration", async (NpgsqlDataSource db, long id) => {
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync("UPDATE core.legal_document SET status = 'En attente', demande_integration_at = NOW() WHERE id = @id", new { id });
            return Results.Ok();
        }).WithSummary("Étape 2 : Demander l'intégration au système");

        // Première Validation (Étape 3)
        watch.MapPost("/{id:long}/validate-1", async (HttpContext http, NpgsqlDataSource db, [FromBody] string comment, long id) => {
            var user = http.User;
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(@"
                UPDATE core.legal_document SET valide_par_1 = @who, valide_at_1 = NOW() WHERE id = @id;
                INSERT INTO core.regulatory_comment (document_id, author_id, author_name, content) VALUES (@id, @who, @name, @comment);",
                new { id, who = user.Sub(), name = user.Identity?.Name ?? "Admin", comment });
            return Results.Ok();
        }).RequireAuthorization(RbacPolicies.CanValidateRegulatory)
          .WithSummary("Étape 3 : Première validation (Gestionnaire/RH)");

        // Validation Finale (Étape 4)
        watch.MapPost("/{id:long}/validate-final", async (HttpContext http, NpgsqlDataSource db, [FromBody] string comment, long id) => {
            var user = http.User;
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(@"
                UPDATE core.legal_document SET valide_par_2 = @who, valide_at_2 = NOW(), status = 'Validé' WHERE id = @id;
                INSERT INTO core.regulatory_comment (document_id, author_id, author_name, content) VALUES (@id, @who, @name, @comment);",
                new { id, who = user.Sub(), name = user.Identity?.Name ?? "Admin", comment });
            return Results.Ok();
        }).RequireAuthorization(RbacPolicies.CanValidateRegulatory)
          .WithSummary("Étape 4 : Validation finale et mise en vigueur");
    }
}
