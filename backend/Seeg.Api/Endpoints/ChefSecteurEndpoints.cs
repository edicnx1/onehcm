using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Features.Audit;
using Seeg.Api.Services;
using Seeg.Api.Features.Notifications;

namespace Seeg.Api.Endpoints;

public static class ChefSecteurEndpoints
{
    public static void Map(RouteGroupBuilder v1)
    {
        // Groupe principal pour le Chef de Secteur
        var cs = v1.MapGroup("/chef-secteur")
                   .WithTags("Chef de Secteur | Espace Manager")
                   .WithGroupName("chef-secteur")
                   .RequireAuthorization(RbacPolicies.CanValidateOvertime);

        // --- 1. Dashboard & Équipe ---
        cs.MapGet("/dashboard/kpi", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var chefId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            
            try 
            {
                var raw = await conn.QueryFirstOrDefaultAsync<DashboardKpiRawDto>(@"
                    WITH team AS (
                        SELECT employee_id FROM hr.assignment 
                        WHERE manager_id = @chefId AND effective_period @> CURRENT_DATE
                    )
                    SELECT 
                        (SELECT count(*) FROM team) as TeamSize,
                        (SELECT count(*) FROM time_.absence a JOIN team t ON t.employee_id = a.employee_id 
                         WHERE a.period @> CURRENT_DATE AND a.status = 'Valide') as AbsencesToday,
                        (SELECT COALESCE(sum(hours), 0) FROM time_.overtime o JOIN team t ON t.employee_id = o.employee_id 
                         WHERE date_trunc('month', o.work_date) = date_trunc('month', CURRENT_DATE) 
                         AND o.status = 'Valide') as OvertimeMonthHours,
                        (SELECT COALESCE(sum(hours), 0) FROM time_.overtime o JOIN team t ON t.employee_id = o.employee_id 
                         WHERE date_trunc('month', o.work_date) = date_trunc('month', CURRENT_DATE - interval '1 month') 
                         AND o.status = 'Valide') as OvertimePrevMonthHours,
                        (SELECT 
                            (SELECT count(*) FROM time_.overtime o JOIN team t ON t.employee_id = o.employee_id WHERE o.status IN ('Nouvelle', 'En attente')) +
                            (SELECT count(*) FROM time_.absence a JOIN team t ON t.employee_id = a.employee_id WHERE a.status IN ('Nouvelle', 'En attente'))
                        ) as TotalRequestsCount
                ", new { chefId });

                DashboardKpiDto? kpi = null;
                if (raw != null)
                {
                    var activities = await conn.QueryAsync<RecentActivityDto>(@"
                        (SELECT 'HS' as Type, 'Nouvelle déclaration de ' || p.family_name as Description, o.work_date::timestamp as Date, o.status as Status
                         FROM time_.overtime o JOIN hr.person p ON p.id = o.employee_id
                         JOIN hr.assignment a ON a.employee_id = o.employee_id
                         WHERE a.manager_id = @chefId AND a.effective_period @> CURRENT_DATE
                         ORDER BY o.id DESC LIMIT 3)
                        UNION ALL
                        (SELECT 'COMMENT' as Type, 'Nouveau message de ' || p.family_name as Description, c.created_at::timestamp as Date, 'N/A' as Status
                         FROM time_.time_comment c JOIN hr.person p ON p.id = c.author_id
                         JOIN time_.overtime o ON c.parent_id = o.id AND c.parent_type = 'OVERTIME'
                         JOIN hr.assignment a ON a.employee_id = o.employee_id
                         WHERE a.manager_id = @chefId AND a.effective_period @> CURRENT_DATE
                         ORDER BY c.id DESC LIMIT 3)
                        ORDER BY Date DESC LIMIT 5", new { chefId });
                    
                    kpi = new DashboardKpiDto(
                        raw.TeamSize,
                        raw.AbsencesToday,
                        raw.OvertimeMonthHours,
                        raw.OvertimePrevMonthHours,
                        raw.TotalRequestsCount,
                        activities.ToList()
                    );
                }
                else
                {
                    kpi = new DashboardKpiDto(0, 0, 0, 0, 0, new List<RecentActivityDto>());
                }

                return Results.Ok(kpi);
            }
            catch (Exception ex)
            {
                return Results.Problem(ex.Message);
            }
        })
        .WithSummary("Consulter les KPIs")
        .WithDescription("Affiche les KPIs réels de l'équipe (effectif, absences, HS comparatives, activités récentes).");

        cs.MapGet("/employees", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var chefId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            var employees = await conn.QueryAsync(@"
                SELECT e.id, p.family_name as FamilyName, p.first_name as FirstName, e.matricule, a.work_unit_id as WorkUnitId
                FROM hr.employee e
                JOIN hr.person p ON p.id = e.id
                JOIN hr.assignment a ON a.employee_id = e.id
                WHERE a.manager_id = @chefId AND a.effective_period @> CURRENT_DATE
                ORDER BY p.family_name, p.first_name", new { chefId });
            
            return Results.Ok(employees);
        })
        .WithSummary("Lister les agents du secteur")
        .WithDescription("Retourne la liste réelle des agents rattachés au manager connecté.");

        // --- 2. Heures Supplémentaires ---
        cs.MapGet("/overtime/types", async ([FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var types = await conn.QueryAsync<OvertimeTypeDto>(
                "SELECT code, label, rate_percent as RatePercent FROM time_.overtime_types ORDER BY label");
            return Results.Ok(types);
        })
        .WithSummary("Lister les types d'HS (Rate Codes)")
        .WithDescription("Récupère le référentiel des codes de majoration depuis la base de données.");

        cs.MapPost("/overtime", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromServices] INotificationService notify,
            [FromBody] CreateOvertimeRequest req) =>
        {
            var userId = http.User.Sub();
            var chefId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            
            // 1. Validation du RateCode
            var exists = await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM time_.overtime_types WHERE code = @RateCode)", new { req.RateCode });
            if (!exists) return Results.UnprocessableEntity(new ApiError("invalid_rate_code", "Le code de majoration spécifié est invalide."));

            // 2. Calcul des heures depuis StartTime/EndTime
            decimal hours = 0;
            if (TimeSpan.TryParse(req.StartTime, out var start) && TimeSpan.TryParse(req.EndTime, out var end))
            {
                var duration = end - start;
                if (duration.TotalHours > 0)
                    hours = (decimal)Math.Round(duration.TotalHours, 2);
            }
            if (hours <= 0)
                return Results.UnprocessableEntity(new ApiError("invalid_time_range", "Les heures de début et de fin sont invalides ou égales."));

            // 3. Insertion HS
            var id = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO time_.overtime (employee_id, work_date, rate_code, hours, status, motif, chef_secteur_id, start_time, end_time)
                VALUES (@EmployeeId, @WorkDate, @RateCode, @hours, 'Nouvelle', @Motif, @chefId, @StartTime::time, @EndTime::time)
                RETURNING id",
                new { 
                    req.EmployeeId, 
                    WorkDate = req.WorkDate.ToDateTime(TimeOnly.MinValue), 
                    req.RateCode, 
                    hours, 
                    req.Motif,
                    chefId,
                    StartTime = req.StartTime,
                    EndTime = req.EndTime
                });

            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "CREATE",
                EntityName = "Overtime",
                EntityId = id.ToString(),
                NewValues = System.Text.Json.JsonSerializer.Serialize(req)
            });

            await notify.CreateSystemNotificationAsync(
                req.EmployeeId.ToString(), 
                "Nouvelle Déclaration HS", 
                $"Une déclaration de {hours}h le {req.WorkDate:dd/MM/yyyy} a été créée par votre chef.",
                NotificationType.Info);

            return Results.Created($"/v1/chef-secteur/overtime/{id}", new { id });
        })
        .WithSummary("Déclarer des HS")
        .WithDescription("La durée est calculée automatiquement depuis 'StartTime' et 'EndTime' (format **HH:mm**, ex: \"08:00\" et \"10:30\" → 2.5h enregistrées). Fournir des heures cohérentes est obligatoire.");

        cs.MapPut("/overtime/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromServices] INotificationService notify,
            long id,
            [FromBody] CreateOvertimeRequest req) =>
        {
            var userId = http.User.Sub();
            var chefId = http.User.EmployeeId();
            if (chefId is null) return Results.Forbid();

            await using var conn = await db.OpenConnectionAsync();

            // 1. Fetch current to check status and ensure ownership
            var current = await conn.QueryFirstOrDefaultAsync(@"
                SELECT o.*, a.manager_id
                FROM time_.overtime o
                JOIN hr.assignment a ON a.employee_id = o.employee_id
                WHERE o.id = @id AND a.effective_period @> CURRENT_DATE", new { id });

            if (current == null) return Results.NotFound(new ApiError("not_found", "Heure supplémentaire introuvable ou accès refusé."));
            var currentValues = ((IDictionary<string, object>)current).ToDictionary(kvp => kvp.Key, kvp => (object?)kvp.Value, StringComparer.OrdinalIgnoreCase);
            var currentManagerId = currentValues.TryGetValue("manager_id", out var managerId) && managerId != null
                ? Convert.ToInt64(managerId)
                : (long?)null;
            if (currentManagerId != chefId.Value) return Results.Forbid();

            var employeeInSector = await conn.ExecuteScalarAsync<bool>(@"
                SELECT EXISTS (
                    SELECT 1
                    FROM hr.assignment
                    WHERE employee_id = @EmployeeId
                      AND manager_id = @chefId
                      AND effective_period @> CURRENT_DATE
                )", new { req.EmployeeId, chefId = chefId.Value });
            if (!employeeInSector)
                return Results.Forbid();

            string currentStatus = currentValues.TryGetValue("status", out var status) ? status?.ToString() ?? "" : "";
            if (currentStatus == "Valide" || currentStatus == "Refuse")
                return Results.Conflict(new ApiError("invalid_state", "Impossible de modifier une déclaration déjà traitée par les RH."));

            // 2. Validation du RateCode
            var exists = await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM time_.overtime_types WHERE code = @RateCode)", new { req.RateCode });
            if (!exists) return Results.UnprocessableEntity(new ApiError("invalid_rate_code", "Le code de majoration spécifié est invalide."));

            // 3. Calcul des heures
            decimal hours = 0;
            if (TimeSpan.TryParse(req.StartTime, out var start) && TimeSpan.TryParse(req.EndTime, out var end))
            {
                var duration = end - start;
                if (duration.TotalHours > 0)
                    hours = (decimal)Math.Round(duration.TotalHours, 2);
            }
            if (hours <= 0)
                return Results.UnprocessableEntity(new ApiError("invalid_time_range", "Les heures de début et de fin sont invalides ou égales."));

            // 4. Update
            await conn.ExecuteAsync(@"
                UPDATE time_.overtime
                SET employee_id = @EmployeeId, work_date = @WorkDate, rate_code = @RateCode,
                    hours = @hours, motif = @Motif, chef_secteur_id = @chefId,
                    status = 'Nouvelle',
                    start_time = @StartTime::time, end_time = @EndTime::time
                WHERE id = @id",
                new {
                    id,
                    req.EmployeeId,
                    WorkDate = req.WorkDate.ToDateTime(TimeOnly.MinValue),
                    req.RateCode,
                    hours,
                    req.Motif,
                    chefId = chefId.Value,
                    StartTime = req.StartTime,
                    EndTime = req.EndTime
                });

            // 5. Log Audit for history
            await audit.LogAsync(new AuditLog {
                UserId = userId,
                Action = "UPDATE",
                EntityName = "Overtime",
                EntityId = id.ToString(),
                OldValues = System.Text.Json.JsonSerializer.Serialize(currentValues),
                NewValues = System.Text.Json.JsonSerializer.Serialize(req)
            });

            // 6. Notify Employee
            await notify.CreateSystemNotificationAsync(
                req.EmployeeId.ToString(),
                "Modification HS",
                $"Votre déclaration du {req.WorkDate:dd/MM/yyyy} a été modifiée par votre chef (nouvelle durée: {hours}h).",
                NotificationType.Info);

            // 7. Notify RH users
            var rhIds = await conn.QueryAsync<long>(@"
                SELECT id
                FROM core.user_account
                WHERE is_active = true
                  AND role IN ('RH', 'GESTIONNAIRE_RH', 'Gestionnaire RH', 'ADMIN_SIRH')");

            foreach (var rhId in rhIds.Distinct())
            {
                 await notify.CreateSystemNotificationAsync(
                    rhId.ToString(),
                    "Modification HS (Chef de Secteur)",
                    $"La déclaration de {hours}h du {req.WorkDate:dd/MM/yyyy} pour l'agent {req.EmployeeId} a été modifiée par son chef.",
                    NotificationType.Info);
            }

            return Results.Ok(new { id, message = "Déclaration modifiée avec succès." });
        })
          .WithSummary("Modifier une HS")
          .WithDescription("Met à jour une déclaration existante.");

        // PUT /v1/chef-secteur/overtime/{id}/cancel
        cs.MapPut("/overtime/{id:long}/cancel", async (
            HttpContext http,
            long id,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit) =>
        {
            var chefId = http.User.EmployeeId();
            if (chefId == null) return Results.Forbid();

            await using var conn = await db.OpenConnectionAsync();
            var current = await conn.QueryFirstOrDefaultAsync(@"
                SELECT o.status, a.manager_id
                FROM time_.overtime o
                JOIN hr.assignment a ON a.employee_id = o.employee_id
                WHERE o.id = @id AND a.effective_period @> CURRENT_DATE", new { id });

            if (current == null) return Results.NotFound(new ApiError("not_found", "Heure supplémentaire introuvable."));
            
            var currentValues = ((IDictionary<string, object>)current).ToDictionary(kvp => kvp.Key, kvp => (object?)kvp.Value, StringComparer.OrdinalIgnoreCase);
            var currentManagerId = currentValues.TryGetValue("manager_id", out var managerId) && managerId != null
                ? Convert.ToInt64(managerId)
                : (long?)null;
            
            if (currentManagerId != chefId.Value) return Results.Forbid();

            string status = currentValues.TryGetValue("status", out var s) ? s?.ToString() ?? "" : "";

            if (status == "Valide" || status == "Refuse" || status == "Annulé" || status == "Annule")
            {
                return Results.UnprocessableEntity(new ApiError("invalid_status", 
                    $"Impossible d'annuler une demande avec le statut '{status}'. L'annulation n'est possible que pour les demandes en attente."));
            }

            await conn.ExecuteAsync(
                "UPDATE time_.overtime SET status = 'Annulé', updated_at = NOW() WHERE id = @id",
                new { id });

            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub(),
                Action = "CANCEL_OT",
                EntityName = "Overtime",
                EntityId = id.ToString(),
                NewValues = System.Text.Json.JsonSerializer.Serialize(new { Message = $"Heures supplémentaires {id} annulées par le chef de secteur." })
            });

            return Results.NoContent();
        }).WithTags("Portail Chef de Secteur | Gestion des Heures Supp.")
          .WithSummary("Annuler une déclaration d'HS")
          .WithDescription("Permet au chef de secteur d'annuler une demande d'heures supplémentaires si elle n'a pas encore été traitée.");

        cs.MapGet("/overtime", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var chefId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.QueryAsync(@"
                SELECT o.id, o.employee_id AS EmployeeId, o.work_date as WorkDate, o.rate_code as RateCode, 
                       o.hours, o.status, o.motif, p.family_name || ' ' || p.first_name as EmployeeName
                FROM time_.overtime o
                JOIN hr.person p ON p.id = o.employee_id
                JOIN hr.assignment a ON a.employee_id = o.employee_id
                WHERE a.manager_id = @chefId AND a.effective_period @> CURRENT_DATE
                ORDER BY o.work_date DESC", new { chefId });
            
            return Results.Ok(rows);
        })
        .WithSummary("Lister les HS de l'équipe")
        .WithDescription("Liste toutes les déclarations des agents rattachés au manager.");

        cs.MapGet("/overtime/{id:long}", async (
            HttpContext http,
            long id,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var chefId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            
            // Vérification du périmètre (JOIN assignment)
            var row = await conn.QueryFirstOrDefaultAsync(@"
                SELECT o.id, o.employee_id AS EmployeeId, o.work_date as WorkDate, o.rate_code as RateCode, 
                       o.hours, o.status, o.motif, o.start_time as StartTime, o.end_time as EndTime
                FROM time_.overtime o
                JOIN hr.assignment a ON a.employee_id = o.employee_id
                WHERE o.id = @id AND a.manager_id = @chefId AND a.effective_period @> CURRENT_DATE", 
                new { id, chefId });
            
            if (row == null) return Results.NotFound();

            var comments = await conn.QueryAsync<TimeCommentDto>(@"
                SELECT c.id, c.author_id as AuthorId, p.family_name || ' ' || p.first_name as AuthorName, 
                       c.content, c.created_at as CreatedAt
                FROM time_.time_comment c
                JOIN hr.person p ON p.id = c.author_id
                WHERE c.parent_type = 'OVERTIME' AND c.parent_id = @id
                ORDER BY c.created_at ASC", new { id });

            var result = new Dictionary<string, object>((IDictionary<string, object>)row)
            {
                ["comments"] = comments
            };

            return Results.Ok(result);
        })
        .WithSummary("Détail d'une déclaration HS (avec périmètre)");

        cs.MapPost("/overtime/{id:long}/comments", async (
            HttpContext http,
            long id,
            [FromServices] NpgsqlDataSource db,
            [FromBody] CreateCommentRequest req) =>
        {
            var authorId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            
            // Sécurité périmètre
            var allowed = await conn.ExecuteScalarAsync<bool>(@"
                SELECT EXISTS(
                    SELECT 1 FROM time_.overtime o
                    JOIN hr.assignment a ON a.employee_id = o.employee_id
                    WHERE o.id = @id AND a.manager_id = @authorId AND a.effective_period @> CURRENT_DATE
                )", new { id, authorId });
            
            if (!allowed) return Results.Forbid();

            await conn.ExecuteAsync(@"
                INSERT INTO time_.time_comment (parent_type, parent_id, author_id, content)
                VALUES ('OVERTIME', @id, @authorId, @Content)", new { id, authorId, req.Content });

            return Results.Ok(new { message = "Commentaire ajouté." });
        })
        .WithSummary("Ajouter un commentaire à la discussion HS");

        // --- 3. Demandes de Congés ---
        cs.MapGet("/leaves", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var chefId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            var leaves = await conn.QueryAsync(@"
                SELECT a.id, a.employee_id as EmployeeId, p.family_name || ' ' || p.first_name as EmployeeName,
                       a.absence_type as AbsenceType, lower(a.period) as StartDate, upper(a.period) as EndDate,
                       a.days_count as DaysCount, a.status, a.motif
                FROM time_.absence a
                JOIN hr.person p ON p.id = a.employee_id
                JOIN hr.assignment ass ON ass.employee_id = a.employee_id
                WHERE ass.manager_id = @chefId AND ass.effective_period @> CURRENT_DATE
                ORDER BY lower(a.period) DESC", new { chefId });
            
            return Results.Ok(leaves);
        })
        .WithSummary("Lister les demandes de congés de l'équipe");

        cs.MapGet("/leaves/{id:long}", async (
            HttpContext http,
            long id,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var chefId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            
            // Vérification périmètre
            var row = await conn.QueryFirstOrDefaultAsync(@"
                SELECT a.id, a.employee_id as EmployeeId, 
                       p.family_name || ' ' || p.first_name as EmployeeName,
                       a.absence_type as AbsenceType, lower(a.period) as StartDate, upper(a.period) as EndDate,
                       a.days_count as DaysCount, a.status, a.motif
                FROM time_.absence a
                JOIN hr.person p ON p.id = a.employee_id
                JOIN hr.assignment ass ON ass.employee_id = a.employee_id
                WHERE a.id = @id AND ass.manager_id = @chefId AND ass.effective_period @> CURRENT_DATE", 
                new { id, chefId });
            
            if (row == null) return Results.NotFound();

            var comments = await conn.QueryAsync<TimeCommentDto>(@"
                SELECT c.id, c.author_id as AuthorId, p.family_name || ' ' || p.first_name as AuthorName, 
                       c.content, c.created_at as CreatedAt
                FROM time_.time_comment c
                JOIN hr.person p ON p.id = c.author_id
                WHERE c.parent_type = 'ABSENCE' AND c.parent_id = @id
                ORDER BY c.created_at ASC", new { id });

            var result = new Dictionary<string, object>((IDictionary<string, object>)row)
            {
                ["comments"] = comments
            };

            return Results.Ok(result);
        })
        .WithSummary("Détail d'une demande de congé (avec périmètre)");

        cs.MapPost("/leaves/{id:long}/comments", async (
            HttpContext http,
            long id,
            [FromServices] NpgsqlDataSource db,
            [FromBody] CreateCommentRequest req) =>
        {
            var authorId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();
            
            // Sécurité périmètre
            var allowed = await conn.ExecuteScalarAsync<bool>(@"
                SELECT EXISTS(
                    SELECT 1 FROM time_.absence o
                    JOIN hr.assignment a ON a.employee_id = o.employee_id
                    WHERE o.id = @id AND a.manager_id = @authorId AND a.effective_period @> CURRENT_DATE
                )", new { id, authorId });
            
            if (!allowed) return Results.Forbid();

            await conn.ExecuteAsync(@"
                INSERT INTO time_.time_comment (parent_type, parent_id, author_id, content)
                VALUES ('ABSENCE', @id, @authorId, @Content)", new { id, authorId, req.Content });

            return Results.Ok(new { message = "Commentaire ajouté." });
        })
        .WithSummary("Ajouter un commentaire à la discussion Congé");


    }
}
