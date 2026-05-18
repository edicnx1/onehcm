using System.Security.Claims;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Storage;
using Seeg.Api.Features.Audit;
using System.Linq;
using System.Collections.Generic;
using Serilog;

namespace Seeg.Api.Endpoints;

public static class LegalParamsEndpoints
{
    private static DateTime ToDateTime(DateOnly d) => d.ToDateTime(TimeOnly.MinValue);
    private static DateTime? ToDateTime(DateOnly? d) => d?.ToDateTime(TimeOnly.MinValue);

    public static void Map(RouteGroupBuilder g)
    {
        var docs = g.MapGroup("/legal-docs")
                    .RequireAuthorization()
                    .WithTags("Admin SIRH | Documents de Référence")
                    .WithGroupName("sirh");

        // GET /v1/legal-docs
        docs.MapGet("/", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] string? status = null) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, titre, reference_code, date_parution, status, size_bytes, uploaded_at
                FROM core.legal_document
                WHERE (@status::text IS NULL OR status = @status::text)
                ORDER BY uploaded_at DESC", new { status });

            return Results.Ok(rows.Select(r => {
                var d = (IDictionary<string, object>)r;
                return new LegalDocumentDto(
                    Convert.ToInt64(d["id"]),
                    d["titre"]?.ToString() ?? "",
                    d["reference_code"]?.ToString(),
                    d["date_parution"] as DateOnly?,
                    d["status"]?.ToString() ?? "",
                    Convert.ToInt64(d["size_bytes"]),
                    Convert.ToDateTime(d["uploaded_at"]),
                    $"/v1/legal-docs/{d["id"]}/file"
                );
            }));
        }).WithSummary("Lister les documents légaux")
          .WithDescription("Récupère l'historique et la liste des documents légaux importés dans le système.");

        // POST /v1/legal-docs
        docs.MapPost("/", async (
            HttpContext http,
            NpgsqlDataSource db,
            MinioStorage minio,
            [FromServices] IAuditService audit,
            IFormFile file,
            [FromForm] string titre,
            [FromForm] string? referenceCode) =>
        {
            if (file == null || file.ContentType != "application/pdf") 
                return Results.BadRequest(new ApiError("invalid_file", "Fichier PDF requis."));
            
            var date = DateOnly.FromDateTime(DateTime.Today);

            var bucket = minio.Bucket;
            var key = $"legal/{DateTime.UtcNow:yyyy/MM}/{Guid.NewGuid():N}.pdf";
            
            using var stream = file.OpenReadStream();
            await minio.PutAsync(bucket, key, stream, "application/pdf");

            await using var conn = await db.OpenConnectionAsync();
            var id = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO core.legal_document (titre, reference_code, date_parution, bucket, object_key, size_bytes, uploaded_by)
                VALUES (@titre, @refCode, @date, @bucket, @key, @size, @who)
                RETURNING id",
                new { titre, refCode = referenceCode, date = date.ToDateTime(TimeOnly.MinValue), bucket, key, size = file.Length, who = http.User.Sub() });

            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub(),
                Action = "UPLOAD",
                EntityName = "LegalDocument",
                EntityId = id.ToString(),
                NewValues = titre
            });

            return Results.Created($"/v1/legal-docs/{id}", new { id });
        }).RequireAuthorization(RbacPolicies.IsAdmin)
          .DisableAntiforgery()
          .WithSummary("Importer un document légal")
          .WithDescription("Importe un fichier PDF contenant une nouvelle note de service, une grille ou un décret. Réservé à l'Admin SIRH.");

        // GET /v1/legal-docs/{id}/file
        docs.MapGet("/{id:long}/file", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            MinioStorage minio,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var doc = await conn.QueryFirstOrDefaultAsync("SELECT bucket, object_key FROM core.legal_document WHERE id = @id", new { id });
            if (doc == null) return Results.NotFound();

            string bucket = (string)doc.bucket;
            string key    = (string)doc.object_key;
            
            var ms = await minio.GetStreamAsync(bucket, key);
            if (ms == null) return Results.NotFound(new ApiError("not_found", "Le fichier n'existe plus."));

            Log.Information("Streaming legal document {Id}: {Size} bytes", id, ms.Length);

            var extension = Path.GetExtension(key).ToLower();
            var contentType = extension switch {
                ".pdf" => "application/pdf",
                ".xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                _ => "application/octet-stream"
            };

            return Results.File(ms, contentType, $"document_{id}{extension}");
        }).WithSummary("Consulter un document légal (PDF/Excel/Word)")
          .WithDescription("Téléchargement direct du document légal depuis le stockage.");

        // ─────────────────────────────────────────────────────────────
        // SECTION A : Cotisations Sociales
        // ─────────────────────────────────────────────────────────────
        var contrib = g.MapGroup("/legal-params/contributions")
                       .RequireAuthorization(RbacPolicies.IsAdmin)
                       .WithTags("Admin SIRH | Paramètres Légaux")
                       .WithGroupName("sirh");

        contrib.MapGet("/", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] string? party = null,
            [FromQuery] bool? active = null) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, code, label_fr, rate_pct, cap_amount, party, base_formula_code,
                       lower(effective_period) AS effective_from,
                       upper(effective_period) AS effective_to
                FROM core.contribution_rate
                WHERE org_id = 1
                  AND (@party::text IS NULL OR party = @party::text)
                  AND (@active::bool IS NULL OR (
                        @active = true AND upper_inf(effective_period)
                     ) OR (
                        @active = false AND NOT upper_inf(effective_period)
                  ))
                ORDER BY party, code, lower(effective_period) DESC",
                new { party, active });

            return Results.Ok(rows.Select(MapContributionRate).ToList());
        }).WithSummary("Lister les taux de cotisation")
          .WithDescription("Récupère la liste des cotisations sociales et patronales configurées.");

        contrib.MapGet("/{id:long}", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db, long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var r = await conn.QueryFirstOrDefaultAsync(@"
                SELECT id, code, label_fr, rate_pct, cap_amount, party, base_formula_code,
                       lower(effective_period) AS effective_from,
                       upper(effective_period) AS effective_to
                FROM core.contribution_rate WHERE id = @id", new { id });

            return r is null ? Results.NotFound(new ApiError("not_found", "contribution_rate")) : Results.Ok(MapContributionRate(r));
        }).WithSummary("Détail d'un taux de cotisation")
          .WithDescription("Affiche les détails d'un taux de cotisation.");

        contrib.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromBody] CreateContributionRateRequest req) =>
        {
            var userId = http.User.Sub();
            DateTime effFrom = ToDateTime(req.EffectiveFrom);
            DateTime? effTo = req.EffectiveTo.HasValue ? ToDateTime(req.EffectiveTo.Value) : null;

            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var id = await conn.ExecuteScalarAsync<long>(@"
                    INSERT INTO core.contribution_rate (org_id, code, label_fr, rate_pct, cap_amount, party, base_formula_code, effective_period)
                    VALUES (1, @Code, @LabelFr, @RatePct, @CapAmount, @Party, @BaseFormulaCode, daterange(@EffFrom::date, @EffTo::date))
                    RETURNING id",
                    new { req.Code, req.LabelFr, req.RatePct, req.CapAmount, req.Party, req.BaseFormulaCode, EffFrom = effFrom, EffTo = effTo });

                await audit.LogAsync(new AuditLog {
                    UserId = userId,
                    Action = "CREATE",
                    EntityName = "ContributionRate",
                    EntityId = id.ToString(),
                    NewValues = req.Code
                });

                return Results.Created($"/v1/legal-params/contributions/{id}", new { id });
            }
            catch (PostgresException ex) when (ex.SqlState == "23505")
            {
                return Results.Conflict(new ApiError("conflict", "Un taux avec ce code et cette période existe déjà."));
            }
        }).WithSummary("Créer un taux de cotisation")
          .WithDescription("Ajoute une nouvelle règle ou un nouveau taux de cotisation sociale.");

        contrib.MapPut("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id,
            [FromBody] UpdateContributionRateRequest req) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync(@"
                UPDATE core.contribution_rate
                SET label_fr = @LabelFr, rate_pct = @RatePct, cap_amount = @CapAmount, base_formula_code = @BaseFormulaCode
                WHERE id = @id",
                new { id, req.LabelFr, req.RatePct, req.CapAmount, req.BaseFormulaCode });

            if (rows == 0) return Results.NotFound(new ApiError("not_found", "contribution_rate"));

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "UPDATE",
                EntityName = "ContributionRate",
                EntityId = id.ToString()
            });

            return Results.NoContent();
        }).WithSummary("Modifier un taux de cotisation");

        contrib.MapDelete("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var rows = await conn.ExecuteAsync("DELETE FROM core.contribution_rate WHERE id = @id", new { id });
                if (rows == 0) return Results.NotFound(new ApiError("not_found", "contribution_rate"));

                await audit.LogAsync(new AuditLog {
                    UserId = userId,
                    Action = "DELETE",
                    EntityName = "ContributionRate",
                    EntityId = id.ToString()
                });

                return Results.NoContent();
            }
            catch (PostgresException ex) when (ex.SqlState == "23503")
            {
                return Results.Conflict(new ApiError("conflict", "Ce taux est référencé et ne peut être supprimé."));
            }
        }).WithSummary("Supprimer un taux de cotisation");

        // ─────────────────────────────────────────────────────────────
        // SECTION B : Barème IRPP
        // ─────────────────────────────────────────────────────────────
        var irpp = g.MapGroup("/legal-params/irpp-brackets")
                    .RequireAuthorization(RbacPolicies.IsAdmin)
                    .WithTags("Admin SIRH | Paramètres Légaux")
                    .WithGroupName("sirh");

        irpp.MapGet("/", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] bool? active = null) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, bracket_index, min_amount, max_amount, rate_pct, minorant,
                       lower(effective_period) AS effective_from,
                       upper(effective_period) AS effective_to
                FROM core.tax_irpp_bracket
                WHERE org_id = 1
                  AND (@active::bool IS NULL OR (
                        @active = true AND upper_inf(effective_period)
                     ) OR (
                        @active = false AND NOT upper_inf(effective_period)
                  ))
                ORDER BY lower(effective_period) DESC, bracket_index",
                new { active });

            return Results.Ok(rows.Select(MapIrppBracket).ToList());
        }).WithSummary("Lister les tranches IRPP")
          .WithDescription("Récupère le barème des tranches d'imposition IRPP.");

        irpp.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromBody] CreateIrppBracketRequest req) =>
        {
            var userId = http.User.Sub();
            DateTime effFrom = ToDateTime(req.EffectiveFrom);
            DateTime? effTo = ToDateTime(req.EffectiveTo);

            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var id = await conn.ExecuteScalarAsync<long>(@"
                    INSERT INTO core.tax_irpp_bracket (org_id, bracket_index, min_amount, max_amount, rate_pct, minorant, effective_period)
                    VALUES (1, @BracketIndex, @MinAmount, @MaxAmount, @RatePct, @Minorant,
                            daterange(@EffFrom::date, @EffTo::date))
                    RETURNING id",
                    new { req.BracketIndex, req.MinAmount, req.MaxAmount, req.RatePct, req.Minorant, EffFrom = effFrom, EffTo = effTo });

                await audit.LogAsync(new AuditLog {
                    UserId = userId,
                    Action = "CREATE",
                    EntityName = "IrppBracket",
                    EntityId = id.ToString(),
                    NewValues = req.BracketIndex.ToString()
                });

                return Results.Created($"/v1/legal-params/irpp-brackets/{id}", new { id });
            }
            catch (PostgresException ex) when (ex.SqlState == "23505")
            {
                return Results.Conflict(new ApiError("conflict", "Une tranche avec cet index et cette période existe déjà."));
            }
        }).WithSummary("Créer une tranche IRPP");

        irpp.MapPut("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id,
            [FromBody] UpdateIrppBracketRequest req) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync(@"
                UPDATE core.tax_irpp_bracket
                SET min_amount = @MinAmount, max_amount = @MaxAmount, rate_pct = @RatePct, minorant = @Minorant
                WHERE id = @id",
                new { id, req.MinAmount, req.MaxAmount, req.RatePct, req.Minorant });

            if (rows == 0) return Results.NotFound(new ApiError("not_found", "irpp_bracket"));

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "UPDATE",
                EntityName = "IrppBracket",
                EntityId = id.ToString()
            });

            return Results.NoContent();
        }).WithSummary("Modifier une tranche IRPP");

        irpp.MapDelete("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync("DELETE FROM core.tax_irpp_bracket WHERE id = @id", new { id });
            if (rows == 0) return Results.NotFound(new ApiError("not_found", "irpp_bracket"));

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "DELETE",
                EntityName = "IrppBracket",
                EntityId = id.ToString()
            });

            return Results.NoContent();
        }).WithSummary("Supprimer une tranche IRPP");

        // ─────────────────────────────────────────────────────────────
        // SECTION C : Grille Salariale
        // ─────────────────────────────────────────────────────────────
        var grid = g.MapGroup("/legal-params/salary-grid")
                    .RequireAuthorization(RbacPolicies.IsAdmin)
                    .WithTags("Admin SIRH | Grille Salariale")
                    .WithGroupName("sirh");

        grid.MapGet("/", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] string? cspCode = null,
            [FromQuery] bool? active = null) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, csp_code, echelon, cat_conv_id, base_salary,
                       lower(effective_period) AS effective_from,
                       upper(effective_period) AS effective_to
                FROM core.salary_grid
                WHERE (@cspCode::text IS NULL OR csp_code = @cspCode::text)
                  AND (@active::bool IS NULL OR (
                        @active = true AND upper_inf(effective_period)
                     ) OR (
                        @active = false AND NOT upper_inf(effective_period)
                  ))
                ORDER BY csp_code, echelon, lower(effective_period) DESC",
                new { cspCode, active });

            return Results.Ok(rows.Select(MapSalaryGrid).ToList());
        }).WithSummary("Lister la grille salariale");

        grid.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromBody] CreateSalaryGridEntryRequest req) =>
        {
            var userId = http.User.Sub();
            DateTime effFrom = ToDateTime(req.EffectiveFrom);
            DateTime? effTo = req.EffectiveTo.HasValue ? ToDateTime(req.EffectiveTo.Value) : null;

            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var id = await conn.ExecuteScalarAsync<long>(@"
                    INSERT INTO core.salary_grid (csp_code, echelon, cat_conv_id, base_salary, effective_period)
                    VALUES (@CspCode, @Echelon, @CatConvId, @BaseSalary, daterange(@EffFrom::date, @EffTo::date))
                    RETURNING id",
                    new { req.CspCode, req.Echelon, req.CatConvId, req.BaseSalary, EffFrom = effFrom, EffTo = effTo });

                await audit.LogAsync(new AuditLog {
                    UserId = userId,
                    Action = "CREATE",
                    EntityName = "SalaryGrid",
                    EntityId = id.ToString(),
                    NewValues = $"{req.CspCode}/{req.Echelon}"
                });

                return Results.Created($"/v1/legal-params/salary-grid/{id}", new { id });
            }
            catch (PostgresException ex) when (ex.SqlState == "23P01")
            {
                return Results.Conflict(new ApiError("conflict", "Une entrée chevauchante existe pour ce CSP/échelon et cette période."));
            }
            catch (PostgresException ex) when (ex.SqlState == "23503")
            {
                return Results.BadRequest(new ApiError("bad_request", $"Référence invalide : {ex.ConstraintName}. Vérifiez que le csp_code et cat_conv_id existent."));
            }
        }).WithSummary("Ajouter un échelon à la grille");

        grid.MapPut("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id,
            [FromBody] UpdateSalaryGridEntryRequest req) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync(
                "UPDATE core.salary_grid SET base_salary = @BaseSalary WHERE id = @id",
                new { id, req.BaseSalary });

            if (rows == 0) return Results.NotFound(new ApiError("not_found", "salary_grid"));

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "UPDATE",
                EntityName = "SalaryGrid",
                EntityId = id.ToString()
            });

            return Results.NoContent();
        }).WithSummary("Modifier un salaire de base");

        // ─────────────────────────────────────────────────────────────
        // SECTION D : Indemnités Conventionnelles
        // ─────────────────────────────────────────────────────────────
        var indems = g.MapGroup("/legal-params/cat-conv-indemnities")
                    .RequireAuthorization(RbacPolicies.IsAdmin)
                    .WithTags("Admin SIRH | Paramètres Légaux")
                    .WithGroupName("sirh");

        indems.MapGet("/", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] short? catConvId = null,
            [FromQuery] bool? active = null) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, cat_conv_id, rubrique_code, base_amount, pct, ref_echelon,
                       lower(effective_period) AS effective_from,
                       upper(effective_period) AS effective_to
                FROM core.cat_conv_indemnity
                WHERE (@catConvId::smallint IS NULL OR cat_conv_id = @catConvId::smallint)
                  AND (@active::bool IS NULL OR (
                        @active = true AND upper_inf(effective_period)
                     ) OR (
                        @active = false AND NOT upper_inf(effective_period)
                  ))
                ORDER BY cat_conv_id, rubrique_code, lower(effective_period) DESC",
                new { catConvId, active });

            return Results.Ok(rows.Select(MapCatConvIndemnity).ToList());
        }).WithSummary("Lister les indemnités par catégorie conventionnelle");

        indems.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromBody] CreateCatConvIndemnityRequest req) =>
        {
            var userId = http.User.Sub();
            DateTime effFrom = ToDateTime(req.EffectiveFrom);
            DateTime? effTo = req.EffectiveTo.HasValue ? ToDateTime(req.EffectiveTo.Value) : null;

            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var id = await conn.ExecuteScalarAsync<long>(@"
                    INSERT INTO core.cat_conv_indemnity (cat_conv_id, rubrique_code, base_amount, pct, ref_echelon, effective_period)
                    VALUES (@CatConvId, @RubriqueCode, @BaseAmount, @Pct, @RefEchelon, daterange(@EffFrom::date, @EffTo::date))
                    RETURNING id",
                    new { req.CatConvId, req.RubriqueCode, req.BaseAmount, req.Pct, req.RefEchelon, EffFrom = effFrom, EffTo = effTo });

                await audit.LogAsync(new AuditLog {
                    UserId = userId,
                    Action = "CREATE",
                    EntityName = "CatConvIndemnity",
                    EntityId = id.ToString(),
                    NewValues = $"{req.CatConvId}/{req.RubriqueCode}"
                });

                return Results.Created($"/v1/legal-params/cat-conv-indemnities/{id}", new { id });
            }
            catch (PostgresException ex) when (ex.SqlState == "23P01" || ex.SqlState == "23505")
            {
                return Results.Conflict(new ApiError("conflict", "Une entrée chevauchante existe pour cette catégorie et rubrique sur cette période."));
            }
            catch (PostgresException ex) when (ex.SqlState == "23514")
            {
                return Results.BadRequest(new ApiError("bad_request", "Soit base_amount, soit pct+ref_echelon doivent être fournis."));
            }
            catch (PostgresException ex) when (ex.SqlState == "23503")
            {
                return Results.BadRequest(new ApiError("bad_request", $"Référence invalide : {ex.ConstraintName}. Vérifiez que cat_conv_id et rubrique_code existent."));
            }
        }).WithSummary("Ajouter une indemnité pour une catégorie");

        indems.MapPut("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id,
            [FromBody] UpdateCatConvIndemnityRequest req) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            try {
                var rows = await conn.ExecuteAsync(
                    "UPDATE core.cat_conv_indemnity SET base_amount = @BaseAmount, pct = @Pct, ref_echelon = @RefEchelon WHERE id = @id",
                    new { id, req.BaseAmount, req.Pct, req.RefEchelon });

                if (rows == 0) return Results.NotFound(new ApiError("not_found", "cat_conv_indemnity"));

                await audit.LogAsync(new AuditLog {
                    UserId = userId,
                    Action = "UPDATE",
                    EntityName = "CatConvIndemnity",
                    EntityId = id.ToString()
                });

                return Results.NoContent();
            }
            catch (PostgresException ex) when (ex.SqlState == "23514")
            {
                return Results.BadRequest(new ApiError("bad_request", "Soit base_amount, soit pct+ref_echelon doivent être fournis."));
            }
        }).WithSummary("Modifier le montant d'une indemnité conventionnelle");

        indems.MapDelete("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync("DELETE FROM core.cat_conv_indemnity WHERE id = @id", new { id });
            if (rows == 0) return Results.NotFound(new ApiError("not_found", "cat_conv_indemnity"));

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "DELETE",
                EntityName = "CatConvIndemnity",
                EntityId = id.ToString()
            });

            return Results.NoContent();
        }).WithSummary("Supprimer une indemnité conventionnelle");

        // ─────────────────────────────────────────────────────────────
        // SECTION E : Consultation Employé (SIRH)
        // ─────────────────────────────────────────────────────────────
        g.MapGet("/employees/{id:long}/gains-retenues", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            long id,
            [FromQuery] long? periodId = null) =>
        {
            var u = http.User;
            // Un admin SIRH peut tout voir, un employé ne voit que les siens
            if (!u.HasAny("ADMIN_SIRH", "GESTIONNAIRE_PAIE") && u.EmployeeId() != id) 
                return Results.Forbid();

            await using var conn = await db.OpenConnectionAsync();
            
            // 1. Trouver le bulletin
            var head = await conn.QueryFirstOrDefaultAsync(@"
                SELECT id AS payslip_id, employee_id, matricule, full_name, period_id, status
                FROM pay.payslip 
                WHERE employee_id = @id 
                  AND (@periodId::bigint IS NULL OR period_id = @periodId::bigint)
                ORDER BY period_id DESC 
                LIMIT 1", new { id, periodId });

            if (head is null) return Results.NotFound(new ApiError("not_found", "Aucun bulletin trouvé."));

            // 2. Lignes de gains et retenues
            var lines = (await conn.QueryAsync(@"
                SELECT section, rubrique_code, rubrique_label, base, rate, quantity, amount, sign, display_order, slice_kind
                  FROM legacy_compat.v_payslip_pdf
                 WHERE payslip_id = @payslip_id
                 ORDER BY display_order, rubrique_code", new { payslip_id = (long)head.payslip_id })).ToList();

            var sections = lines.GroupBy(l => (string)l.section)
                .Select(g => new PayslipSection(
                    g.Key, 
                    g.Sum(l => Convert.ToDecimal(l.amount) * Convert.ToInt32(l.sign)),
                    g.Select(l => {
                        var d = new Dictionary<string, object>((IDictionary<string, object>)l, StringComparer.OrdinalIgnoreCase);
                        return new PayslipLine(
                            d["rubrique_code"]?.ToString() ?? "",
                            d["rubrique_label"]?.ToString() ?? "",
                            d.TryGetValue("base", out var b) && b != null ? (decimal?)Convert.ToDecimal(b) : null,
                            d.TryGetValue("rate", out var r) && r != null ? (decimal?)Convert.ToDecimal(r) : null,
                            d.TryGetValue("quantity", out var q) && q != null ? (decimal?)Convert.ToDecimal(q) : null,
                            Convert.ToDecimal(d["amount"]),
                            Convert.ToInt32(d["sign"]),
                            d.TryGetValue("slice_kind", out var sk) ? sk?.ToString() ?? "N" : "N",
                            Convert.ToInt32(d["display_order"])
                        );
                    }).ToList()
                ))
                .OrderBy(s => s.Section == "GAIN_IMP" ? 1 : s.Section == "GAIN_NIMP" ? 2 : s.Section == "RET" ? 3 : s.Section == "COT_SAL" ? 4 : 5)
                .ToList();

            return Results.Ok(new {
                Header = head,
                Sections = sections
            });
        }).WithTags("Admin SIRH | Gestion des Employés")
          .WithGroupName("sirh")
          .WithSummary("Gains et Retenues (Vue SIRH)")
          .WithDescription("Affiche le détail financier d'un agent pour la période spécifiée ou la plus récente.");

        // ─────────────────────────────────────────────────────────────
        // SECTION F : Vue par Catégorie (SIRH)
        // ─────────────────────────────────────────────────────────────
        g.MapGet("/legal-params/categories/{id:int}/elements", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            int id) =>
        {
            await using var conn = await db.OpenConnectionAsync();

            // 0. Récupérer les infos de la catégorie
            var category = await conn.QueryFirstOrDefaultAsync(@"
                SELECT id, code, label_fr FROM core.collective_agreement_category WHERE id = @id", new { id });
            
            if (category is null) return Results.NotFound(new ApiError("not_found", "Catégorie non trouvée."));

            // 1. Récupérer les salaires de base (par échelon) pour cette catégorie
            var salaries = await conn.QueryAsync(@"
                SELECT echelon, base_salary
                FROM core.salary_grid
                WHERE cat_conv_id = @id AND upper_inf(effective_period)
                ORDER BY echelon", new { id });

            // 2. Récupérer les indemnités configurées pour cette catégorie
            var indemnities = await conn.QueryAsync(@"
                SELECT r.label_fr AS rubrique_label, r.section, i.rubrique_code, 
                       i.base_amount, i.pct, i.ref_echelon
                FROM core.cat_conv_indemnity i
                JOIN pay.rubrique r ON r.code = i.rubrique_code
                WHERE i.cat_conv_id = @id AND upper_inf(i.effective_period)
                ORDER BY r.section, i.rubrique_code", new { id });

            return Results.Ok(new {
                Category = category,
                BaseSalaries = salaries,
                Indemnities = indemnities.Select(i => {
                    var d = (IDictionary<string, object>)i;
                    return new {
                        RubriqueCode = d["rubrique_code"],
                        Label = d["rubrique_label"],
                        Section = d["section"],
                        BaseAmount = d["base_amount"],
                        Percentage = d["pct"],
                        RefEchelon = d["ref_echelon"]
                    };
                })
            });
        }).WithTags("Admin SIRH | Paramètres Légaux")
          .WithGroupName("sirh")
          .WithSummary("Éléments de paie par catégorie")
          .WithDescription("Affiche les salaires de base et les indemnités conventionnelles paramétrés pour une catégorie donnée.");
    }

    private static DateOnly ToDateOnly(object? val)
    {
        if (val == null || val is DBNull) return DateOnly.MinValue;
        if (val is DateOnly d) return d;
        if (val is DateTime dt) return DateOnly.FromDateTime(dt);
        if (val is DateTimeOffset dto) return DateOnly.FromDateTime(dto.DateTime);
        try
        {
            dynamic dyn = val;
            return new DateOnly((int)dyn.Year, (int)dyn.Month, (int)dyn.Day);
        }
        catch
        {
            if (DateOnly.TryParse(val.ToString(), out var parsed))
                return parsed;
        }
        return DateOnly.MinValue;
    }

    private static DateOnly? ToNullableDateOnly(object? val)
    {
        if (val == null || val is DBNull) return null;
        if (val is DateOnly d) return d;
        if (val is DateTime dt) return DateOnly.FromDateTime(dt);
        if (val is DateTimeOffset dto) return DateOnly.FromDateTime(dto.DateTime);
        try
        {
            dynamic dyn = val;
            return new DateOnly((int)dyn.Year, (int)dyn.Month, (int)dyn.Day);
        }
        catch
        {
            if (DateOnly.TryParse(val.ToString(), out var parsed))
                return parsed;
        }
        return null;
    }

    private static ContributionRateDto MapContributionRate(dynamic r) 
    {
        var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
        T Val<T>(string k, T def = default!) => d.TryGetValue(k, out var v) && v != null && v != DBNull.Value ? (T)Convert.ChangeType(v, typeof(T)) : def;

        return new ContributionRateDto(
            Val<long>("id"),
            d.TryGetValue("code", out var c) ? c?.ToString() ?? "" : "",
            d.TryGetValue("label_fr", out var l) ? l?.ToString() ?? "" : "",
            Val<decimal>("rate_pct"),
            d.TryGetValue("cap_amount", out var ca) && ca != null && ca != DBNull.Value ? (decimal?)Convert.ToDecimal(ca) : null,
            d.TryGetValue("party", out var p) ? p?.ToString() ?? "" : "",
            d.TryGetValue("base_formula_code", out var bfc) ? bfc?.ToString() : null,
            ToDateOnly(d.TryGetValue("effective_from", out var ef) ? ef : null),
            ToNullableDateOnly(d.TryGetValue("effective_to", out var et) ? et : null)
        );
    }

    private static dynamic MapIrppBracket(dynamic r) 
    {
        var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
        T Val<T>(string k, T def = default!) => d.TryGetValue(k, out var v) && v != null && v != DBNull.Value ? (T)Convert.ChangeType(v, typeof(T)) : def;

        return new {
            Id = Val<long>("id"),
            BracketIndex = Val<int>("bracket_index"),
            MinAmount = Val<decimal>("min_amount"),
            MaxAmount = d.TryGetValue("max_amount", out var ma) && ma != null && ma != DBNull.Value ? (decimal?)Convert.ToDecimal(ma) : null,
            RatePct = Val<decimal>("rate_pct"),
            Minorant = Val<decimal>("minorant"),
            EffectiveFrom = ToDateOnly(d.TryGetValue("effective_from", out var ef) ? ef : null),
            EffectiveTo = ToNullableDateOnly(d.TryGetValue("effective_to", out var et) ? et : null)
        };
    }

    private static dynamic MapSalaryGrid(dynamic r) 
    {
        var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
        T Val<T>(string k, T def = default!) => d.TryGetValue(k, out var v) && v != null && v != DBNull.Value ? (T)Convert.ChangeType(v, typeof(T)) : def;

        return new {
            Id = Val<long>("id"),
            CspCode = d.TryGetValue("csp_code", out var c) ? c?.ToString() : null,
            Echelon = Val<int>("echelon"),
            CatConvId = d.TryGetValue("cat_conv_id", out var cc) && cc != null && cc != DBNull.Value ? (int?)Convert.ToInt32(cc) : null,
            BaseSalary = Val<decimal>("base_salary"),
            EffectiveFrom = ToDateOnly(d.TryGetValue("effective_from", out var ef) ? ef : null),
            EffectiveTo = ToNullableDateOnly(d.TryGetValue("effective_to", out var et) ? et : null)
        };
    }

    private static CatConvIndemnityDto MapCatConvIndemnity(dynamic r)
    {
        var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
        T Val<T>(string k, T def = default!) => d.TryGetValue(k, out var v) && v != null && v != DBNull.Value ? (T)Convert.ChangeType(v, typeof(T)) : def;

        return new CatConvIndemnityDto(
            Val<long>("id"),
            Val<short>("cat_conv_id"),
            d.TryGetValue("rubrique_code", out var rc) ? rc?.ToString() ?? "" : "",
            d.TryGetValue("base_amount", out var ba) && ba != null && ba != DBNull.Value ? (decimal?)Convert.ToDecimal(ba) : null,
            d.TryGetValue("pct", out var pct) && pct != null && pct != DBNull.Value ? (decimal?)Convert.ToDecimal(pct) : null,
            d.TryGetValue("ref_echelon", out var re) && re != null && re != DBNull.Value ? (short?)Convert.ToInt16(re) : null,
            ToDateOnly(d.TryGetValue("effective_from", out var ef) ? ef : null),
            ToNullableDateOnly(d.TryGetValue("effective_to", out var et) ? et : null)
        );
    }
}
