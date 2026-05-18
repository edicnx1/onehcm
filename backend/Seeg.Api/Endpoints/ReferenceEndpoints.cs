using Dapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using Npgsql;
using Seeg.Api.Models;

namespace Seeg.Api.Endpoints;

public static class ReferenceEndpoints
{
    private const string CacheKeyPrefix = "ref_";

    public static void Map(RouteGroupBuilder g)
    {
        var refs = g.MapGroup("/referentiels")
                    .WithTags("Admin SIRH | Référentiels")
                    .WithGroupName("sirh")
                    .RequireAuthorization();

        var meRefs = g.MapGroup("/me/referentiels")
                      .WithTags("Portail Agent | Référentiels")
                      .WithGroupName("employee")
                      .RequireAuthorization();

        // GET /v1/me/referentiels/categories
        meRefs.MapGet("/categories", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync(CacheKeyPrefix + "categories", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                await using var conn = await db.OpenConnectionAsync();
                var rows = await conn.QueryAsync<ReferenceDto>(@"
                    SELECT id::bigint, COALESCE(code, 'N/A') as Code, 
                           '[' || COALESCE(code, '?') || '] ' || COALESCE(label_fr, 'Sans libellé') AS Label
                    FROM core.collective_agreement_category
                    ORDER BY code");
                return Results.Ok(rows);
            });
        }).WithTags("Portail Agent | Référentiels")
          .WithSummary("Catégories conventionnelles");

