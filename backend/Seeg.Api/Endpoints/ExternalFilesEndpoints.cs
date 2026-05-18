using System.Security.Claims;
using System.Text.Json.Serialization;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Storage;
using Seeg.Api.Features.Audit;
using Seeg.Api.Services;

namespace Seeg.Api.Endpoints;

/// <summary>
/// Types de fichiers externes acceptés par la DSI.
/// </summary>
[JsonConverter(typeof(JsonStringEnumConverter))]
public enum DsiFileType
{
    SINGA_EAU_ELEC,
    ASSUR_AUTO
}


public static class ExternalFilesEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        var dsi = g.MapGroup("/dsi/external-files")
                   .WithTags("DSI | Intégration de Fichiers")
                   .WithGroupName("dsi")
                   .RequireAuthorization();

        // GET /v1/dsi/external-files
        dsi.MapGet("/", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] string? status = null) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, filename, file_type, status, size_bytes, uploaded_at, transferred_at, archived_at
                FROM core.external_file
                WHERE (@status::text IS NULL OR status = @status::text)
                ORDER BY uploaded_at DESC", new { status });

            return Results.Ok(rows.Select(r => {
                var d = (IDictionary<string, object>)r;
                return new ExternalFileDto(
                    Convert.ToInt64(d["id"]),
                    d["filename"]?.ToString() ?? "",
                    d["file_type"]?.ToString() ?? "",
                    d["status"]?.ToString() ?? "",
                    Convert.ToInt64(d["size_bytes"]),
                    Convert.ToDateTime(d["uploaded_at"]),
                    d.TryGetValue("transferred_at", out var ta) ? ta?.ToString() : null,
                    d.TryGetValue("archived_at", out var aa) ? aa?.ToString() : null
                );
            }));
        }).WithTags("DSI | Intégration de Fichiers");

        // POST /v1/dsi/external-files (Upload)
        dsi.MapPost("/", async (
            [FromQuery] DsiFileType type,
            IFormFile file,
            NpgsqlDataSource db,
            MinioStorage minio,
            IAuditService audit,
            HttpContext http) =>
        {
            if (file == null || file.Length == 0) 
                return Results.BadRequest(new ApiError("missing_file", "Aucun fichier n'a été fourni."));

            string fileName = file.FileName;
            string typeStr = type.ToString();
            var bucket = minio.Bucket;
            var key = $"external/{typeStr}/{DateTime.UtcNow:yyyyMM}/{Guid.NewGuid():N}_{fileName}";
            
            using var stream = file.OpenReadStream();
            await minio.PutAsync(bucket, key, stream, file.ContentType);

            await using var conn = await db.OpenConnectionAsync();
            var id = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO core.external_file (filename, file_type, size_bytes, bucket, object_key, uploaded_by, status)
                VALUES (@name, @type, @size, @bucket, @key, @who, 'En attente')
                RETURNING id",
                new { name = fileName, type = typeStr, size = file.Length, bucket, key, who = http.User.Sub() ?? "dsi_agent" });

            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub() ?? "dsi_agent",
                Action = "UPLOAD",
                EntityName = "ExternalFile",
                EntityId = id.ToString(),
                NewValues = $"Fichier {typeStr} (Nom: {fileName}) téléversé avec succès."
            });

            return Results.Created($"/v1/dsi/external-files/{id}", new { id });
        }).DisableAntiforgery()
          .WithTags("DSI | Intégration de Fichiers")
          .WithSummary("Téléverser un fichier externe (SINGA / ASSUR)")
          .WithDescription("Permet à la DSI de déposer les fichiers de consommation ou d'assurance.");

        // PATCH /v1/dsi/external-files/{id}/transfer
        dsi.MapPatch("/{id:long}/transfer", async (
            HttpContext http,
            NpgsqlDataSource db,
            IAuditService audit,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            var file = await conn.QueryFirstOrDefaultAsync("SELECT * FROM core.external_file WHERE id = @id", new { id });
            if (file == null) return Results.NotFound();
            if (file.status != "En attente") return Results.Conflict(new ApiError("conflict", "Le fichier doit être en attente pour être transmis."));

            await conn.ExecuteAsync(@"
                UPDATE core.external_file 
                SET status = 'Transmis', transferred_at = now() 
                WHERE id = @id", new { id });
            
            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub(),
                Action = "TRANSFER",
                EntityName = "ExternalFile",
                EntityId = id.ToString(),
                NewValues = "Fichier transmis au SIRH et au Service Paie (En attente de validation paie)."
            });

            return Results.Ok(new { message = "Fichier transmis avec succès au Service Paie." });
        }).WithTags("DSI | Intégration de Fichiers");

        // PATCH /v1/dsi/external-files/{id}/validate (Action du Gestionnaire Paie)
        dsi.MapPatch("/{id:long}/validate", async (
            HttpContext http,
            NpgsqlDataSource db,
            IAuditService audit,
            ExternalFileProcessor processor,
            long id) =>
        {
            if (!http.User.HasAny("ADMIN_SIRH", "PAIE", "GESTIONNAIRE_PAIE"))
                return Results.Forbid();

            await using var conn = await db.OpenConnectionAsync();
            
            var file = await conn.QueryFirstOrDefaultAsync("SELECT * FROM core.external_file WHERE id = @id", new { id });
            if (file == null) return Results.NotFound();
            if (file.status != "Transmis") return Results.Conflict(new ApiError("conflict", "Seul un fichier transmis peut être validé."));

            var actorId = http.User.Sub() ?? "system";

            try {
                await processor.ProcessFileAsync(id, actorId);
            } catch (Exception ex) {
                return Results.BadRequest(new ApiError("integration_error", ex.Message));
            }
            
            await conn.ExecuteAsync(@"
                UPDATE core.external_file 
                SET status = 'Validé', processed_at = now(), processed_by = @actorId 
                WHERE id = @id", new { id, actorId });
            
            await audit.LogAsync(new AuditLog {
                UserId = actorId,
                Action = "VALIDATE",
                EntityName = "ExternalFile",
                EntityId = id.ToString(),
                NewValues = "Données injectées avec succès dans le moteur de paie après validation."
            });

            return Results.Ok(new { message = "Fichier validé et données injectées dans la paie." });
        }).WithTags("DSI | Intégration de Fichiers")
          .WithSummary("Valider et intégrer un fichier (Paie)")
          .WithDescription("Action réservée au Gestionnaire Paie pour confirmer l'injection des données du fichier dans la période en cours.");

        // PATCH /v1/dsi/external-files/{id}/archive
        dsi.MapPatch("/{id:long}/archive", async (
            HttpContext http,
            NpgsqlDataSource db,
            IAuditService audit,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(@"
                UPDATE core.external_file 
                SET status = 'Archivé', archived_at = now() 
                WHERE id = @id", new { id });
            
            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub(),
                Action = "ARCHIVE",
                EntityName = "ExternalFile",
                EntityId = id.ToString()
            });

            return Results.Ok();
        }).WithTags("DSI | Intégration de Fichiers");

        // GET /v1/dsi/external-files/{id}/download
        // Pattern identique à GET /v1/payslips/{id}/pdf : GetAsync callback → MemoryStream → Results.File
        dsi.MapGet("/{id:long}/download", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            MinioStorage minio,
            HttpContext http,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var doc = await conn.QueryFirstOrDefaultAsync(
                "SELECT bucket, object_key, filename, file_type FROM core.external_file WHERE id = @id",
                new { id });

            if (doc == null)
                return Results.NotFound(new ApiError("not_found", "Fichier introuvable."));

            string bucket    = (string)doc.bucket;
            string objectKey = (string)doc.object_key;
            string filename  = (string)doc.filename;

            // GetStreamAsync utilise le callback async Minio SDK 6.x (CopyToAsync)
            var ms = await minio.GetStreamAsync(bucket, objectKey);
            if (ms == null || ms.Length == 0)
                return Results.NotFound(new ApiError("not_found", "Fichier introuvable dans le stockage MinIO."));

            var contentType = filename.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase)
                ? "application/pdf"
                : "application/octet-stream";

            return Results.File(ms, contentType, filename);
        }).WithTags("DSI | Intégration de Fichiers")
          .WithSummary("Télécharger un fichier externe")
          .WithDescription("Télécharge le fichier brut depuis MinIO. Même pattern que les bulletins de paie : flux direct vers le client avec Content-Disposition pour forcer le téléchargement.")
          .Produces(200, contentType: "application/octet-stream")
          .Produces<ApiError>(404);

        // DELETE /v1/dsi/external-files/{id}
        // Supprime un fichier soumis (uniquement si "En attente")
        dsi.MapDelete("/{id:long}", async (
            HttpContext http,
            NpgsqlDataSource db,
            MinioStorage minio,
            IAuditService audit,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();

            var file = await conn.QueryFirstOrDefaultAsync(
                "SELECT id, filename, file_type, status, bucket, object_key FROM core.external_file WHERE id = @id",
                new { id });

            if (file == null)
                return Results.NotFound(new ApiError("not_found", "Fichier introuvable."));

            // Règle métier : seul un fichier encore en attente peut être supprimé
            if ((string)file.status != "En attente")
                return Results.Conflict(new ApiError("conflict",
                    $"Impossible de supprimer un fichier dont le statut est '{file.status}'. Seuls les fichiers en attente peuvent être supprimés."));

            // Suppression de l'objet dans MinIO
            try
            {
                await minio.DeleteAsync((string)file.bucket, (string)file.object_key);
            }
            catch (Exception ex)
            {
                // On log l'erreur mais on ne bloque pas la suppression de la métadonnée
                await audit.LogAsync(new AuditLog
                {
                    UserId     = http.User.Sub() ?? "system",
                    Action     = "DELETE_STORAGE_WARNING",
                    EntityName = "ExternalFile",
                    EntityId   = id.ToString(),
                    NewValues  = $"Avertissement suppression MinIO : {ex.Message}"
                });
            }

            // Suppression de la métadonnée en base
            await conn.ExecuteAsync("DELETE FROM core.external_file WHERE id = @id", new { id });

            await audit.LogAsync(new AuditLog
            {
                UserId     = http.User.Sub() ?? "system",
                Action     = "DELETE",
                EntityName = "ExternalFile",
                EntityId   = id.ToString(),
                NewValues  = $"Fichier '{file.filename}' (type: {file.file_type}) supprimé définitivement."
            });

            return Results.NoContent();
        }).WithTags("DSI | Intégration de Fichiers")
          .WithSummary("Supprimer un fichier soumis")
          .WithDescription("Supprime définitivement un fichier et ses données du stockage MinIO. Uniquement autorisé sur les fichiers en statut 'En attente'.");
    }
}
