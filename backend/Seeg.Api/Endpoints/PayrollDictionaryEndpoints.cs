using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Models;

namespace Seeg.Api.Endpoints;

public static class PayrollDictionaryEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        var dict = g.MapGroup("/payroll-dictionary")
                    .RequireAuthorization()
                    .WithTags("Admin SIRH | Documents de Référence")
                    .WithGroupName("sirh");

        // 1. LISTER (GET /v1/payroll-dictionary)
        dict.MapGet("/", async ([FromKeyedServices("ro")] NpgsqlDataSource db) => {
            await using var conn = await db.OpenConnectionAsync();
            var sql = @"
                SELECT r.code, r.label_fr AS LabelFr, r.section AS Section, r.categorie_college AS CategorieCollege,
                       r.description, r.base_calcul AS BaseCalcul, r.taux, r.montant_valeur AS MontantValeur,
                       r.plafond, r.seuil, r.is_irpp AS IsIrpp, r.is_tcs AS IsTcs, r.is_cnss AS IsCnss,
                       r.is_cnamgs AS IsCnamgs, r.regle_calcul AS RegleCalcul, r.regle_metier AS RegleMetier,
                       r.regle_metier_label AS RegleMetierLabel, r.parametres_associes::text AS ParametresAssocies,
                       r.reference_legale_id AS ReferenceLegaleId, l.titre AS ReferenceLegaleTitre,
                       r.is_active AS IsActive
                FROM pay.rubrique r
                LEFT JOIN core.legal_document l ON l.id = r.reference_legale_id
                ORDER BY r.code";
            
            var items = await conn.QueryAsync<PayrollElementDto>(sql);
            return Results.Ok(items);
        }).WithSummary("Lister le dictionnaire des rubriques de paie");

        // 2. AJOUTER / MODIFIER (POST /v1/payroll-dictionary)
        dict.MapPost("/", async (NpgsqlDataSource db, [FromBody] UpsertPayrollElementRequest req) => {
            await using var conn = await db.OpenConnectionAsync();
            var sql = @"
                INSERT INTO pay.rubrique (
                    code, label_fr, section, classification, template, display_order,
                    categorie_college, description, base_calcul, taux, montant_valeur,
                    plafond, seuil, is_irpp, is_tcs, is_cnss, is_cnamgs,
                    regle_calcul, regle_metier, regle_metier_label, parametres_associes,
                    reference_legale_id, is_active
                ) VALUES (
                    @Code, @LabelFr, @Section, @Classification, 'amount', 0,
                    @CategorieCollege, @Description, @BaseCalcul, @Taux, @MontantValeur,
                    @Plafond, @Seuil, @IsIrpp, @IsTcs, @IsCnss, @IsCnamgs,
                    @RegleCalcul, @RegleMetier, @RegleMetierLabel, @ParametresAssocies::jsonb,
                    @ReferenceLegaleId, @IsActive
                )
                ON CONFLICT (code) DO UPDATE SET
                    label_fr = EXCLUDED.label_fr,
                    section = EXCLUDED.section,
                    categorie_college = EXCLUDED.categorie_college,
                    description = EXCLUDED.description,
                    base_calcul = EXCLUDED.base_calcul,
                    taux = EXCLUDED.taux,
                    montant_valeur = EXCLUDED.montant_valeur,
                    plafond = EXCLUDED.plafond,
                    seuil = EXCLUDED.seuil,
                    is_irpp = EXCLUDED.is_irpp,
                    is_tcs = EXCLUDED.is_tcs,
                    is_cnss = EXCLUDED.is_cnss,
                    is_cnamgs = EXCLUDED.is_cnamgs,
                    regle_calcul = EXCLUDED.regle_calcul,
                    regle_metier = EXCLUDED.regle_metier,
                    regle_metier_label = EXCLUDED.regle_metier_label,
                    parametres_associes = EXCLUDED.parametres_associes,
                    reference_legale_id = EXCLUDED.reference_legale_id,
                    is_active = EXCLUDED.is_active";
            
            await conn.ExecuteAsync(sql, new {
                req.Code, req.LabelFr, req.Section, 
                Classification = req.Classification ?? req.Section,
                req.CategorieCollege, req.Description, req.BaseCalcul, 
                req.Taux, req.MontantValeur, req.Plafond, req.Seuil,
                req.IsIrpp, req.IsTcs, req.IsCnss, req.IsCnamgs,
                req.RegleCalcul, req.RegleMetier, req.RegleMetierLabel,
                ParametresAssocies = System.Text.Json.JsonSerializer.Serialize(req.ParametresAssocies),
                req.ReferenceLegaleId, req.IsActive
            });
            return Results.Ok(new { req.Code });
        }).WithSummary("Ajouter ou mettre à jour une rubrique de paie");

        // 3. ACTIVER / DÉSACTIVER (PATCH /v1/payroll-dictionary/{code}/status)
        dict.MapPatch("/{code}/status", async (string code, [FromQuery] bool active, NpgsqlDataSource db) => {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync("UPDATE pay.rubrique SET is_active = @active WHERE code = @code", new { code, active });
            return rows > 0 ? Results.NoContent() : Results.NotFound();
        }).WithSummary("Activer ou désactiver systématiquement une rubrique");
    }
}
