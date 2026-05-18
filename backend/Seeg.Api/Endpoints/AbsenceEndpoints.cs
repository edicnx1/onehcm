using System.Security.Claims;
using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Features.Audit;
using Seeg.Api.Services;
using Seeg.Api.Features.Notifications;
using Seeg.Api.Storage;
using Seeg.Api.Infrastructure;

namespace Seeg.Api.Endpoints;

public static class AbsenceEndpoints
{
    private static DateTime ToDateTime(DateOnly d) => d.ToDateTime(TimeOnly.MinValue);
    private static DateOnly ToDateOnly(object? val) => val is DateTime dt ? DateOnly.FromDateTime(dt) : val is DateOnly d ? d : DateOnly.MinValue;

    public static void Map(RouteGroupBuilder v1)
    {
        var abs = v1.MapGroup("/absences")
                    .WithTags("RH | Gestion des Absences")
                    .WithGroupName("core-rh")
                    .RequireAuthorization();

        // --- Helper pour Multipart & JSON ---
        async Task<CreateCommentRequest?> ReadCreateCommentRequestAsync(HttpContext http)
        {
            if (http.Request.HasFormContentType)
            {
                var form = await http.Request.ReadFormAsync();
                return new CreateCommentRequest(Content: form["content"].ToString());
            }
            return await http.Request.ReadFromJsonAsync<CreateCommentRequest>();
        }

        async Task<(string absenceType, DateOnly startDate, DateOnly endDate, string? motif, IFormFile? file)?> ReadCreateLeaveRequestAsync(HttpContext http)
        {
            if (http.Request.HasFormContentType)
            {
                var form = await http.Request.ReadFormAsync();
                var aType = form["absenceType"].ToString();
                var sDate = DateOnly.TryParse(form["startDate"], out var s) ? s : DateOnly.FromDateTime(DateTime.Today);
                var eDate = DateOnly.TryParse(form["endDate"], out var e) ? e : DateOnly.FromDateTime(DateTime.Today);
                var m = form.ContainsKey("motif") ? form["motif"].ToString() : null;
                var f = form.Files.GetFile("file");
                return (aType, sDate, eDate, m, f);
            }
            
            try
            {
                var json = await http.Request.ReadFromJsonAsync<System.Text.Json.JsonElement>();
                var aType = json.GetProperty("absenceType").GetString() ?? "CP";
                var sDateStr = json.GetProperty("startDate").GetString();
                var eDateStr = json.GetProperty("endDate").GetString();
                var sDate = DateOnly.TryParse(sDateStr, out var s) ? s : DateOnly.FromDateTime(DateTime.Today);
                var eDate = DateOnly.TryParse(eDateStr, out var e) ? e : DateOnly.FromDateTime(DateTime.Today);
                var m = json.TryGetProperty("motif", out var mProp) ? mProp.GetString() : null;
                return (aType, sDate, eDate, m, null);
            }
            catch
            {
                return null;
            }
        }

        // Ces routes sont désormais gérées par RhEndpoints ou ne sont plus utilisées.
        // abs.MapGet("/", ...).ExcludeFromDescription();
        // abs.MapPost("/", ...).ExcludeFromDescription();
        // abs.MapDelete("/{id:long}", ...).ExcludeFromDescription();

        // --- RH Validation (Déplacé vers RhEndpoints.cs) ---

        // Keep the old route for compatibility (groupe core-rh pour ne pas polluer le Swagger Paie)
        // Validation déjà présente dans RhEndpoints.cs

        // GET /v1/absences/{id}/pdf
        abs.MapGet("/{id:long}/pdf", async (
            long id,
            [FromServices] NpgsqlDataSource db,
            [FromServices] AePdfService pdfService) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            var row = await conn.QueryFirstOrDefaultAsync(@"
                SELECT a.*, p.family_name, p.first_name, e.matricule,
                       lower(a.period) as start_date, upper(a.period) as end_date
                FROM time_.absence a
                JOIN hr.employee e ON e.id = a.employee_id
                JOIN hr.person p ON p.id = e.id
                WHERE a.id = @id AND a.status = 'Valide'", new { id });

            if (row == null) return Results.NotFound();

            string fullName = $"{row.family_name} {row.first_name}";
            var pdf = await pdfService.GeneratePdfAsync(row, fullName, row.matricule);
            return Results.File(pdf, "application/pdf", $"AE_{row.matricule}_{id}.pdf");
        }).WithTags("Portail Agent | Mes Congés")
          .WithGroupName("employee")
          .WithSummary("Télécharger l'Avis d'Évènement (AE)");

        // --- Employee Self-Service ---
        var me = v1.MapGroup("/me/leaves")
                   .WithTags("Portail Agent | Mes Congés")
                   .WithGroupName("employee")
                   .RequireAuthorization();

        me.MapGet("/", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var empId = http.User.EmployeeId();
            if (empId == 0) return Results.Forbid();

            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, employee_id, absence_type, lower(period) as StartDate, upper(period) as EndDate, 
                       days_count, is_paid, status, motif, motif_rejet, piece_jointe_blob_id,
                       validated_at, validated_by
                FROM time_.absence
                WHERE employee_id = @empId AND status NOT IN ('Annulé', 'Annule')
                ORDER BY lower(period) DESC", new { empId });

            return Results.Ok(rows.Select(r => {
                var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                return new AbsenceDto(
                    Convert.ToInt64(d["id"]),
                    Convert.ToInt64(d["employee_id"]),
                    d["absence_type"].ToString()!,
                    d["startdate"] is DateOnly sd ? sd : DateOnly.FromDateTime(Convert.ToDateTime(d["startdate"])),
                    d["enddate"] is DateOnly ed ? ed : DateOnly.FromDateTime(Convert.ToDateTime(d["enddate"])),
                    Convert.ToDecimal(d["days_count"]),
                    Convert.ToBoolean(d["is_paid"]),
                    d["status"].ToString()!,
                    d.GetValueOrDefault("motif")?.ToString(),
                    d.GetValueOrDefault("motif_rejet")?.ToString(),
                    d.TryGetValue("piece_jointe_blob_id", out var pj) && pj != null ? (Guid?)pj : null,
                    d.GetValueOrDefault("validated_at") as DateTime?,
                    d.GetValueOrDefault("validated_by")?.ToString()
                );
            }));
        }).WithTags("Portail Agent | Mes Congés")
          .WithSummary("Lister mes demandes")
          .WithDescription("Récupère l'historique des demandes d'absences de l'utilisateur connecté.");

