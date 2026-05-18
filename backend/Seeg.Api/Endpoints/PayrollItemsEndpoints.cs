using System.Xml.Serialization;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using System.Security.Claims;

namespace Seeg.Api.Endpoints;

public static class PayrollItemsEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        var group = g.MapGroup("/payroll-items")
                     .RequireAuthorization(RbacPolicies.IsAdmin)
                     .WithTags("Admin SIRH | Rubriques de Paie")
                     .WithGroupName("sirh");

        // GET /v1/payroll-items
        group.MapGet("/", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] int page = 1,
            [FromQuery] int limit = 50,
            [FromQuery] string? search = null,
            [FromQuery] string? classification = null,
            [FromQuery] bool? isActive = null) =>
        {
            page = Math.Max(1, page);
            limit = Math.Clamp(limit, 1, 200);

            var sql = @"
                WITH base AS (
                    SELECT r.code, r.label_fr, r.label_en, r.classification, r.template, r.section, r.display_order, 
                           r.print_on_payslip, r.formula_code, r.legacy_codes,
                           r.categorie_college, r.description, r.base_calcul, r.taux, r.montant_valeur, r.plafond, r.seuil,
                           r.is_irpp, r.is_tcs, r.is_cnss, r.is_cnamgs, r.regle_calcul, r.regle_metier, r.regle_metier_label,
                           r.parametres_associes::text AS parametres_associes, r.reference_legale_id, l.titre AS reference_legale_titre,
                           NOT isempty(r.effective_period) AND (upper(r.effective_period) IS NULL OR upper(r.effective_period) > CURRENT_DATE) AS is_active
                    FROM pay.rubrique r
                    LEFT JOIN core.legal_document l ON l.id = r.reference_legale_id
                    WHERE (@search IS NULL OR r.code ILIKE '%' || @search || '%' OR r.label_fr ILIKE '%' || @search || '%')
                      AND (@classification IS NULL OR r.classification = @classification)
                )
                SELECT (SELECT count(*) FROM base WHERE (@isActive IS NULL OR is_active = @isActive)) AS total, b.*
                FROM base b
                WHERE (@isActive IS NULL OR is_active = @isActive)
                ORDER BY classification, display_order, code
                LIMIT @lim OFFSET @off;
            ";

            await using var conn = await db.OpenConnectionAsync();
            var rows = (await conn.QueryAsync(sql, new {
                search, classification, isActive,
                lim = limit, off = (page - 1) * limit
            })).ToList();

            long total = rows.Count == 0 ? 0L : (long)rows[0].total;
            int pages = (int)Math.Ceiling(total / (double)limit);

            var items = rows.Select(r => new PayrollItemDto(
                Code: (string)r.code,
                LabelFr: (string)r.label_fr,
                LabelEn: (string?)r.label_en,
                Classification: (string)r.classification,
                Template: (string)r.template,
                Section: (string)r.section,
                DisplayOrder: (int)r.display_order,
                PrintOnPayslip: (bool)r.print_on_payslip,
                FormulaCode: (string?)r.formula_code,
                IsActive: (bool)r.is_active,
                LegacyCodes: r.legacy_codes != null ? new List<string>((string[])r.legacy_codes) : new List<string>(),
                CategorieCollege: (string?)r.categorie_college,
                Description: (string?)r.description,
                BaseCalcul: (string?)r.base_calcul,
                Taux: (decimal?)r.taux,
                MontantValeur: (decimal?)r.montant_valeur,
                Plafond: (decimal?)r.plafond,
                Seuil: (string?)r.seuil,
                IsIrpp: (bool?)r.is_irpp,
                IsTcs: (bool?)r.is_tcs,
                IsCnss: (bool?)r.is_cnss,
                IsCnamgs: (bool?)r.is_cnamgs,
                RegleCalcul: (string?)r.regle_calcul,
                RegleMetier: (string?)r.regle_metier,
                RegleMetierLabel: (string?)r.regle_metier_label,
                ParametresAssocies: (string?)r.parametres_associes,
                ReferenceLegaleId: (long?)r.reference_legale_id,
                ReferenceLegaleTitre: (string?)r.reference_legale_titre
            )).ToList();

            return Results.Ok(new { Data = items, Pagination = new PaginationData(page, limit, total, pages) });
        })
        .WithSummary("Lister les rubriques de paie")
        .WithDescription("Récupère la liste des rubriques (gains, retenues, charges) filtrable par statut et classification.");

        // GET /v1/payroll-items/{code}
        group.MapGet("/{code}", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            string code) =>
        {
            var sql = @"
                SELECT r.code, r.label_fr, r.label_en, r.classification, r.template, r.section, r.display_order, 
                       r.print_on_payslip, r.formula_code, r.legacy_codes,
                       r.categorie_college, r.description, r.base_calcul, r.taux, r.montant_valeur, r.plafond, r.seuil,
                       r.is_irpp, r.is_tcs, r.is_cnss, r.is_cnamgs, r.regle_calcul, r.regle_metier, r.regle_metier_label,
                       NOT isempty(r.effective_period) AND (upper(r.effective_period) IS NULL OR upper(r.effective_period) > CURRENT_DATE) AS is_active
                FROM pay.rubrique r
                LEFT JOIN core.legal_document l ON l.id = r.reference_legale_id
                WHERE r.code = @code
            ";

            await using var conn = await db.OpenConnectionAsync();
            var r = await conn.QueryFirstOrDefaultAsync(sql, new { code });

            if (r == null) return Results.NotFound(new ApiError("not_found", "payroll_item"));

            var item = new PayrollItemDto(
                Code: (string)r.code,
                LabelFr: (string)r.label_fr,
                LabelEn: (string?)r.label_en,
                Classification: (string)r.classification,
                Template: (string)r.template,
                Section: (string)r.section,
                DisplayOrder: (int)r.display_order,
                PrintOnPayslip: (bool)r.print_on_payslip,
                FormulaCode: (string?)r.formula_code,
                IsActive: (bool)r.is_active,
                LegacyCodes: r.legacy_codes != null ? new List<string>((string[])r.legacy_codes) : new List<string>(),
                CategorieCollege: (string?)r.categorie_college,
                Description: (string?)r.description,
                BaseCalcul: (string?)r.base_calcul,
                Taux: (decimal?)r.taux,
                MontantValeur: (decimal?)r.montant_valeur,
                Plafond: (decimal?)r.plafond,
                Seuil: (string?)r.seuil,
                IsIrpp: (bool?)r.is_irpp,
                IsTcs: (bool?)r.is_tcs,
                IsCnss: (bool?)r.is_cnss,
                IsCnamgs: (bool?)r.is_cnamgs,
                RegleCalcul: (string?)r.regle_calcul,
                RegleMetier: (string?)r.regle_metier,
                RegleMetierLabel: (string?)r.regle_metier_label,
                ParametresAssocies: (string?)r.parametres_associes,
                ReferenceLegaleId: (long?)r.reference_legale_id,
                ReferenceLegaleTitre: (string?)r.reference_legale_titre
            );

            return Results.Ok(item);
        })
        .WithSummary("Détail d'une rubrique")
        .WithDescription("Consulte la configuration complète d'une rubrique de paie spécifique via son code.");

        // POST /v1/payroll-items
        group.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromBody] CreatePayrollItemRequest req) =>
        {
            var u = http.User;
            var userId = u.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";

            await using var conn = await db.OpenConnectionAsync();
            
            var exists = await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM pay.rubrique WHERE code = @Code)", new { req.Code });
            if (exists) return Results.Conflict(new ApiError("conflict", "Payroll item code already exists."));

            var sql = @"
                INSERT INTO pay.rubrique (
                    code, label_fr, label_en, classification, template, section, display_order, print_on_payslip, formula_code, legacy_codes,
                    categorie_college, description, base_calcul, taux, montant_valeur, plafond, seuil,
                    is_irpp, is_tcs, is_cnss, is_cnamgs, regle_calcul, regle_metier, regle_metier_label, parametres_associes, reference_legale_id,
                    effective_period
                )
                VALUES (
                    @Code, @LabelFr, @LabelEn, @Classification, @Template, @Section, @DisplayOrder, @PrintOnPayslip, @FormulaCode, @LegacyCodes,
                    @CategorieCollege, @Description, @BaseCalcul, @Taux, @MontantValeur, @Plafond, @Seuil,
                    @IsIrpp, @IsTcs, @IsCnss, @IsCnamgs, @RegleCalcul, @RegleMetier, @RegleMetierLabel, @ParametresAssocies::jsonb, @ReferenceLegaleId,
                    daterange(CURRENT_DATE, NULL::date)
                );
            ";

            try
            {
                var legacyCodesArray = req.LegacyCodes?.ToArray();
                var paramsAssociesStr = req.ParametresAssocies != null ? System.Text.Json.JsonSerializer.Serialize(req.ParametresAssocies) : null;
                await conn.ExecuteAsync(sql, new {
                    req.Code, req.LabelFr, req.LabelEn, req.Classification, req.Template, req.Section, req.DisplayOrder, req.PrintOnPayslip, req.FormulaCode, LegacyCodes = legacyCodesArray,
                    req.CategorieCollege, req.Description, req.BaseCalcul, req.Taux, req.MontantValeur, req.Plafond, req.Seuil,
                    req.IsIrpp, req.IsTcs, req.IsCnss, req.IsCnamgs, req.RegleCalcul, req.RegleMetier, req.RegleMetierLabel,
                    ParametresAssocies = paramsAssociesStr, req.ReferenceLegaleId
                });

                await LogActivityAsync(conn, userId, "ADMIN_SIRH", "RUBRIQUES", "CREATE", $"Rubrique {req.Code} créée");

                return Results.Created($"/api/v1/payroll-items/{req.Code}", new { code = req.Code });
            }
            catch (PostgresException ex) when (ex.SqlState == "23514") // Check violation
            {
                return Results.BadRequest(new ApiError("validation_error", $"Constraint violation: {ex.MessageText}"));
            }
        });

        // PUT /v1/payroll-items/{code}
        group.MapPut("/{code}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            string code,
            [FromBody] UpdatePayrollItemRequest req) =>
        {
            var u = http.User;
            var userId = u.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";

            await using var conn = await db.OpenConnectionAsync();
            
            Console.WriteLine($"DEBUG PUT: code='{code}', class='{req.Classification}' (len={req.Classification?.Length}), sect='{req.Section}' (len={req.Section?.Length})");
            
            var sql = @"
                UPDATE pay.rubrique
                SET label_fr = @LabelFr, label_en = @LabelEn, classification = @Classification,
                    template = @Template, section = @Section, display_order = @DisplayOrder,
                    print_on_payslip = @PrintOnPayslip, formula_code = @FormulaCode, legacy_codes = @LegacyCodes,
                    categorie_college = @CategorieCollege, description = @Description, base_calcul = @BaseCalcul,
                    taux = @Taux, montant_valeur = @MontantValeur, plafond = @Plafond, seuil = @Seuil,
                    is_irpp = @IsIrpp, is_tcs = @IsTcs, is_cnss = @IsCnss, is_cnamgs = @IsCnamgs,
                    regle_calcul = @RegleCalcul, regle_metier = @RegleMetier, regle_metier_label = @RegleMetierLabel,
                    parametres_associes = @ParametresAssocies::jsonb, reference_legale_id = @ReferenceLegaleId
                WHERE code = @Code;
            ";

            try
            {
                var legacyCodesArray = req.LegacyCodes?.ToArray();
                var paramsAssociesStr = req.ParametresAssocies != null ? System.Text.Json.JsonSerializer.Serialize(req.ParametresAssocies) : null;
                var rows = await conn.ExecuteAsync(sql, new {
                    Code = code, req.LabelFr, req.LabelEn, req.Classification, req.Template, req.Section, req.DisplayOrder, req.PrintOnPayslip, req.FormulaCode, LegacyCodes = legacyCodesArray,
                    req.CategorieCollege, req.Description, req.BaseCalcul, req.Taux, req.MontantValeur, req.Plafond, req.Seuil,
                    req.IsIrpp, req.IsTcs, req.IsCnss, req.IsCnamgs, req.RegleCalcul, req.RegleMetier, req.RegleMetierLabel,
                    ParametresAssocies = paramsAssociesStr, req.ReferenceLegaleId
                });

                if (rows == 0) return Results.NotFound(new ApiError("not_found", "payroll_item"));

                await LogActivityAsync(conn, userId, "ADMIN_SIRH", "RUBRIQUES", "UPDATE", $"Rubrique {code} modifiée");

                return Results.NoContent();
            }
            catch (PostgresException ex) when (ex.SqlState == "23514")
            {
                return Results.BadRequest(new ApiError("validation_error", $"Constraint violation: {ex.MessageText}"));
            }
        });

        // PATCH /v1/payroll-items/{code}/status
        group.MapPatch("/{code}/status", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            string code,
            [FromBody] bool isActive) =>
        {
            var u = http.User;
            var userId = u.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";

            await using var conn = await db.OpenConnectionAsync();
            
            // If isActive = false, we set the upper bound to CURRENT_DATE.
            // If isActive = true, we set the upper bound to NULL.
            var sql = isActive 
                ? "UPDATE pay.rubrique SET effective_period = daterange(CURRENT_DATE, NULL::date) WHERE code = @code"
                : "UPDATE pay.rubrique SET effective_period = daterange(lower(effective_period), CURRENT_DATE) WHERE code = @code";

            var rows = await conn.ExecuteAsync(sql, new { code });
            if (rows == 0) return Results.NotFound(new ApiError("not_found", "payroll_item"));

            await LogActivityAsync(conn, userId, "ADMIN_SIRH", "RUBRIQUES", "STATUS_CHANGE", $"Rubrique {code} statut: {isActive}");
            return Results.NoContent();
        })
        .WithSummary("Basculer le statut Actif/Inactif")
        .WithDescription("Désactive ou réactive une rubrique. Une rubrique inactive est ignorée par le moteur de calcul.");

        // DELETE /v1/payroll-items/{code}
        group.MapDelete("/{code}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            string code) =>
        {
            var u = http.User;
            var userId = u.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";

            await using var conn = await db.OpenConnectionAsync();
            
            try
            {
                var rows = await conn.ExecuteAsync("DELETE FROM pay.rubrique WHERE code = @code", new { code });
                if (rows == 0) return Results.NotFound(new ApiError("not_found", "payroll_item"));

                await LogActivityAsync(conn, userId, "ADMIN_SIRH", "RUBRIQUES", "DELETE", $"Rubrique {code} supprimée");
                return Results.NoContent();
            }
            catch (PostgresException ex) when (ex.SqlState == "23503") // Foreign key violation
            {
                return Results.Conflict(new ApiError("conflict", "Rubrique est utilisée et ne peut être supprimée."));
            }
        });

        // GET /v1/payroll-items/export
        group.MapGet("/export", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT code, label_fr, label_en, classification, template, section, display_order, 
                       print_on_payslip, formula_code, legacy_codes
                FROM pay.rubrique
                ORDER BY code
            ");

            var list = new PayrollItemXmlList
            {
                Items = rows.Select(r => new PayrollItemXml
                {
                    Code = (string)r.code,
                    LabelFr = (string)r.label_fr,
                    LabelEn = (string?)r.label_en,
                    Classification = (string)r.classification,
                    Template = (string)r.template,
                    Section = (string)r.section,
                    DisplayOrder = (int)r.display_order,
                    PrintOnPayslip = (bool)r.print_on_payslip,
                    FormulaCode = (string?)r.formula_code,
                    LegacyCodesStr = r.legacy_codes != null ? string.Join(",", (string[])r.legacy_codes) : null
                }).ToList()
            };

            var serializer = new XmlSerializer(typeof(PayrollItemXmlList));
            using var ms = new MemoryStream();
            using (var writer = System.Xml.XmlWriter.Create(ms, new System.Xml.XmlWriterSettings { 
                Encoding = System.Text.Encoding.UTF8,
                Indent = true 
            }))
            {
                serializer.Serialize(writer, list);
            }
            
            return Results.File(ms.ToArray(), "application/xml", "rubriques_export.xml");
        })
        .WithSummary("Exporter les rubriques (XML)")
        .WithDescription("Génère un fichier d'export au format XML contenant l'intégralité du référentiel des rubriques.");

        // POST /v1/payroll-items/import
        group.MapPost("/import", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            IFormFile file) =>
        {
            if (file == null || file.Length == 0) return Results.BadRequest(new ApiError("invalid_request", "No file provided"));

            var u = http.User;
            var userId = u.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "system";

            try
            {
                using var reader = new StreamReader(file.OpenReadStream());
                var serializer = new XmlSerializer(typeof(PayrollItemXmlList));
                var data = (PayrollItemXmlList?)serializer.Deserialize(reader);

                if (data?.Items == null || !data.Items.Any())
                    return Results.BadRequest(new ApiError("invalid_request", "Invalid XML format or empty list"));

                await using var conn = await db.OpenConnectionAsync();
                int imported = 0;

                // Simple Upsert logic
                var sql = @"
                    INSERT INTO pay.rubrique (code, label_fr, label_en, classification, template, section, display_order, print_on_payslip, formula_code, legacy_codes, effective_period)
                    VALUES (@Code, @LabelFr, @LabelEn, @Classification, @Template, @Section, @DisplayOrder, @PrintOnPayslip, @FormulaCode, @LegacyCodes, daterange(CURRENT_DATE, NULL::date))
                    ON CONFLICT (code) DO UPDATE SET 
                        label_fr = EXCLUDED.label_fr,
                        label_en = EXCLUDED.label_en,
                        classification = EXCLUDED.classification,
                        template = EXCLUDED.template,
                        section = EXCLUDED.section,
                        display_order = EXCLUDED.display_order,
                        print_on_payslip = EXCLUDED.print_on_payslip,
                        formula_code = EXCLUDED.formula_code,
                        legacy_codes = EXCLUDED.legacy_codes;
                ";

                foreach (var item in data.Items)
                {
                    string[]? legacyCodesArray = null;
                    if (!string.IsNullOrEmpty(item.LegacyCodesStr))
                    {
                        legacyCodesArray = item.LegacyCodesStr.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
                    }

                    try
                    {
                        await conn.ExecuteAsync(sql, new {
                            item.Code, item.LabelFr, item.LabelEn, item.Classification, item.Template, item.Section, item.DisplayOrder, item.PrintOnPayslip, item.FormulaCode, LegacyCodes = legacyCodesArray
                        });
                        imported++;
                    }
                    catch (PostgresException)
                    {
                        // Log skipped items if constraint fails
                        continue;
                    }
                }

                await LogActivityAsync(conn, userId, "ADMIN_SIRH", "RUBRIQUES", "IMPORT", $"Import XML terminé: {imported} rubriques");
                return Results.Ok(new { message = $"{imported} items imported successfully" });
            }
            catch (Exception ex)
            {
                return Results.BadRequest(new ApiError("invalid_request", $"Failed to process XML: {ex.Message}"));
            }
        })
        .DisableAntiforgery() // Required for Minimal API form file uploads without antiforgery token
        .WithSummary("Importer des rubriques (XML)")
        .WithDescription("Importe en masse un lot de rubriques depuis un fichier XML. Valide le schéma et met à jour le référentiel.");
    }

    private static async Task LogActivityAsync(NpgsqlConnection conn, string actorId, string actorRole, string module, string action, string details)
    {
        await conn.ExecuteAsync(@"
            INSERT INTO audit.event_log (actor_user_id, actor_role, target_kind, action, note)
            VALUES (@actorId, @actorRole, @module, @action, @details)",
            new { actorId, actorRole, module, action, details });
    }
}

