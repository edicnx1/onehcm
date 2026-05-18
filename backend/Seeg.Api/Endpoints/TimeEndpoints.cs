using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Features.Audit;
using Seeg.Api.Services;
using Seeg.Api.Features.Notifications;

namespace Seeg.Api.Endpoints;

public static class TimeEndpoints
{
    private static DateTime ToDateTime(DateOnly d) => d.ToDateTime(TimeOnly.MinValue);
    private static DateOnly ToDateOnly(DateTime dt) => DateOnly.FromDateTime(dt);

    public static void Map(RouteGroupBuilder v1)
    {
        // --- Helper pour Multipart & JSON ---
        async Task<CommentOvertimeRequest?> ReadCommentOvertimeRequestAsync(HttpContext http)
        {
            if (http.Request.HasFormContentType)
            {
                var form = await http.Request.ReadFormAsync();
                return new CommentOvertimeRequest(Commentaire: form["commentaire"].ToString());
            }
            return await http.Request.ReadFromJsonAsync<CommentOvertimeRequest>();
        }

        var ot = v1.MapGroup("/time")
                   .WithTags("Correspondant RH | Gestion des Heures Supp.")
                   .WithGroupName("core-rh")
                   .RequireAuthorization();

        // Ces routes sont désormais gérées par RhEndpoints ou ne sont plus utilisées.
        // ot.MapGet("/overtime", ...).ExcludeFromDescription();
        // ot.MapPost("/overtime", ...).ExcludeFromDescription();
        // ot.MapDelete("/overtime/{id:long}", ...).ExcludeFromDescription();

        // --- Personal Overtime Workflow ---
        var me = v1.MapGroup("/me/overtime")
                   .WithTags("Portail Agent | Mes Heures Supp")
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
                SELECT o.id, o.employee_id AS EmployeeId, o.work_date as WorkDate, o.rate_code as RateCode, 
                       o.hours, o.status, o.motif, o.commentaire_chef as CommentaireChef,
                       o.commentaire_employe as CommentaireEmploye, o.cas_confirmation as CasConfirmation,
                       o.heures_confirmees as HeuresConfirmees,
                       p_chef.family_name || ' ' || p_chef.first_name as DeclaredBy,
                       o.created_at as CreatedAt, o.updated_at as UpdatedAt,
                       (SELECT string_agg(c.content, ' | ') FROM time_.time_comment c WHERE c.parent_type='OVERTIME' AND c.parent_id = o.id) as AllComments
                FROM time_.overtime o
                LEFT JOIN hr.person p_chef ON p_chef.id = o.chef_secteur_id
                WHERE o.employee_id = @empId
                ORDER BY o.work_date DESC", new { empId });
            
            return Results.Ok(rows.Select(r => {
                var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                DateTime sw = d.GetValueOrDefault("WorkDate") is DateTime dt ? dt : ((DateOnly)d.GetValueOrDefault("WorkDate", DateOnly.MinValue)).ToDateTime(TimeOnly.MinValue);

                string comments = d.GetValueOrDefault("AllComments")?.ToString() ?? "";
                if (string.IsNullOrEmpty(comments)) comments = d.GetValueOrDefault("CommentaireEmploye")?.ToString() ?? "";

                return new OvertimeDto(
                    Convert.ToInt64(d["id"]),
                    Convert.ToInt64(d["EmployeeId"]),
                    DateOnly.FromDateTime(sw),
                    d["RateCode"]?.ToString() ?? "",
                    Convert.ToDecimal(d["hours"]),
                    d["status"]?.ToString() ?? "",
                    d.GetValueOrDefault("motif")?.ToString(),
                    d.GetValueOrDefault("CommentaireChef")?.ToString(),
                    comments,
                    d.TryGetValue("CasConfirmation", out var cas) && cas != null ? (int?)Convert.ToInt32(cas) : null,
                    d.TryGetValue("HeuresConfirmees", out var hc) && hc != null ? (decimal?)Convert.ToDecimal(hc) : null,
                    d.GetValueOrDefault("DeclaredBy")?.ToString(),
                    d.GetValueOrDefault("CreatedAt") as DateTime?,
                    d.GetValueOrDefault("UpdatedAt") as DateTime?
                );
            }));
        }).WithTags("Portail Agent | Mes Heures Supp")
          .WithSummary("Lister mes heures supplémentaires");

        // GET /v1/me/overtime/types
        me.MapGet("/types", async ([FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var types = await conn.QueryAsync<OvertimeTypeDto>(
                "SELECT code, label, rate_percent as RatePercent FROM time_.overtime_types ORDER BY label");
            return Results.Ok(types);
        }).WithTags("Portail Agent | Mes Heures Supp")
          .WithSummary("Lister les types d'HS")
          .WithDescription("Récupère le référentiel des codes de majoration.");


        // L'employé ne confirme plus, il laisse un commentaire avant la validation RH.
        me.MapPatch("/{id:long}/comment", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromServices] INotificationService notify,
            long id) =>
        {
            var req = await ReadCommentOvertimeRequestAsync(http);
            if (req == null) return Results.BadRequest();

            var empId = http.User.EmployeeId();
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            
            var otRecord = await conn.QueryFirstOrDefaultAsync("SELECT status FROM time_.overtime WHERE id = @id AND employee_id = @empId", new { id, empId });
            if (otRecord == null) return Results.NotFound();

            var d = new Dictionary<string, object>((IDictionary<string, object>)otRecord, StringComparer.OrdinalIgnoreCase);
            string currentStatus = d["status"]?.ToString() ?? "";
            if (currentStatus == "Valide" || currentStatus == "Refuse") 
                return Results.Conflict(new ApiError("invalid_state", "Impossible de commenter une demande déjà traitée par les RH."));

            await conn.ExecuteAsync(@"
                UPDATE time_.overtime SET status = 'En attente' WHERE id = @id;
                INSERT INTO time_.time_comment (parent_type, parent_id, author_id, content)
                VALUES ('OVERTIME', @id, @empId, @Commentaire)", 
                new { id, empId, req.Commentaire });

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "COMMENT_OT",
                EntityName = "Overtime",
                EntityId = id.ToString(),
                NewValues = req.Commentaire
            });

            return Results.Ok(new { status = "En attente" });
        }).WithTags("Portail Agent | Mes Heures Supp")
          .WithSummary("Commenter ses heures (Employé)")
          .WithDescription("Permet à l'employé de laisser un avis ou contester les heures déclarées par son chef. Supporte JSON et Multipart.")
          .Accepts<CommentOvertimeRequest>("application/json", "multipart/form-data");

        // --- Routes RH (validate, RIA) déplacées dans RhEndpoints.cs ---


        // --- GP Dashboard ---
        var wh = v1.MapGroup("/work-hours")
                   .WithTags("Correspondant RH | Temps de Travail")
                   .WithGroupName("core-rh")
                   .RequireAuthorization();

        wh.MapGet("/", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long? employeeId,
            [FromQuery] DateOnly? from,
            [FromQuery] DateOnly? to) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT id, employee_id, work_date, hours_planned, hours_worked
                  FROM time_.work_hours
                 WHERE (@employeeId::bigint IS NULL OR employee_id = @employeeId)
                   AND (@from::date IS NULL OR work_date >= @from::date)
                   AND (@to::date IS NULL OR work_date <= @to::date)
                 ORDER BY work_date DESC",
                new { employeeId, from = from.HasValue ? ToDateTime(from.Value) : (DateTime?)null, to = to.HasValue ? ToDateTime(to.Value) : (DateTime?)null });

            return Results.Ok(rows.Select(r => {
                var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                DateTime wd = d["work_date"] is DateTime dt ? dt : ((DateOnly)d["work_date"]).ToDateTime(TimeOnly.MinValue);
                
                return new WorkHoursDto(
                    Convert.ToInt64(d["id"]),
                    Convert.ToInt64(d["employee_id"]),
                    DateOnly.FromDateTime(wd),
                    Convert.ToDecimal(d["hours_planned"]),
                    Convert.ToDecimal(d["hours_worked"])
                );
            }));
        }).WithTags("Correspondant RH | Temps de Travail")
          .WithSummary("Consulter le temps de travail")
          .WithDescription("Récupère le détail des heures planifiées vs travaillées pour un employé.");

        wh.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromBody] CreateWorkHoursRequest req) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            
            var id = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO time_.work_hours (employee_id, work_date, hours_planned, hours_worked)
                VALUES (@EmployeeId, @WorkDate, @HoursPlanned, @HoursWorked)
                ON CONFLICT (employee_id, work_date) 
                DO UPDATE SET hours_planned = EXCLUDED.hours_planned, hours_worked = EXCLUDED.hours_worked
                RETURNING id",
                new { req.EmployeeId, WorkDate = ToDateTime(req.WorkDate), req.HoursPlanned, req.HoursWorked });

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "UPSERT_WORK",
                EntityName = "WorkHours",
                EntityId = id.ToString()
            });

            return Results.Ok(new { id });
        }).WithTags("Correspondant RH | Temps de Travail")
          .WithSummary("Mettre à jour le temps de travail")
          .WithDescription("Enregistre ou met à jour les heures travaillées pour un employé à une date donnée.");
    }

    private static async Task<IResult> ValidateOvertimeInternal(HttpContext http, NpgsqlDataSource db, IAuditService audit, INotificationService notify, long id, ValidateOvertimeRequest req)
    {
        var userId = http.User.Sub();
        await using var conn = await db.OpenConnectionAsync();
        
        string decision = req.Decision?.ToUpper() ?? "";
        string status = decision switch {
            _ when decision.Contains("APPRO") || decision.Contains("VALID") => "Valide",
            _ when decision.Contains("REJET") || decision.Contains("REJECT") => "Refuse",
            _ => decision
        };

        var empId = await conn.ExecuteScalarAsync<long?>("SELECT employee_id FROM time_.overtime WHERE id = @id", new { id });
        if (empId == null) return Results.NotFound();

        await conn.ExecuteAsync(@"
            UPDATE time_.overtime SET status = @status, commentaire_chef = @Commentaire, heures_confirmees = hours
            WHERE id = @id", new { id, status, req.Commentaire });

        await audit.LogAsync(new AuditLog { UserId = userId, Action = "VALIDATE_OT", EntityName = "Overtime", EntityId = id.ToString(), NewValues = status });
        await notify.CreateSystemNotificationAsync(empId.Value.ToString(), "Décision Heures Supplémentaires", $"Vos heures supplémentaires ont été {status.ToLower()}.", status == "Valide" ? NotificationType.Success : NotificationType.Warning);

        return Results.NoContent();
    }
}
