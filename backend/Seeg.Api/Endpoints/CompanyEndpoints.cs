using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using System.Security.Claims;

namespace Seeg.Api.Endpoints;

public static class CompanyEndpoints
{
    public static void Map(RouteGroupBuilder v1)
    {
        var g = v1.MapGroup("/company")
                  .WithTags("Admin SIRH | Configuration Entreprise")
                  .WithGroupName("sirh")
                  .RequireAuthorization(RbacPolicies.IsAdmin);

        // GET /v1/company
        g.MapGet("/", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var company = await conn.QueryFirstOrDefaultAsync<CompanyProfile>(@"
                SELECT id::text, raison_sociale AS RaisonSociale, rccm, nif, siege_social AS SiegeSocial, 
                       secteur_activite AS SecteurActivite, representant_legal AS RepresentantLegal, 
                       telephone, email, is_active AS IsActive, created_at AS CreatedAt, created_by AS CreatedBy
                FROM core.company_profile
                WHERE is_active = true
                LIMIT 1
            ");

            if (company is null)
            {
                return Results.NotFound(new ApiError("not_found", "company"));
            }

            return Results.Ok(company);
        })
        .WithSummary("Lire le profil actif");

        // POST /v1/company
        g.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromBody] CreateCompanyProfileRequest req) =>
        {
            var u = http.User;
            var createdBy = u.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";

            await using var conn = await db.OpenConnectionAsync();
            
            // Check if active profile exists
            var exists = await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM core.company_profile WHERE is_active = true)");
            if (exists)
            {
                return Results.Conflict(new ApiError("conflict", "An active company profile already exists."));
            }

            // Insert new profile
            var sql = @"
                INSERT INTO core.company_profile (raison_sociale, rccm, nif, siege_social, secteur_activite, representant_legal, telephone, email, created_by)
                VALUES (@RaisonSociale, @Rccm, @Nif, @SiegeSocial, @SecteurActivite, @RepresentantLegal, @Telephone, @Email, @CreatedBy)
                RETURNING id::text, raison_sociale AS RaisonSociale, rccm, nif, siege_social AS SiegeSocial, 
                          secteur_activite AS SecteurActivite, representant_legal AS RepresentantLegal, 
                          telephone, email, is_active AS IsActive, created_at AS CreatedAt, created_by AS CreatedBy
            ";

            var company = await conn.QuerySingleAsync<CompanyProfile>(sql, new {
                req.RaisonSociale, req.Rccm, req.Nif, req.SiegeSocial, req.SecteurActivite, req.RepresentantLegal, req.Telephone, req.Email, CreatedBy = createdBy
            });

            // Log activity
            await LogActivityAsync(conn, createdBy, "ADMIN_SIRH", "PROFIL_ENTREPRISE", "CREATE", "SUCCESS", "Profil entreprise créé");

            return Results.Created($"/api/v1/company", company);
        })
        .WithSummary("Créer le profil entreprise");

        // PUT /v1/company/:id
        g.MapPut("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            long id,
            [FromBody] UpdateCompanyProfileRequest req) =>
        {
            var u = http.User;
            var updatedBy = u.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";

            await using var conn = await db.OpenConnectionAsync();
            
            var sql = @"
                UPDATE core.company_profile
                SET raison_sociale = @RaisonSociale,
                    rccm = @Rccm,
                    nif = @Nif,
                    siege_social = @SiegeSocial,
                    secteur_activite = @SecteurActivite,
                    representant_legal = @RepresentantLegal,
                    telephone = @Telephone,
                    email = @Email
                WHERE id = @id AND is_active = true
                RETURNING id::text, raison_sociale AS RaisonSociale, rccm, nif, siege_social AS SiegeSocial, 
                          secteur_activite AS SecteurActivite, representant_legal AS RepresentantLegal, 
                          telephone, email, is_active AS IsActive, created_at AS CreatedAt, created_by AS CreatedBy
            ";

            var company = await conn.QueryFirstOrDefaultAsync<CompanyProfile>(sql, new {
                req.RaisonSociale, req.Rccm, req.Nif, req.SiegeSocial, req.SecteurActivite, req.RepresentantLegal, req.Telephone, req.Email, id
            });

            if (company is null)
            {
                return Results.NotFound(new ApiError("not_found", "company"));
            }

            // Log activity
            await LogActivityAsync(conn, updatedBy, "ADMIN_SIRH", "PROFIL_ENTREPRISE", "UPDATE", "SUCCESS", $"Profil entreprise {id} mis à jour");

            return Results.Ok(company);
        })
        .WithSummary("Modifier le profil");

        // PATCH /v1/company/:id/archive
        g.MapPatch("/{id:long}/archive", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            long id) =>
        {
            var u = http.User;
            var updatedBy = u.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";

            await using var conn = await db.OpenConnectionAsync();
            
            var sql = @"
                UPDATE core.company_profile
                SET is_active = false,
                    archived_at = now()
                WHERE id = @id AND is_active = true
                RETURNING id::text, raison_sociale AS RaisonSociale, rccm, nif, siege_social AS SiegeSocial, 
                          secteur_activite AS SecteurActivite, representant_legal AS RepresentantLegal, 
                          telephone, email, is_active AS IsActive, created_at AS CreatedAt, created_by AS CreatedBy
            ";

            var company = await conn.QueryFirstOrDefaultAsync<CompanyProfile>(sql, new { id });

            if (company is null)
            {
                return Results.NotFound(new ApiError("not_found", "company"));
            }

            // Log activity
            await LogActivityAsync(conn, updatedBy, "ADMIN_SIRH", "PROFIL_ENTREPRISE", "ARCHIVE", "SUCCESS", $"Profil entreprise {id} archivé");

            return Results.Ok(company);
        })
        .WithSummary("Archiver le profil");
    }

    private static async Task LogActivityAsync(NpgsqlConnection conn, string actorId, string actorRole, string module, string action, string status, string details)
    {
        await conn.ExecuteAsync(@"
            INSERT INTO audit.event_log (actor_user_id, actor_role, target_kind, action, note)
            VALUES (@actorId, @actorRole, @module, @action, @details)",
            new { actorId, actorRole, module, action, details });
    }
}