        // GET /v1/me/leaves/types
        me.MapGet("/types", () =>
        {
            var types = new[] {
                new { Id = "ABS", Label = "Absence injustifiée" },
                new { Id = "CP", Label = "Congé Payé" },
                new { Id = "EXC", Label = "Exceptionnel (Décès, Mariage)" },
                new { Id = "MAL", Label = "Maladie" },
                new { Id = "MAT", Label = "Maternité" }
            }.OrderBy(t => t.Label);
            return Results.Ok(types);
        }).WithTags("Portail Agent | Mes Congés")
          .WithSummary("Types de congés disponibles")
          .WithDescription("Liste les types de congés que l'employé peut demander.");

        me.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromServices] INotificationService notify,
            [FromServices] MinioStorage minio) =>
        {
            var req = await ReadCreateLeaveRequestAsync(http);
            if (req == null) return Results.BadRequest();

            var (absenceType, startDate, endDate, motif, file) = req.Value;

            var empId = http.User.EmployeeId() ?? 0;
            if (empId == 0) return Results.Forbid();
            var userId = http.User.Sub();

            DateTime start = ToDateTime(startDate);
            DateTime end = ToDateTime(endDate);
            decimal days = (decimal)(endDate.DayNumber - startDate.DayNumber + 1);

            await using var conn = await db.OpenConnectionAsync();
            
            // Validation du type d'absence via liste statique (conforme au référentiel)
            var validLeaveTypes = new[] { "ABS", "CP", "EXC", "MAL", "MAT" };
            if (!validLeaveTypes.Any(t => string.Equals(t, absenceType, StringComparison.OrdinalIgnoreCase)))
                return Results.UnprocessableEntity(new ApiError("invalid_leave_type", 
                    $"Le type de congé '{absenceType}' n'est pas valide. Valeurs autorisées: {string.Join(", ", validLeaveTypes)}"));

            // Case-insensitive dynamic balance check (Accrued - non-rejected absences)
            var balance = await conn.ExecuteScalarAsync<decimal?>(@"
                SELECT (lb.accrued_days - COALESCE((
                    SELECT SUM(days_count) 
                    FROM time_.absence 
                    WHERE employee_id = lb.employee_id 
                      AND absence_type = lb.leave_type 
                      AND status NOT IN ('Rejete', 'Refuse', 'Annule', 'Annulé')
                      AND extract(year from lower(period)) = extract(year from lb.as_of_date)
                ), 0)) as balance_days
                FROM time_.leave_balance lb
                WHERE lb.employee_id = @empId AND UPPER(lb.leave_type) = UPPER(@absenceType) 
                ORDER BY lb.as_of_date DESC LIMIT 1", new { empId, absenceType });
            
            if ((balance ?? 0) < days) 
                return Results.UnprocessableEntity(new ApiError("insufficient_balance", $"Solde insuffisant pour le type {absenceType} ({(balance ?? 0)} jours restants pour {days} demandés)"));

            Guid? pieceJointeId = null;
            string? pieceJointeFilename = null;
            if (file != null && file.Length > 0)
            {
                // Validation type de fichier
                var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
                if (ext != ".pdf" && ext != ".png")
                    return Results.UnprocessableEntity(new ApiError("invalid_file_type", "Seuls les fichiers PDF et PNG sont acceptés."));

                pieceJointeId = Guid.NewGuid();
                pieceJointeFilename = file.FileName;
                var bucket = minio.Bucket;
                var key = $"absences/{empId}/{pieceJointeId:N}_{pieceJointeFilename}";
                using var stream = file.OpenReadStream();
                await minio.PutAsync(bucket, key, stream, file.ContentType);
            }

            var id = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO time_.absence (employee_id, absence_type, period, days_count, is_paid, motif, piece_jointe_blob_id, piece_jointe_filename, status)
                VALUES (@empId, @absenceType, daterange(@start::date, @end::date, '[]'), @days, true, @motif, @pieceJointeId, @pieceJointeFilename, 'Nouvelle')
                RETURNING id",
                new { empId, absenceType, Start = start, End = end, days, motif, pieceJointeId, pieceJointeFilename });

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "CREATE",
                EntityName = "Absence",
                EntityId = id.ToString(),
                NewValues = $"Demande de congé {id} ({absenceType}) soumise par l'employé {empId}"
            });

            return Results.Created($"/v1/me/leaves/{id}", new { id, days });
        }).WithTags("Portail Agent | Mes Congés")
          .DisableAntiforgery()
          .WithSummary("Demander un congé")
          .WithDescription("Soumet une nouvelle demande de congé avec possibilité de joindre un justificatif. Vérifie automatiquement le solde disponible. Supporte JSON et Multipart.")
          .Accepts<CreateLeaveFormRequest>("application/json", "multipart/form-data");

        // PUT /v1/me/leaves/{id}/cancel
        me.MapPut("/{id:long}/cancel", async (
            HttpContext http,
            long id,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit) =>
        {
            var empId = http.User.EmployeeId() ?? 0;
            if (empId == 0) return Results.Forbid();

            await using var conn = await db.OpenConnectionAsync();
            var status = await conn.QueryFirstOrDefaultAsync<string>(
                "SELECT status FROM time_.absence WHERE id = @id AND employee_id = @empId",
                new { id, empId });

            if (status == null) return Results.NotFound(new ApiError("not_found", "Demande de congé introuvable."));

            // On ne peut annuler que si la demande n'a pas encore été validée ou refusée
            if (status != "En attente" && status != "Nouvelle")
            {
                return Results.UnprocessableEntity(new ApiError("invalid_status", 
                    $"Impossible d'annuler une demande avec le statut '{status}'. L'annulation n'est possible que pour les demandes en attente."));
            }

            await conn.ExecuteAsync(
                "UPDATE time_.absence SET status = 'Annulé' WHERE id = @id",
                new { id });

            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub(),
                Action = "CANCEL",
                EntityName = "Absence",
                EntityId = id.ToString(),
                NewValues = System.Text.Json.JsonSerializer.Serialize(new { Message = $"Demande {id} annulée par l'employé." })
            });

            return Results.NoContent();
        }).WithTags("Portail Agent | Mes Congés")
          .WithSummary("Annuler une demande de congé")
          .WithDescription("Permet à l'employé d'annuler sa propre demande de congé, à condition qu'elle soit encore en attente.");

        me.MapPost("/{id:long}/comments", async (
            HttpContext http,
            long id,
            [FromServices] NpgsqlDataSource db) =>
        {
            var req = await ReadCreateCommentRequestAsync(http);
            if (req == null) return Results.BadRequest();
            var empId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(@"
                INSERT INTO time_.time_comment (parent_type, parent_id, author_id, content)
                VALUES ('ABSENCE', @id, @empId, @Content)", new { id, empId, req.Content });

            return Results.Ok(new { message = "Commentaire ajouté." });
        }).WithTags("Portail Agent | Mes Congés")
          .WithSummary("Ajouter un commentaire à la discussion congé")
          .Accepts<CreateCommentRequest>("application/json", "multipart/form-data");

        // --- Leave Balances ---
        var bal = v1.MapGroup("/employees/{empId:long}/leave-balances")
                   .WithTags("Portail Agent | Mes Congés")
                   .WithGroupName("employee")
                   .RequireAuthorization();

        bal.MapGet("/", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db, long empId) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, employee_id, leave_type, accrued_days, used_days, balance_days, as_of_date
                FROM time_.leave_balance
                WHERE employee_id = @empId
                ORDER BY as_of_date DESC, leave_type",
                new { empId });

            return Results.Ok(rows.Select(r => {
                var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                return new LeaveBalanceDto(
                    Convert.ToInt64(d["id"]),
                    Convert.ToInt64(d["employee_id"]),
                    ToDateTimeRobust(d.GetValueOrDefault("as_of_date")).Year,
                    d["leave_type"]?.ToString() ?? "",
                    Convert.ToDecimal(d["accrued_days"]),
                    Convert.ToDecimal(d["used_days"]),
                    Convert.ToDecimal(d["balance_days"])
                );
            }));
        }).WithTags("Portail Agent | Mes Congés")
          .WithSummary("Consulter les soldes")
          .WithDescription("Affiche les soldes de congés de l'agent connecté.");
    }

    private static async Task<IResult> ValidateAbsenceInternal(HttpContext http, NpgsqlDataSource db, IAuditService audit, INotificationService notify, long id, ValidateLeaveRequest req)
    {
        var userId = http.User.Sub();
        await using var conn = await db.OpenConnectionAsync();
        
        string decision = req.Decision?.ToUpper() ?? "";
        string status = decision switch {
            _ when decision.Contains("APPRO") || decision.Contains("VALID") => "Valide",
            _ when decision.Contains("REJET") || decision.Contains("REJECT") => "Rejete",
            _ => decision
        };

        var empId = await conn.ExecuteScalarAsync<long?>("SELECT employee_id FROM time_.absence WHERE id = @id", new { id });
        if (empId == null) return Results.NotFound();

        await conn.ExecuteAsync(@"
            UPDATE time_.absence SET status = @status, validated_at = now(), validated_by = @userId, motif_rejet = @MotifRejet
            WHERE id = @id", new { id, status, userId, req.MotifRejet });

        await audit.LogAsync(new AuditLog { UserId = userId, Action = "VALIDATE", EntityName = "Absence", EntityId = id.ToString(), NewValues = status });
        
        await notify.CreateSystemNotificationAsync(empId.Value.ToString(), "Décision de Congé", $"Votre demande de congé #{id} a été {status.ToLower()}.", status == "Valide" ? NotificationType.Success : NotificationType.Warning);

        return Results.NoContent();
    }

    private static DateTime ToDateTimeRobust(object? val) => val switch {
        DateTime dt => dt,
        DateOnly d => d.ToDateTime(TimeOnly.MinValue),
        _ => DateTime.MinValue
    };
}
