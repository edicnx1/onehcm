using Dapper;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using Seeg.Api.Auth;
using Seeg.Api.Models;
using Seeg.Api.Features.Audit;
using Seeg.Engine;
using Seeg.Engine.Dsl;
using Seeg.Engine.Runner;

namespace Seeg.Api.Endpoints;

/// <summary>
/// Routes Gestionnaire Paie — Workflow complet de la paie mensuelle.
/// Flux: Vérification période → Calcul → Pré-bulletins → Validation → Bulletins officiels + Virements
/// </summary>
public static class PayrollEndpoints
{
    public static void Map(RouteGroupBuilder v1)
    {
        var paie = v1.MapGroup("/payroll")
                     .WithTags("Gestionnaire Paie | Workflow Paie")
                     .WithGroupName("paie")
                     .RequireAuthorization(RbacPolicies.CanRunPayroll);

        // ─────────────────────────────────────────────────
        // 1. TABLEAU DE BORD — KPIs Gestionnaire Paie
        // ─────────────────────────────────────────────────
        paie.MapGet("/dashboard", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var kpis = await conn.QueryFirstOrDefaultAsync(@"
                    SELECT
                        (SELECT count(*) FROM pay.payslip ps
                         JOIN pay.period pe ON pe.id = ps.period_id
                         WHERE date_trunc('month', pe.pay_date) = date_trunc('month', CURRENT_DATE)
                           AND ps.status = 'validated') AS BulletinsValidesMois,

                        (SELECT count(*) FROM pay.payslip ps
                         JOIN pay.period pe ON pe.id = ps.period_id
                         WHERE date_trunc('month', pe.pay_date) = date_trunc('month', CURRENT_DATE)
                           AND ps.status = 'draft') AS PreBulletinsEnCours,

                        (SELECT COALESCE(sum(ps.net_a_payer), 0) FROM pay.payslip ps
                         JOIN pay.period pe ON pe.id = ps.period_id
                         WHERE date_trunc('month', pe.pay_date) = date_trunc('month', CURRENT_DATE)
                           AND ps.status = 'validated') AS MasseSalarialeMois,

                        (SELECT count(DISTINCT ps.employee_id) FROM pay.payslip ps
                         JOIN pay.period pe ON pe.id = ps.period_id
                         WHERE date_trunc('month', pe.pay_date) = date_trunc('month', CURRENT_DATE)
                           AND ps.status = 'validated') AS AgentsPayes,

                        (SELECT id FROM rules.calculation_run ORDER BY id DESC LIMIT 1) AS DernierRunId,
                        (SELECT status FROM rules.calculation_run ORDER BY id DESC LIMIT 1) AS DernierRunStatut,

                        (SELECT count(*) FROM time_.overtime WHERE status IN ('Nouvelle', 'En attente')) AS HSEnAttente,
                        (SELECT count(*) FROM time_.absence WHERE status IN ('Nouvelle', 'En attente')) AS CongesEnAttente
                ");

                return Results.Ok(kpis);
            }
            catch (Exception ex)
            {
                return Results.Problem(ex.Message);
            }
        })
        .WithSummary("Tableau de bord Gestionnaire Paie")
        .WithDescription("KPIs globaux : masse salariale du mois, agents payés, pré-bulletins en cours, dernier calcul lancé, HS et congés en attente.");

