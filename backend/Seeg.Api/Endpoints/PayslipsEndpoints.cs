using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Storage;
using Seeg.Api.Services;

namespace Seeg.Api.Endpoints;

public static class PayslipsEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        // GET /v1/employees/{id}/payslips
        g.MapGet("/employees/{id:long}/payslips", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            long id,
            [FromQuery] DateOnly? from, [FromQuery] DateOnly? to,
            [FromQuery] int page = 1, [FromQuery] int page_size = 50) =>
        {
            var u = http.User;
            if (!u.HasAny("admin", "hr", "paie", "GESTIONNAIRE_PAIE") && u.EmployeeId() != id)
                return Results.Forbid();

            page = Math.Max(1, page);
            page_size = Math.Clamp(page_size, 1, 200);

            const string sql = @"
                WITH base AS (
                    SELECT * FROM legacy_compat.v_payslip_summary
                     WHERE employee_id=@id
                       AND (@from::date IS NULL OR period_start >= @from::date)
                       AND (@to::date IS NULL OR period_end <= @to::date)
                )
                SELECT (SELECT count(*) FROM base) AS total, b.*
                  FROM base b
                 ORDER BY period_id DESC
                 LIMIT @lim OFFSET @off";

            await using var conn = await db.OpenConnectionAsync();
            var rows = (await conn.QueryAsync(sql, new {
                id, 
                from = from?.ToDateTime(TimeOnly.MinValue), 
                to = to?.ToDateTime(TimeOnly.MinValue), 
                lim = page_size, 
                off = (page - 1) * page_size
            })).ToList();
            long total = rows.Count == 0 ? 0L : Convert.ToInt64(rows[0].total);
            var items = rows.Select(MapSummary).ToList();
            return Results.Ok(new Page<PayslipSummary>(page, page_size, total, items));
        }).RequireAuthorization()
          .WithTags("Portail Agent | Mes Bulletins")
          .WithGroupName("employee")
          .WithSummary("Lister mes bulletins")
          .WithDescription("Récupère l'historique des bulletins de paie d'un employé spécifique.");

        // GET /v1/periods/{id}/payslips
        g.MapGet("/periods/{id:long}/payslips", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            long id, [FromQuery] string? q, [FromQuery] string? direction,
            [FromQuery] int page = 1, [FromQuery] int page_size = 100) =>
        {
            page = Math.Max(1, page);
            page_size = Math.Clamp(page_size, 1, 500);
            const string sql = @"
                WITH base AS (
                    SELECT * FROM legacy_compat.v_payslip_summary
                     WHERE period_id=@id
                       AND (@q IS NULL OR full_name ILIKE '%'||@q||'%' OR matricule ILIKE '%'||@q||'%')
                       AND (@direction IS NULL OR direction_code=@direction)
                )
                SELECT (SELECT count(*) FROM base) AS total, b.*
                  FROM base b
                 ORDER BY full_name
                 LIMIT @lim OFFSET @off";
            await using var conn = await db.OpenConnectionAsync();
            var rows = (await conn.QueryAsync(sql, new {
                id, q, direction, lim = page_size, off = (page - 1) * page_size
            })).ToList();
            long total = rows.Count == 0 ? 0L : Convert.ToInt64(rows[0].total);
            var items = rows.Select(MapSummary).ToList();
            return Results.Ok(new Page<PayslipSummary>(page, page_size, total, items));
        }).RequireAuthorization(RbacPolicies.CanReadAllPayslips)
          .WithTags("Gestionnaire Paie | Editions & Etats")
          .WithGroupName("paie")
          .WithSummary("Lister les bulletins d'une période")
          .WithDescription("Récupère tous les bulletins de paie générés pour une période donnée. Réservé aux gestionnaires RH et Paie.");

        // GET /v1/payslips/{id}
        g.MapGet("/payslips/{id:long}", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var head = await conn.QueryFirstOrDefaultAsync(@"
                SELECT * FROM legacy_compat.v_payslip_summary WHERE payslip_id=@id", new { id });
            if (head is null) return Results.NotFound(new ApiError("not_found", "payslip"));

            var u = http.User;
            if (!u.HasAny("admin", "hr", "paie", "GESTIONNAIRE_PAIE") && u.EmployeeId() != Convert.ToInt64(head.employee_id))
                return Results.Forbid();

            var lines = (await conn.QueryAsync(@"
                SELECT section, rubrique_code, rubrique_label, base, rate, quantity, amount, sign, display_order, slice_kind
                  FROM legacy_compat.v_payslip_pdf
                 WHERE payslip_id=@id
                 ORDER BY display_order, rubrique_code", new { id })).ToList();

            var sections = lines.GroupBy(l => (string)l.section)
                .Select(g => new PayslipSection(
                    g.Key, 
                    g.Sum(l => {
                        var d = new Dictionary<string, object>((IDictionary<string, object>)l, StringComparer.OrdinalIgnoreCase);
                        return Convert.ToDecimal(d.GetValueOrDefault("amount") ?? 0m) * Convert.ToInt32(d.GetValueOrDefault("sign") ?? 1);
                    }),
                    g.Select(l => {
                        var d = new Dictionary<string, object>((IDictionary<string, object>)l, StringComparer.OrdinalIgnoreCase);
                        return new PayslipLine(
                            d.GetValueOrDefault("rubrique_code")?.ToString() ?? "",
                            d.GetValueOrDefault("rubrique_label")?.ToString() ?? "",
                            d.TryGetValue("base", out var b) && b != null && b != DBNull.Value ? (decimal?)Convert.ToDecimal(b) : null,
                            d.TryGetValue("rate", out var r) && r != null && r != DBNull.Value ? (decimal?)Convert.ToDecimal(r) : null,
                            d.TryGetValue("quantity", out var q) && q != null && q != DBNull.Value ? (decimal?)Convert.ToDecimal(q) : null,
                            Convert.ToDecimal(d.GetValueOrDefault("amount") ?? 0m),
                            Convert.ToInt32(d.GetValueOrDefault("sign") ?? 1),
                            d.TryGetValue("slice_kind", out var sk) ? sk?.ToString() ?? "N" : "N",
                            Convert.ToInt32(d.GetValueOrDefault("display_order") ?? 0)
                        );
                    }).ToList()
                ))
                .OrderBy(s => SectionOrder(s.Section))
                .ToList();

            return Results.Ok(new PayslipDetail(MapSummary(head), sections));
        }).RequireAuthorization()
          .WithTags("Portail Agent | Mes Bulletins")
          .WithGroupName("employee")
          .WithSummary("Détail d'un bulletin")
          .WithDescription("Récupère le détail complet d'un bulletin (en-tête et lignes de rubriques groupées par section).");
        // GET /v1/payslips/{id}/pdf
        g.MapGet("/payslips/{id:long}/pdf", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            MinioStorage minio,
            PayslipPdfService pdfService,
            long id) =>
        {
            try
            {
                await using var conn = await db.OpenConnectionAsync();
                
                // 1. Try to get existing document
                var doc = await conn.QueryFirstOrDefaultAsync(@"
                    SELECT d.employee_id, d.bucket, d.object_key, d.content_type
                      FROM pay.payslip_document d
                     WHERE d.payslip_id=@id AND d.superseded_at IS NULL
                     ORDER BY d.generated_at DESC LIMIT 1", new { id });

                if (doc != null)
                {
                    var u2 = http.User;
                    if (!u2.HasAny("admin", "hr", "paie", "GESTIONNAIRE_PAIE") && u2.EmployeeId() != Convert.ToInt64(doc.employee_id))
                        return Results.Forbid();

                    // Utilisation de GetStreamAsync qui gère mieux les fichiers absents (retourne null au lieu de throw)
                    using var ms2 = await minio.GetStreamAsync((string)doc.bucket, (string)doc.object_key);
                    if (ms2 != null)
                    {
                        return Results.File(ms2.ToArray(), (string)doc.content_type, $"Bulletin_{id}.pdf");
                    }
                    
                    // Si le document est référencé en base mais absent de MinIO, on tombe dans le fallback (génération à la volée)
                }

                // 2. Fallback: Generate PDF on the fly
                var head = await conn.QueryFirstOrDefaultAsync(@"
                    SELECT * FROM legacy_compat.v_payslip_summary WHERE payslip_id=@id", new { id });
                if (head is null) return Results.NotFound(new ApiError("not_found", "payslip"));

                var u = http.User;
                if (!u.HasAny("admin", "hr", "paie", "GESTIONNAIRE_PAIE") && u.EmployeeId() != Convert.ToInt64(head.employee_id))
                    return Results.Forbid();

                var lineRows = (await conn.QueryAsync(@"
                    SELECT section, display_order, rubrique_code, rubrique_label,
                           base, rate, quantity, amount, sign, slice_kind
                      FROM legacy_compat.v_payslip_pdf
                     WHERE payslip_id=@id
                     ORDER BY display_order, rubrique_code", new { id })).ToList();

                var sections = lineRows
                    .GroupBy(r => r.section?.ToString() ?? "OTHER")
                    .Select(grp => new PayslipSection(
                        Section: grp.Key,
                        Subtotal: grp.Sum(r => {
                            var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                            return Convert.ToDecimal(d.GetValueOrDefault("amount") ?? 0m) * Convert.ToInt32(d.GetValueOrDefault("sign") ?? 1);
                        }),
                        Lines: grp.Select(r => {
                            var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                            return new PayslipLine(
                                d.GetValueOrDefault("rubrique_code")?.ToString() ?? "",
                                d.GetValueOrDefault("rubrique_label")?.ToString() ?? "",
                                d.TryGetValue("base", out var b) && b != null && b != DBNull.Value ? (decimal?)Convert.ToDecimal(b) : null,
                                d.TryGetValue("rate", out var ra) && ra != null && ra != DBNull.Value ? (decimal?)Convert.ToDecimal(ra) : null,
                                d.TryGetValue("quantity", out var q) && q != null && q != DBNull.Value ? (decimal?)Convert.ToDecimal(q) : null,
                                Convert.ToDecimal(d.GetValueOrDefault("amount") ?? 0m),
                                Convert.ToInt32(d.GetValueOrDefault("sign") ?? 1),
                                d.TryGetValue("slice_kind", out var sk) ? sk?.ToString() ?? "N" : "N",
                                Convert.ToInt32(d.GetValueOrDefault("display_order") ?? 0)
                            );
                        }).ToList()))
                    .OrderBy(s => SectionOrder(s.Section))
                    .ToList();

                var detail = new PayslipDetail(MapSummary(head), sections);
                var pdfBytes = await pdfService.GenerateAsync(detail);
                
                return Results.File(pdfBytes, "application/pdf", $"Bulletin_{id}.pdf");
            }
            catch (Exception ex)
            {
                return Results.Problem(detail: ex.ToString(), title: "Unhandled Exception in PDF endpoint");
            }
        }).RequireAuthorization()
          .WithTags("Portail Agent | Mes Bulletins")
          .WithGroupName("employee")
          .WithSummary("Télécharger mon bulletin (PDF)")
          .WithDescription("Télécharge le bulletin de paie au format PDF conforme au standard SEEG. Le fichier est généré à la volée s'il n'est pas déjà archivé.");
    }

    private static int SectionOrder(string s) => s switch
    {
        "GAIN_IMP"  => 1, "GAIN_NIMP" => 2, "RET" => 3,
        "COT_SAL"   => 4, "IRPP"      => 5,
        "COT_PATR"  => 6, "RECAP"     => 7,
        "INFO"      => 8, _ => 99
    };

    private static PayslipSummary MapSummary(dynamic r) 
    {
        var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
        return new PayslipSummary(
            Convert.ToInt64(d.GetValueOrDefault("payslip_id") ?? 0),
            Convert.ToInt64(d.GetValueOrDefault("employee_id") ?? 0),
            d.GetValueOrDefault("matricule")?.ToString() ?? "",
            d.GetValueOrDefault("full_name")?.ToString() ?? "",
            Convert.ToInt64(d.GetValueOrDefault("period_id") ?? 0),
            d.GetValueOrDefault("period_label")?.ToString() ?? "",
            ToDateOnly(d.TryGetValue("pay_date", out var pd) && pd != null ? pd : d.TryGetValue("period_end", out var pe) ? pe : null),
            Convert.ToDecimal(d.GetValueOrDefault("total_brut") ?? 0m),
            Convert.ToDecimal(d.GetValueOrDefault("net_imposable") ?? 0m),
            Convert.ToDecimal(d.GetValueOrDefault("net_a_payer") ?? 0m),
            d.GetValueOrDefault("status")?.ToString() ?? "DRAFT",
            d.TryGetValue("has_document", out var hd) && hd != null && Convert.ToBoolean(hd)
        );
    }

    private static DateOnly ToDateOnly(object? val) => 
        val is DateTime dt ? DateOnly.FromDateTime(dt) : 
        val is DateTimeOffset dto ? DateOnly.FromDateTime(dto.DateTime) :
        DateOnly.MinValue;
}