        // GET /v1/referentiels/categories
        refs.MapGet("/categories", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync(CacheKeyPrefix + "categories", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                await using var conn = await db.OpenConnectionAsync();
                var rows = await conn.QueryAsync<ReferenceDto>(@"
                    SELECT id::bigint, COALESCE(code, 'N/A') as Code, 
                           '[' || COALESCE(code, '?') || '] ' || COALESCE(label_fr, 'Sans libellé') AS Label
                    FROM core.collective_agreement_category
                    ORDER BY code");
                return Results.Ok(rows);
            });
        }).WithTags("Admin SIRH | Référentiels")
          .WithSummary("Catégories conventionnelles");

        // GET /v1/referentiels/directions
        refs.MapGet("/directions", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync(CacheKeyPrefix + "directions", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10);
                await using var conn = await db.OpenConnectionAsync();
                var rows = await conn.QueryAsync<ReferenceDto>(@"
                    SELECT id::bigint, COALESCE(direction_code, code) as Code, 
                           COALESCE(name, direction_code) AS Label
                    FROM core.work_unit
                    WHERE direction_code IS NULL OR code = direction_code
                    ORDER BY name");
                return Results.Ok(rows);
            });
        }).WithTags("Admin SIRH | Référentiels")
          .WithSummary("Directions / Départements")
          .WithDescription("Liste les directions de l'entreprise.");

        // GET /v1/referentiels/agences
        refs.MapGet("/agences", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync(CacheKeyPrefix + "agences", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                await using var conn = await db.OpenConnectionAsync();
                var rows = await conn.QueryAsync<ReferenceDto>(@"
                    SELECT id::bigint, COALESCE(code, 'N/A') as Code, 
                           '[' || COALESCE(code, '?') || '] ' || COALESCE(name, 'Sans nom') AS Label
                    FROM core.work_unit
                    WHERE direction_code IS NOT NULL AND code != direction_code
                    ORDER BY code");
                return Results.Ok(rows);
            });
        }).WithTags("Admin SIRH | Référentiels")
          .WithSummary("Unités de travail / Agences");

        // GET /v1/referentiels/roles
        refs.MapGet("/roles", ([FromServices] IMemoryCache cache) =>
        {
            return cache.GetOrCreate(CacheKeyPrefix + "roles", entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                var roles = new[] {
                    new { Id = "ADMIN_SIRH", Label = "Admin SIRH" },
                    new { Id = "CHEF_SECTEUR", Label = "Chef de Secteur" },
                    new { Id = "CHEF_SERVICE_PAIE", Label = "Chef Service Paie" },
                    new { Id = "CORR_RH", Label = "Correspondant RH" },
                    new { Id = "DFC", Label = "DFC" },
                    new { Id = "DSI", Label = "DSI" },
                    new { Id = "EMPLOYE", Label = "Employé" },
                    new { Id = "GESTIONNAIRE_PAIE", Label = "Gestionnaire Paie" }
                }.OrderBy(r => r.Label);
                return Results.Ok(roles);
            });
        }).WithTags("Admin SIRH | Référentiels")
          .WithSummary("Rôles et habilitations")
          .WithDescription("Liste les rôles système triés par libellé (Cache 5 min).");

        // GET /v1/referentiels/leave-types
        refs.MapGet("/leave-types", () =>
        {
            var types = new[] {
                new { Id = "ABS", Label = "Absence injustifiée" },
                new { Id = "CP", Label = "Congé Payé" },
                new { Id = "EXC", Label = "Exceptionnel (Décès, Mariage)" },
                new { Id = "MAL", Label = "Maladie" },
                new { Id = "MAT", Label = "Maternité" }
            }.OrderBy(t => t.Label);
            return Results.Ok(types);
        }).WithTags("Admin SIRH | Référentiels")
          .WithSummary("Types d'absences")
          .WithDescription("Liste les codes et libellés des types d'absences (Triés).");

        // GET /v1/referentiels/holidays/{year}
        refs.MapGet("/holidays/{year:int}", (int year) =>
        {
            var holidays = new[] {
                new { Date = new DateOnly(year, 1, 1), Label = "Jour de l'An" },
                new { Date = new DateOnly(year, 4, 17), Label = "Journée des Femmes" },
                new { Date = new DateOnly(year, 5, 1), Label = "Fête du Travail" },
                new { Date = new DateOnly(year, 8, 16), Label = "Fête Nationale" },
                new { Date = new DateOnly(year, 8, 17), Label = "Indépendance" }
            }.OrderBy(h => h.Date);
            return Results.Ok(holidays);
        }).WithTags("Admin SIRH | Référentiels")
          .WithSummary("Jours fériés");

        // --- Nouveaux Référentiels ---

        // GET /v1/referentiels/jobs
        refs.MapGet("/jobs", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync(CacheKeyPrefix + "jobs", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10);
                await using var conn = await db.OpenConnectionAsync();
                var rows = await conn.QueryAsync<ReferenceDto>(@"
                    SELECT id::bigint, code, label_fr AS Label
                    FROM core.job
                    ORDER BY label_fr");
                return Results.Ok(rows);
            });
        }).WithSummary("Liste des postes (Jobs)");

        // GET /v1/referentiels/contract-types
        refs.MapGet("/contract-types", () =>
        {
            var types = new[] {
                new { Id = "CDI", Label = "Contrat à Durée Indéterminée" },
                new { Id = "CDD", Label = "Contrat à Durée Déterminée" },
                new { Id = "STAGE", Label = "Stage" },
                new { Id = "APPRENTISSAGE", Label = "Apprentissage" },
                new { Id = "PRESTATAIRE", Label = "Prestataire" }
            }.OrderBy(t => t.Label);
            return Results.Ok(types);
        }).WithSummary("Types de contrats");

        // GET /v1/referentiels/payment-modes
        refs.MapGet("/payment-modes", () =>
        {
            var modes = new[] {
                new { Id = "VIREMENT", Label = "Virement Bancaire" },
                new { Id = "CHEQUE", Label = "Chèque" },
                new { Id = "ESPECES", Label = "Espèces" }
            };
            return Results.Ok(modes);
        }).WithSummary("Modes de paiement");

        // GET /v1/referentiels/genders
        refs.MapGet("/genders", () =>
        {
            var genders = new[] {
                new { Id = "Homme", Label = "Homme" },
                new { Id = "Femme", Label = "Femme" },
                new { Id = "Autre", Label = "Autre" }
            };
            return Results.Ok(genders);
        }).WithSummary("Liste des genres");

        // GET /v1/referentiels/nationalities
        refs.MapGet("/nationalities", () =>
        {
            // Liste statique des nationalités courantes pour SEEG (Gabon + Afrique + Monde)
            var nats = new[] {
                new { Id = "RW", Label = "Rwandaise"},
                new { Id = "BJ", Label = "Béninoise"},
                new { Id = "DE", Label = "Allemande" },
                new { Id = "AO", Label = "Angolaise" },
                new { Id = "CG", Label = "Congolaise" },
                new { Id = "GA", Label = "Gabonaise" },
                new { Id = "CM", Label = "Camerounaise" },
                new { Id = "SN", Label = "Sénégalaise" },
                new { Id = "CI", Label = "Ivoirienne" },
                new { Id = "FR", Label = "Française" },
                new { Id = "XX", Label = "Autre" }
            }.OrderBy(n => n.Label);
            return Results.Ok(nats);
        }).WithSummary("Liste des nationalités");

        // GET /v1/referentiels/marital-statuses
        refs.MapGet("/marital-statuses", () =>
        {
            var statuses = new[] {
                new { Id = "Célibataire", Label = "Célibataire" },
                new { Id = "Fiancé(e)", Label = "Fiancé(e)" },
                new { Id = "Marié(e)", Label = "Marié(e)" },
                new { Id = "Divorcé(e)", Label = "Divorcé(e)" },
                new { Id = "Veuf(ve)", Label = "Veuf(ve)" }
            };
            return Results.Ok(statuses);
        }).WithSummary("Situations matrimoniales");

        // --- CRUD POSTES (SIRH) ---

        refs.MapPost("/jobs", async (NpgsqlDataSource db, IMemoryCache cache, [FromBody] CreateJobRequest req) =>
        {
            if (string.IsNullOrWhiteSpace(req.Code) || string.IsNullOrWhiteSpace(req.Label))
                return Results.BadRequest(new ApiError("validation", "Les champs code et label sont obligatoires."));

            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var created = await conn.QuerySingleAsync<ReferenceDto>(@"
                    INSERT INTO core.job (code, label_fr)
                    VALUES (@Code, @Label)
                    RETURNING id::bigint, code AS Code, label_fr AS Label",
                    new { Code = req.Code.Trim(), Label = req.Label.Trim() });

                cache.Remove(CacheKeyPrefix + "jobs");
                return Results.Created($"/v1/referentiels/jobs/{created.Id}", created);
            }
            catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
            {
                return Results.Conflict(new ApiError("duplicate_code", $"Le code poste « {req.Code.Trim()} » existe déjà."));
            }
        })
        .WithSummary("Ajouter un poste")
        .WithDescription("Crée un poste dans core.job. L'identifiant est attribué automatiquement (BIGSERIAL) ; ne pas envoyer d'id dans le corps.");
        // GET /v1/referentiels/echelons
        refs.MapGet("/echelons", () =>
        {
            var echelons = Enumerable.Range(1, 14)
                .Select(e => new { Id = e, Label = $"Échelon {e}" });
            return Results.Ok(echelons);
        }).WithTags("Portail Agent | Mon Dossier")
          .WithGroupName("employee")
          .WithSummary("Référentiel des échelons")
          .WithDescription("Liste les échelons de 1 à 14.");
    }
}