        // ─────────────────────────────────────────────────
        // 2. STATUT D'UNE PÉRIODE — Données complètes ou non ?
        // ─────────────────────────────────────────────────
        paie.MapGet("/periods/{year:int}/{month:int}/status", async (
            int year,
            int month,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();

            // Récupère la période correspondante
            var period = await conn.QueryFirstOrDefaultAsync(@"
                SELECT id, label, status,
                       period_start, period_end, pay_date
                FROM pay.period
                WHERE EXTRACT(YEAR FROM pay_date) = @year
                  AND EXTRACT(MONTH FROM pay_date) = @month
                LIMIT 1", new { year, month });

            if (period == null)
                return Results.NotFound(new ApiError("period_not_found", $"Aucune période trouvée pour {month:D2}/{year}."));

            long periodId = (long)period.id;

            // Compte les HS validées RH pour cette période
            var hsValidees = await conn.ExecuteScalarAsync<long>(@"
                SELECT count(*) FROM time_.overtime
                WHERE status = 'Valide'
                  AND date_trunc('month', work_date) = make_date(@year, @month, 1)", new { year, month });

            // Compte les absences validées RH
            var absValidees = await conn.ExecuteScalarAsync<long>(@"
                SELECT count(*) FROM time_.absence
                WHERE status = 'Valide'
                  AND lower(period) >= make_date(@year, @month, 1)
                  AND lower(period) < make_date(@year, @month, 1) + interval '1 month'", new { year, month });

            // Compte les HS encore en attente
            var hsEnAttente = await conn.ExecuteScalarAsync<long>(@"
                SELECT count(*) FROM time_.overtime
                WHERE status IN ('Nouvelle', 'En attente')
                  AND date_trunc('month', work_date) = make_date(@year, @month, 1)", new { year, month });

            // Y a-t-il un calcul en cours pour cette période ?
            var calculEnCours = await conn.ExecuteScalarAsync<bool>(@"
                SELECT EXISTS(
                    SELECT 1 FROM rules.calculation_run
                    WHERE period_id = @periodId
                      AND status = 'running'
                      AND (now() - started_at < interval '10 minutes' OR started_at IS NULL)
                )", new { periodId });

            // Y a-t-il déjà des pré-bulletins pour cette période ?
            var nbPreBulletins = await conn.ExecuteScalarAsync<long>(@"
                SELECT count(*) FROM pay.payslip WHERE period_id = @periodId AND status = 'draft'", new { periodId });

            var isReady = hsEnAttente == 0;
            var statutGlobal = calculEnCours ? "EN_COURS_DE_CALCUL"
                             : nbPreBulletins > 0 ? "PRE_BULLETINS_GENERES"
                             : isReady ? "PRET_A_CALCULER"
                             : "DONNEES_INCOMPLETES";

            return Results.Ok(new
            {
                PeriodId        = periodId,
                Label           = (string)period.label,
                Statut          = (string)period.status,
                StatutCalcul    = statutGlobal,
                PretACalculer   = isReady && !calculEnCours,
                CalculEnCours   = calculEnCours,
                HsValidees      = hsValidees,
                HsEnAttente     = hsEnAttente,
                AbsValidees     = absValidees,
                NbPreBulletins  = nbPreBulletins,
                Message         = statutGlobal switch
                {
                    "DONNEES_INCOMPLETES"    => $"{hsEnAttente} déclaration(s) HS en attente de validation RH. Le calcul ne peut pas être lancé.",
                    "PRET_A_CALCULER"        => "Toutes les données sont validées. Vous pouvez lancer le calcul.",
                    "EN_COURS_DE_CALCUL"     => "Un calcul est déjà en cours pour cette période. Veuillez patienter.",
                    "PRE_BULLETINS_GENERES"  => $"{nbPreBulletins} pré-bulletin(s) générés. Veuillez les vérifier avant validation.",
                    _                        => ""
                }
            });
        })
        .WithSummary("Statut de préparation d'une période")
        .WithDescription("Vérifie si les données de la période sont complètes (RIA + AE validés). Retourne le statut du bouton Lancer Calcul (actif/inactif).");

        // ─────────────────────────────────────────────────
        // 3. LANCER LE CALCUL (Global)
        // ─────────────────────────────────────────────────
        paie.MapPost("/calculate", async (
            HttpContext http,
            NpgsqlDataSource db,
            IServiceProvider sp,
            [FromBody] PayrollCalculateRequest req) =>
        {
            await using var conn = await db.OpenConnectionAsync();

            var period = await conn.QueryFirstOrDefaultAsync(@"
                SELECT id, label, period_start, period_end, pay_date
                FROM pay.period
                WHERE EXTRACT(YEAR FROM pay_date) = @Year AND EXTRACT(MONTH FROM pay_date) = @Month
                LIMIT 1", new { req.Year, req.Month });

            if (period == null)
                return Results.BadRequest(new ApiError("period_not_found", $"Aucune période pour {req.Month:D2}/{req.Year}."));

            long pId = (long)period.id;
            DateOnly pPayDate = ToDateOnly(period.pay_date);
            DateOnly pStart = ToDateOnly(period.period_start);
            DateOnly pEnd = ToDateOnly(period.period_end);

            var enCours = await conn.ExecuteScalarAsync<bool>(@"
                SELECT EXISTS(SELECT 1 FROM rules.calculation_run WHERE period_id = @id AND status = 'running')",
                new { id = pId });

            if (enCours)
                return Results.Conflict(new ApiError("calcul_en_cours", "Un calcul est déjà en cours pour cette période."));

            var hsEnAttente = await conn.ExecuteScalarAsync<long>(@"
                SELECT count(*) FROM time_.overtime
                WHERE status IN ('Nouvelle', 'En attente')
                  AND date_trunc('month', work_date) = make_date(@Year, @Month, 1)", new { req.Year, req.Month });

            if (hsEnAttente > 0)
                return Results.BadRequest(new ApiError("donnees_incompletes",
                    $"{hsEnAttente} déclaration(s) HS en attente de validation. Le calcul ne peut pas être lancé."));

            var runId = await conn.QuerySingleAsync<long>(@"
                INSERT INTO rules.calculation_run (period_id, status, dry_run, triggered_by)
                VALUES (@id, 'running', @dry, @who) RETURNING id",
                new { id = pId, dry = req.DryRun ?? false, who = http.User.Sub() ?? "system" });

            var actorWho = http.User.Sub() ?? "system";
            var dryRun = req.DryRun ?? false;

            _ = Task.Run(async () =>
            {
                using var scope = sp.CreateScope();
                var scopeDb = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
                var builder = scope.ServiceProvider.GetRequiredService<PayslipBuilder>();
                
                await RunCalculationInternalAsync(scopeDb, builder, runId, pId, pPayDate, pStart, pEnd, actorWho, dryRun, null);
            });

            var moisNom = new[] { "Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre" };
            return Results.Accepted($"/v1/payroll/runs/{runId}", new {
                RunId   = runId,
                Status  = "PENDING",
                Message = $"Calcul global en cours pour {moisNom[req.Month - 1]} {req.Year}…",
                PollUrl = $"/v1/calculations/runs/{runId}"
            });
        }).RequireAuthorization(RbacPolicies.CanRunPayroll)
          .WithSummary("Lancer le calcul mensuel de la paie")
          .WithDescription("Déclenche le calcul asynchrone pour TOUS les agents actifs.");

        // ─────────────────────────────────────────────────
        // 3b. LANCER LE CALCUL CIBLÉ (par matricules)
        // ─────────────────────────────────────────────────
        paie.MapPost("/calculate/targeted", async (
            HttpContext http,
            NpgsqlDataSource db,
            IServiceProvider sp,
            [FromBody] PayrollTargetedCalculateRequest req) =>
        {
            if (req.Matricules == null || !req.Matricules.Any())
                return Results.BadRequest(new ApiError("no_matricules", "Veuillez fournir au moins un matricule."));

            await using var conn = await db.OpenConnectionAsync();

            var period = await conn.QueryFirstOrDefaultAsync(@"
                SELECT id, label, period_start, period_end, pay_date
                FROM pay.period
                WHERE EXTRACT(YEAR FROM pay_date) = @Year AND EXTRACT(MONTH FROM pay_date) = @Month
                LIMIT 1", new { req.Year, req.Month });

            if (period == null)
                return Results.BadRequest(new ApiError("period_not_found", $"Aucune période pour {req.Month:D2}/{req.Year}."));

            long pId = (long)period.id;
            DateOnly pPayDate = ToDateOnly(period.pay_date);
            DateOnly pStart = ToDateOnly(period.period_start);
            DateOnly pEnd = ToDateOnly(period.period_end);

            // Résolution des matricules en IDs
            var employeeIds = (await conn.QueryAsync<long>(@"
                SELECT id FROM hr.employee WHERE matricule = ANY(@Matricules) AND org_id = 1", 
                new { req.Matricules })).ToList();

            if (!employeeIds.Any())
                return Results.BadRequest(new ApiError("not_found", "Aucun agent trouvé pour les matricules fournis."));

            var runId = await conn.QuerySingleAsync<long>(@"
                INSERT INTO rules.calculation_run (period_id, status, dry_run, triggered_by, notes)
                VALUES (@id, 'running', @dry, @who, @notes) RETURNING id",
                new { id = pId, dry = req.DryRun ?? false, who = http.User.Sub() ?? "system", notes = $"Ciblé: {string.Join(", ", req.Matricules)}" });

            var actorWho = http.User.Sub() ?? "system";
            var dryRun = req.DryRun ?? false;

            _ = Task.Run(async () =>
            {
                using var scope = sp.CreateScope();
                var scopeDb = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
                var builder = scope.ServiceProvider.GetRequiredService<PayslipBuilder>();
                
                await RunCalculationInternalAsync(scopeDb, builder, runId, pId, pPayDate, pStart, pEnd, actorWho, dryRun, employeeIds);
            });

            return Results.Accepted($"/v1/payroll/runs/{runId}", new {
                RunId   = runId,
                Status  = "PENDING",
                Message = $"Calcul ciblé en cours ({employeeIds.Count} agents)…",
                PollUrl = $"/v1/calculations/runs/{runId}"
            });
        }).RequireAuthorization(RbacPolicies.CanRunPayroll)
          .WithSummary("Lancer un calcul de paie ciblé")
          .WithDescription("Déclenche le calcul pour une liste spécifique de matricules.");


        // ─────────────────────────────────────────────────
        // 4. LISTER LES PRÉ-BULLETINS D'UNE PÉRIODE
        // ─────────────────────────────────────────────────
        paie.MapGet("/pre-bulletins", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] long? periodId,
            [FromQuery] int? year,
            [FromQuery] int? month) =>
        {
            await using var conn = await db.OpenConnectionAsync();

            // Résout la période depuis year/month si periodId non fourni
            if (periodId == null && year != null && month != null)
            {
                periodId = await conn.ExecuteScalarAsync<long?>(@"
                    SELECT id FROM pay.period
                    WHERE EXTRACT(YEAR FROM pay_date) = @year AND EXTRACT(MONTH FROM pay_date) = @month
                    LIMIT 1", new { year, month });
            }

            if (periodId == null)
                return Results.BadRequest(new ApiError("param_missing", "Fournir periodId ou year+month."));

            var rows = await conn.QueryAsync(@"
                SELECT ps.id, ps.employee_id AS EmployeeId, ps.matricule, ps.full_name AS FullName,
                       ps.total_brut AS TotalBrut, ps.net_a_payer AS NetAPayer, ps.status,
                       ps.calculated_by AS CalculatedBy, ps.calculated_at AS CalculatedAt
                FROM pay.payslip ps
                WHERE ps.period_id = @periodId AND ps.status = 'draft'
                ORDER BY ps.full_name", new { periodId });

            return Results.Ok(rows);
        })
        .WithSummary("Lister les pré-bulletins d'une période")
        .WithDescription("Retourne tous les bulletins au statut `draft` (pré-bulletins) pour une période donnée. Filtrable par `periodId` ou `year`+`month`.");

        // ─────────────────────────────────────────────────
        // 5. DÉTAIL D'UN PRÉ-BULLETIN
        // ─────────────────────────────────────────────────
        paie.MapGet("/pre-bulletins/{id:long}", async (
            long id,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();

            var payslip = await conn.QueryFirstOrDefaultAsync(@"
                SELECT ps.id, ps.employee_id AS EmployeeId, ps.matricule, ps.full_name AS FullName,
                       ps.total_brut AS TotalBrut, ps.net_a_payer AS NetAPayer,
                       ps.status, ps.calculated_at AS CalculatedAt,
                       pe.label AS PeriodeLabel
                FROM pay.payslip ps
                JOIN pay.period pe ON pe.id = ps.period_id
                WHERE ps.id = @id AND ps.status = 'draft'", new { id });

            if (payslip == null) return Results.NotFound();

            var lines = await conn.QueryAsync(@"
                SELECT rubrique_code AS RubriqueCode, amount AS Montant, section AS Section, source AS Source
                FROM pay.payslip_line
                WHERE payslip_id = @id
                ORDER BY section, rubrique_code", new { id });

            return Results.Ok(new { prebulletin = payslip, lignes = lines });
        })
        .WithSummary("Détail d'un pré-bulletin")
        .WithDescription("Retourne le détail complet d'un pré-bulletin (status `draft`) avec toutes ses lignes de calcul.");

        // ─────────────────────────────────────────────────
        // 6. VALIDER LES PRÉ-BULLETINS → BULLETINS OFFICIELS
        // ─────────────────────────────────────────────────
        paie.MapPost("/pre-bulletins/validate", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromBody] PayrollPeriodActionRequest req) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var actorId = http.User.Sub() ?? "system";
            try
            {
                var drafts = (await conn.QueryAsync<long>(
                    "SELECT id FROM pay.payslip WHERE period_id = @PeriodId AND status = 'draft'",
                    new { req.PeriodId })).ToList();

                if (!drafts.Any())
                    return Results.BadRequest(new ApiError("no_drafts", "Aucun pré-bulletin à valider pour cette période."));

                await using var tx = await conn.BeginTransactionAsync();
                try
                {
                    foreach (var psId in drafts)
                        await conn.ExecuteAsync(@"
                            UPDATE pay.payslip
                            SET status = 'validated', validated_at = NOW(), validated_by = @actorId
                            WHERE id = @psId", new { psId, actorId }, tx);

                    // Valeurs valides du CHECK : open,calculating,calculated,closed,reopened
                    await conn.ExecuteAsync(
                        "UPDATE pay.period SET status = 'calculated' WHERE id = @PeriodId",
                        new { req.PeriodId }, tx);
                    await tx.CommitAsync();
                }
                catch { await tx.RollbackAsync(); throw; }

                return Results.Ok(new
                {
                    Message = $"{drafts.Count} pré-bulletin(s) validés. Bulletins officiels générés. Étape suivante : créer le lot de virement.",
                    Count   = drafts.Count,
                    ProchainUrl = "/v1/payments/batches"
                });
            }
            catch (Exception ex) { return Results.Problem(ex.Message); }
        })
        .WithSummary("Valider les pré-bulletins → bulletins officiels")
        .WithDescription("Passe tous les pré-bulletins (`draft`) au statut `validated`. Génère les bulletins officiels. Étape suivante : créer le lot de virement via `POST /v1/payments/batches`.");

        // ─────────────────────────────────────────────────
        // 7. ANNULER LES PRÉ-BULLETINS
        // ─────────────────────────────────────────────────
        paie.MapPost("/pre-bulletins/cancel", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromBody] PayrollPeriodActionRequest req) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var drafts = (await conn.QueryAsync<long>(
                    "SELECT id FROM pay.payslip WHERE period_id = @PeriodId AND status = 'draft'",
                    new { req.PeriodId })).ToList();

                if (!drafts.Any())
                    return Results.BadRequest(new ApiError("no_drafts", "Aucun pré-bulletin à annuler pour cette période."));

                await using var tx = await conn.BeginTransactionAsync();
                try
                {
                    foreach (var psId in drafts)
                        await conn.ExecuteAsync(
                            "UPDATE pay.payslip SET status = 'cancelled' WHERE id = @psId",
                            new { psId }, tx);
                    await conn.ExecuteAsync(
                        "UPDATE pay.period SET status = 'open' WHERE id = @PeriodId",
                        new { req.PeriodId }, tx);
                    await tx.CommitAsync();
                }
                catch { await tx.RollbackAsync(); throw; }

                return Results.Ok(new
                {
                    Message = $"{drafts.Count} pré-bulletin(s) annulés. La période est revenue au statut 'open'. Vous pouvez relancer le calcul.",
                    Count   = drafts.Count
                });
            }
            catch (Exception ex) { return Results.Problem(ex.Message); }
        })
        .WithSummary("Annuler les pré-bulletins")
        .WithDescription("Remet tous les pré-bulletins au statut `cancelled` et la période à `open`. Permet de relancer un nouveau calcul.");

        // ─────────────────────────────────────────────────
        // 8. SIMULER UN CALCUL (sans persistance)
        // ─────────────────────────────────────────────────
        paie.MapPost("/simulate", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromBody] PayrollCalculateRequest req) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            try
            {
                var period = await conn.QueryFirstOrDefaultAsync(
                    @"SELECT id, label FROM pay.period
                      WHERE EXTRACT(YEAR FROM pay_date) = @Year AND EXTRACT(MONTH FROM pay_date) = @Month
                      LIMIT 1", new { req.Year, req.Month });

                if (period == null)
                    return Results.BadRequest(new ApiError("period_not_found", $"Aucune période pour {req.Month:D2}/{req.Year}."));

                var nbEmployes = await conn.ExecuteScalarAsync<long>(
                    "SELECT count(*) FROM hr.employee WHERE org_id = 1 AND status = 'active'");

                var nbBulletinsExistants = await conn.ExecuteScalarAsync<long>(
                    "SELECT count(*) FROM pay.payslip WHERE period_id = @id", new { id = (long)period.id });

                return Results.Ok(new
                {
                    Simule = true,
                    PeriodeId = (long)period.id,
                    Label = (string)period.label,
                    Message = $"Simulation pour {req.Month:D2}/{req.Year} — {nbEmployes} agent(s) seraient traités. Aucun pré-bulletin créé.",
                    NbAgents = nbEmployes,
                    NbBulletinsExistants = nbBulletinsExistants,
                    MasseSalarialeEstimee = "À calculer via le moteur"
                });
            }
            catch (Exception ex)
            {
                return Results.Problem(ex.Message);
            }
        })
        .WithSummary("Simuler un calcul (sans persistance)")
        .WithDescription("Simule le calcul de paie pour une période sans créer de pré-bulletins ni modifier les données. Utile pour vérifier la faisabilité avant lancement.");

        // ─────────────────────────────────────────────────
        // 9. HS EN ATTENTE (Région du Gestionnaire Paie)
        // ─────────────────────────────────────────────────
        paie.MapGet("/rh/overtime/pending", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var gpId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();

            var gpUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @gpId AND upper_inf(effective_period) LIMIT 1", new { gpId });

            string filter = gpUnitId.HasValue ? "AND a.work_unit_id = @gpUnitId" : "";

            string sql = $@"
                SELECT o.id, o.employee_id, p.family_name || ' ' || p.first_name AS employee_name, e.matricule,
                       wu.name AS service, o.work_date, o.rate_code, o.hours, o.status, o.motif, o.chef_secteur_id
                FROM time_.overtime o
                JOIN hr.employee e ON e.id = o.employee_id
                JOIN hr.person p ON p.id = e.id
                LEFT JOIN LATERAL (
                    SELECT work_unit_id FROM hr.assignment a 
                    WHERE a.employee_id = e.id AND upper_inf(a.effective_period) LIMIT 1
                ) a ON TRUE
                LEFT JOIN core.work_unit wu ON wu.id = a.work_unit_id
                WHERE o.status IN ('Nouvelle', 'En attente') {filter}";

            var overtimes = (await conn.QueryAsync(sql, new { gpUnitId })).ToList();

            var results = new List<OvertimePendingRhDto>();
            foreach (var o in overtimes)
            {
                var workDate = ToDateOnly(o.work_date);
                var empId = Convert.ToInt64(o.employee_id);
                var currentId = Convert.ToInt64(o.id);
                var hours = Convert.ToDecimal(o.hours);

                ConformityStatus cStatus = ConformityStatus.OK;
                string? cDetail = null;
                long? dupId = null;

                var dup = await conn.QueryFirstOrDefaultAsync<long?>(
                    "SELECT id FROM time_.overtime WHERE employee_id = @empId AND work_date = @workDate AND id != @currentId",
                    new { empId, workDate, currentId });
                if (dup.HasValue)
                {
                    cStatus = ConformityStatus.DOUBLON;
                    cDetail = "Une autre déclaration existe déjà pour cette date.";
                    dupId = dup.Value;
                }
                else
                {
                    var firstDay = new DateOnly(workDate.Year, workDate.Month, 1);
                    var lastDay = firstDay.AddMonths(1).AddDays(-1);
                    
                    var monthlyHours = await conn.QueryFirstOrDefaultAsync<decimal?>(@"
                        SELECT SUM(hours) FROM time_.overtime 
                        WHERE employee_id = @empId AND work_date >= @firstDay AND work_date <= @lastDay AND status IN ('Valide', 'En attente')",
                        new { empId, firstDay = firstDay.ToDateTime(TimeOnly.MinValue), lastDay = lastDay.ToDateTime(TimeOnly.MinValue) });

                    if ((monthlyHours ?? 0) > 40m)
                    {
                        cStatus = ConformityStatus.PLAFOND_DEPASSE;
                        cDetail = $"Le cumul mensuel dépasse le plafond de 40h (Actuel: {monthlyHours}h).";
                    }
                }

                results.Add(new OvertimePendingRhDto(
                    currentId, empId, o.employee_name, o.matricule, o.service,
                    workDate, o.rate_code, hours, null, o.status, o.motif, null, null,
                    new ConformityCheck(cStatus, cDetail, null, hours, dupId)
                ));
            }

            return Results.Ok(results);
        })
        .WithSummary("HS en attente de validation (Région Gestionnaire Paie)")
        .WithDescription("Récupère les heures supplémentaires en attente de validation pour la région du gestionnaire de paie.");

        // ─────────────────────────────────────────────────
        // 10. CONGÉS EN ATTENTE (Région du Gestionnaire Paie)
        // ─────────────────────────────────────────────────
        paie.MapGet("/rh/leaves/pending", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            try {
                var gpEmpId = http.User.EmployeeId();
                await using var conn = await db.OpenConnectionAsync();

                var gpUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                    "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @gpEmpId AND upper_inf(effective_period) LIMIT 1", new { gpEmpId });

                var rows = await conn.QueryAsync(@"
                    SELECT ab.id, ab.employee_id, p.family_name || ' ' || p.first_name AS employee_name, e.matricule,
                           ab.absence_type, lower(ab.period) AS start_date, upper(ab.period) AS end_date, 
                           ab.days_count, ab.status, ab.motif, ab.piece_jointe_blob_id, ab.piece_jointe_filename
                    FROM time_.absence ab
                    JOIN hr.employee e ON e.id = ab.employee_id
                    JOIN hr.person p ON p.id = e.id
                    LEFT JOIN hr.assignment asgn ON asgn.employee_id = e.id AND upper_inf(asgn.effective_period)
                    WHERE (ab.status IN ('Nouvelle', 'En attente'))
                      AND (@gpUnitId IS NULL OR asgn.work_unit_id = @gpUnitId OR asgn.work_unit_id IS NULL)
                    ORDER BY ab.id DESC", new { gpUnitId });

                return Results.Ok(rows);
            } catch (Exception ex) {
                return Results.Problem(detail: ex.Message, title: "Database Error");
            }
        })
        .WithSummary("Demandes de congés en attente (Région Gestionnaire Paie)")
        .WithDescription("Récupère les demandes de congés en attente de validation pour la région du gestionnaire de paie.");
    }

    private static async Task RunCalculationInternalAsync(
        NpgsqlDataSource db, 
        PayslipBuilder builder, 
        long runId, 
        long pId, 
        DateOnly pPayDate, 
        DateOnly pStart, 
        DateOnly pEnd, 
        string actorWho, 
        bool dryRun,
        List<long>? targetedEmployeeIds)
    {
        await using var scopeConn = await db.OpenConnectionAsync();
        try
        {
            var employeeIds = targetedEmployeeIds;
            if (employeeIds == null)
            {
                employeeIds = (await scopeConn.QueryAsync<long>(@"
                    SELECT a.employee_id
                    FROM hr.assignment a
                    JOIN hr.employee e ON a.employee_id = e.id
                    WHERE upper_inf(a.effective_period)
                      AND e.org_id = 1
                      AND e.status = 'active'")).ToList();
            }

            int ok = 0, err = 0;
            foreach (var empId in employeeIds)
            {
                try
                {
                    var inputs = new PayslipInputs(empId, pId, pPayDate, pStart, pEnd, new Dictionary<string, Value>());
                    var result = await builder.BuildAsync(inputs);

                    if (!dryRun)
                    {
                        await using var tx = await scopeConn.BeginTransactionAsync();
                        try
                        {
                            var meta = await scopeConn.QueryFirstOrDefaultAsync(@"
                                SELECT e.org_id, e.matricule, p.family_name || ' ' || p.first_name as full_name
                                FROM hr.employee e JOIN hr.person p ON e.id = p.id WHERE e.id = @empId", 
                                new { empId }, tx);

                            if (meta == null) throw new Exception($"Employee {empId} not found");

                            var totalBrut = result.Lines
                                .Where(l => l.Section == "GAIN_IMP" || l.Section == "GAIN_NIMP")
                                .Sum(l => l.Amount);

                            var psId = await scopeConn.QuerySingleAsync<long>(@"
                                INSERT INTO pay.payslip (org_id, period_id, employee_id, matricule, full_name, 
                                                        total_brut, net_a_payer, status, calculated_by, source)
                                VALUES (@orgId, @pId, @empId, @mat, @name, @brut, @net, 'draft', @who, 'engine')
                                ON CONFLICT (period_id, employee_id) DO UPDATE 
                                SET total_brut = @brut, net_a_payer = @net, status = 'draft', 
                                    calculated_by = @who, source = 'engine'
                                RETURNING id",
                                new { 
                                    orgId = (short)meta.org_id, pId, empId, mat = (string)meta.matricule, 
                                    name = (string)meta.full_name, brut = totalBrut, net = result.NetAPayer, who = actorWho
                                }, tx);

                            await scopeConn.ExecuteAsync("DELETE FROM pay.payslip_line WHERE payslip_id = @psId", new { psId }, tx);
                            foreach (var line in result.Lines)
                            {
                                await scopeConn.ExecuteAsync(@"
                                    INSERT INTO pay.payslip_line (payslip_id, rubrique_code, amount, section, source)
                                    VALUES (@psId, @code, @amt, @sec, 'engine')",
                                    new { psId, code = line.RubriqueCode, amt = line.Amount, sec = line.Section }, tx);
                            }
                            await tx.CommitAsync();
                        }
                        catch { await tx.RollbackAsync(); throw; }
                    }

                    await scopeConn.ExecuteAsync(@"
                        INSERT INTO rules.calculation_run_employee (run_id, employee_id, status, net_a_payer)
                        VALUES (@r, @e, 'ok', @net)", new { r = runId, e = empId, net = result.NetAPayer });
                    ok++;
                }
                catch (Exception ex)
                {
                    await scopeConn.ExecuteAsync(@"
                        INSERT INTO rules.calculation_run_employee (run_id, employee_id, status, error_message)
                        VALUES (@r, @e, 'error', @msg)", new { r = runId, e = empId, msg = ex.Message });
                    err++;
                }
            }

            await scopeConn.ExecuteAsync(@"
                UPDATE rules.calculation_run SET status = 'succeeded', finished_at = now(),
                employees_count = @n, success_count = @ok, errors_count = @e WHERE id = @r",
                new { r = runId, n = ok + err, ok, e = err });
        }
        catch (Exception ex)
        {
            await scopeConn.ExecuteAsync(@"
                UPDATE rules.calculation_run SET status = 'failed', finished_at = now(),
                notes = @msg WHERE id = @r", new { r = runId, msg = "Global crash: " + ex.Message });
        }
    }

    private static DateOnly ToDateOnly(object? val) =>
        val is DateOnly d ? d :
        val is DateTime dt ? DateOnly.FromDateTime(dt) :
        val is DateTimeOffset dto ? DateOnly.FromDateTime(dto.DateTime) :
        DateOnly.MinValue;
}
