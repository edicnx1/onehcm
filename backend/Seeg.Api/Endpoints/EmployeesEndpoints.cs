using System.Security.Claims;
using Dapper;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Text.Json;
using Seeg.Api.Auth;
using Seeg.Api.Services;
using Seeg.Api.Models;
using Seeg.Api.Features.Audit;
using Seeg.Api.Features.Notifications;
using Seeg.Api.Storage;
using BCrypt.Net;

namespace Seeg.Api.Endpoints;

public static class EmployeesEndpoints
{
    private static DateOnly? ToDateOnly(object? val) 
        => val is DateTime dt ? DateOnly.FromDateTime(dt) : val as DateOnly?;

    public static void Map(RouteGroupBuilder v1)
    {
        // Renommé /users -> /employees pour refléter la vision métier "Employé"
        var employees = v1.MapGroup("/employees")
                        .WithTags("Admin SIRH | Gestion des Employés")
                        .WithGroupName("sirh")
                        .RequireAuthorization();

        // GET /v1/employees (Lister les employés)
        employees.MapGet("/", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromQuery] string? q,
            [FromQuery] string? direction,
            [FromQuery] string? work_unit,
            [FromQuery] string? contract_type,
            [FromQuery] int page = 1,
            [FromQuery] int page_size = 50) =>
        {
            page = Math.Max(1, page);
            page_size = Math.Clamp(page_size, 1, 200);

            var u = http.User;
            long? selfOnly = !u.HasAny("ADMIN_SIRH", "GESTIONNAIRE_RH", "GESTIONNAIRE_PAIE") ? u.EmployeeId() : null;

            const string sql = @"
                WITH base AS (
                    SELECT e.id, e.matricule, p.family_name AS Nom, p.first_name AS Prenom, p.birth_date AS DateNaissance,
                           p.birth_place AS LieuNaissance, p.gender AS Genre, p.nationality AS Nationalite, 
                           p.marital_status AS SituationMatrimoniale,
                           e.nb_dependents_child AS NbEnfants, p.emergency_contact AS ContactUrgence, p.profile_picture_url AS PhotoProfileUrl,
                           p.email, p.personal_email AS EmailPersonnel, p.phone AS Telephone, p.phone_landline AS TelephoneFixe,
                           p.address_line1 AS Adresse, p.city AS Ville,
                           a.work_unit_id AS AgenceId, a.cat_conv_id AS CategorieId, a.manager_id AS ManagerId,
                           wu.direction_code AS DirectionCode,
                           j.label_fr AS Poste,
                           lower(a.effective_period) AS DateEmbauche,
                           e.contract_type AS TypeContrat, e.status AS Status,
                           a.base_salary AS SalaireBase, e.payment_mode AS ModePaiement,
                           p.cnss_number AS NumeroCNSS, e.cnss_employer AS NumeroCNSSEmployeur,
                           p.ifu_number AS NumeroIFU, p.cnamgs_number AS NumeroCNAMGS,
                           b.rib AS RIB, b.iban AS IBAN, b.bank_code AS Banque,
                           ua.role AS Role
                    FROM hr.employee e
                    JOIN hr.person p ON p.id = e.id
                    LEFT JOIN core.user_account ua ON ua.id = e.id
                    LEFT JOIN LATERAL (
                        SELECT * FROM hr.assignment a 
                        WHERE a.employee_id = e.id AND upper_inf(a.effective_period)
                        ORDER BY lower(a.effective_period) DESC LIMIT 1
                    ) a ON TRUE
                    LEFT JOIN core.work_unit wu ON wu.id = a.work_unit_id
                    LEFT JOIN core.job j ON j.id = a.job_id
                    LEFT JOIN hr.bank_account b ON b.employee_id = e.id AND b.is_primary
                    WHERE (@selfOnly::bigint IS NULL OR e.id = @selfOnly)
                      AND (@q IS NULL OR (p.family_name ILIKE '%'||@q||'%' OR p.first_name ILIKE '%'||@q||'%' OR e.matricule ILIKE '%'||@q||'%'))
                      AND (@direction IS NULL OR wu.direction_code = @direction)
                      AND (@work_unit IS NULL OR wu.code = @work_unit)
                      AND (@contract_type IS NULL OR e.contract_type = @contract_type)
                )
                SELECT (SELECT count(*) FROM base) AS total, * FROM base
                ORDER BY Nom, Prenom
                LIMIT @lim OFFSET @off";

            await using var conn = await db.OpenConnectionAsync();
            var rows = (await conn.QueryAsync(sql, new { 
                selfOnly, q, direction, work_unit, contract_type, 
                lim = page_size, off = (page - 1) * page_size 
            })).ToList();

            long total = rows.Count == 0 ? 0L : (long)rows[0].total;
            var items = rows.Select(r => {
                var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                
                T Get<T>(string key, T def = default!) {
                    if (!d.TryGetValue(key, out var val) || val == null || val == DBNull.Value) return def;
                    try { return (T)Convert.ChangeType(val, typeof(T)); } catch { return def; }
                }

                return new UserDetailDto(
                    Get<long>("id"),
                    Get<string>("matricule", ""),
                    Get<string>("nom", ""),
                    Get<string>("prenom", ""),
                    ToDateOnly(d.GetValueOrDefault("datenaissance")) ?? DateOnly.MinValue,
                    Get<string>("email", ""),
                    Get<string>("poste", "N/A"),
                    Convert.ToInt32(d.GetValueOrDefault("categorieid") ?? 0),
                    Convert.ToInt32(d.GetValueOrDefault("agenceid") ?? 0),
                    ToDateOnly(d.GetValueOrDefault("dateembauche")) ?? DateOnly.MinValue,
                    Get<string>("typecontrat", "N/A"),
                    Get<decimal>("salairebase"),
                    Get<string>("modepaiement", "VIREMENT"),
                    Get<string>("role", "EMPLOYE"),
                    Get<string>("status", "active"),
                    // Optionnels
                    Get<string>("lieunaissance"),
                    Get<string>("nationalite"),
                    Get<string>("situationmatrimoniale"),
                    Get<int>("nbenfants"),
                    Get<string>("contacturgence"),
                    Get<string>("photoprofileurl"),
                    Get<string>("emailpersonnel"),
                    Get<string>("telephone"),
                    Get<string>("telephonefixe"),
                    Get<string>("adresse"),
                    Get<string>("ville"),
                    null, // DirectionId
                    d.TryGetValue("managerid", out var mid) && mid != null && mid != DBNull.Value ? Convert.ToInt64(mid) : (long?)null,
                    Get<string>("numerocnss"),
                    Get<string>("numerocnssemployeur"),
                    Get<string>("numeroifu"),
                    Get<string>("numerocnamgs"),
                    Get<string>("status", "active"),
                    Get<string>("rib"),
                    Get<string>("iban"),
                    Get<string>("banque"),
                    Get<string>("genre") switch { "1" or "M" or "Homme" => "Homme", "2" or "F" or "Femme" => "Femme", _ => "Autre" }
                );
            }).ToList();

            return Results.Ok(new Page<UserDetailDto>(page, page_size, total, items));
        }).WithTags("Admin SIRH | Gestion des Employés")
          .WithSummary("Lister les employés (Profils complets)");

        // POST /v1/employees — DÉPLACÉ vers /v1/rh/employees (Correspondant RH)
        // La création d'un employé est désormais une opération RH. Le SIRH intervient
        // ensuite pour assigner le matricule, le rôle et activer le compte.

        // GET /v1/me/profile
        v1.MapGet("/me/profile", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db) =>
        {
            var id = http.User.EmployeeId();
            if (id == null) return Results.Unauthorized();
            var emp = await GetEmployeeDetailInternalAsync(db, id.Value);
            return emp != null ? Results.Ok(emp) : Results.NotFound();
        }).WithName("GetMyProfile")
          .RequireAuthorization()
          .WithTags("Portail Agent | Mon Dossier")
          .WithGroupName("employee");

        // GET /v1/me/genders (Dupliqué du SIRH)
        v1.MapGet("/me/genders", () =>
        {
            var genders = new[] {
                new { Id = "M", Label = "Homme" },
                new { Id = "F", Label = "Femme" },
                new { Id = "Autre", Label = "Autre" }
            };
            return Results.Ok(genders);
        }).WithTags("Portail Agent | Mon Dossier")
          .WithGroupName("employee")
          .WithSummary("Liste des genres")
          .WithDescription("Récupère le référentiel des genres (Homme, Femme, Autre).");        v1.MapGet("/me/marital-statuses", () =>
        {
            var statuses = new[] {
                new { Id = "Célibataire", Label = "Célibataire" },
                new { Id = "Fiancé(e)", Label = "Fiancé(e)" },
                new { Id = "Marié(e)", Label = "Marié(e)" },
                new { Id = "Divorcé(e)", Label = "Divorcé(e)" },
                new { Id = "Veuf(ve)", Label = "Veuf(ve)" }
            };
            return Results.Ok(statuses);
        }).WithTags("Portail Agent | Mon Dossier")
          .WithGroupName("employee")
          .WithSummary("Liste des situations matrimoniales")
          .WithDescription("Récupère le référentiel des situations matrimoniales.");

        v1.MapGet("/me/photo", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromServices] MinioStorage minio) =>
        {
            var empId = http.User.EmployeeId();
            if (empId == 0) return Results.Unauthorized();

            await using var conn = await db.OpenConnectionAsync();
            var photoKey = await conn.QueryFirstOrDefaultAsync<string>(
                "SELECT profile_picture_url FROM hr.person WHERE id = @id", new { id = empId });

            if (string.IsNullOrEmpty(photoKey))
                return Results.NotFound(new ApiError("no_photo", "Aucune photo de profil enregistrée."));

            var ms = await minio.GetStreamAsync(minio.Bucket, photoKey);
            if (ms == null)
                return Results.NotFound(new ApiError("storage_error", "Photo introuvable dans le stockage."));

            var contentType = photoKey.EndsWith(".png") ? "image/png" 
                            : photoKey.EndsWith(".webp") ? "image/webp"
                            : photoKey.EndsWith(".gif") ? "image/gif"
                            : "image/jpeg";

            return Results.File(ms, contentType, Path.GetFileName(photoKey));
        }).RequireAuthorization()
          .WithTags("Portail Agent | Mon Dossier")
          .WithGroupName("employee")
          .WithSummary("Télécharger ma photo de profil")
          .WithDescription("Récupère l'image de profil de l'employé connecté depuis le stockage MinIO.");
        // Obsolete but kept for compatibility
        employees.MapGet("/me", (HttpContext http) => Results.Redirect("/v1/me/profile", true)).ExcludeFromDescription();

        v1.MapPatch("/me/profile", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] MinioStorage minio,
            [FromServices] IAuditService audit) =>
        {
            var empId = http.User.EmployeeId();
            if (empId == 0) return Results.Unauthorized();

            var req = await ReadUpdateProfileRequestAsync(http);
            if (req == null) return Results.BadRequest();

            string? photoUrl = null;

            if (!string.IsNullOrEmpty(req.SituationMatrimoniale))
            {
                var allowedStatuses = new[] { "Célibataire", "Fiancé(e)", "Marié(e)", "Divorcé(e)", "Veuf(ve)" };
                if (!allowedStatuses.Contains(req.SituationMatrimoniale))
                {
                    return Results.BadRequest(new ApiError("invalid_marital_status", "Situation matrimoniale invalide. Valeurs possibles : Célibataire, Fiancé(e), Marié(e), Divorcé(e), Veuf(ve)."));
                }
            }

            // Handle file upload if present
            if (req.Photo != null && req.Photo.Length > 0)
            {
                var ext = Path.GetExtension(req.Photo.FileName).ToLowerInvariant();
                var allowed = new[] { ".png", ".jpg", ".jpeg" };
                if (!allowed.Contains(ext))
                    return Results.UnprocessableEntity(new ApiError("invalid_file_type", "Seuls les fichiers PNG, JPG et JPEG sont acceptés pour la photo de profil."));

                string filename = req.Photo.FileName;
                string key = $"profiles/{empId}/{Guid.NewGuid():N}_{filename}";
                using var stream = req.Photo.OpenReadStream();
                await minio.PutAsync(minio.Bucket, key, stream, req.Photo.ContentType);
                photoUrl = key; // On stocke la clé MinIO
            }

            await using var conn = await db.OpenConnectionAsync();
            using var tx = await conn.BeginTransactionAsync();
            try
            {
                await conn.ExecuteAsync(@"
                    UPDATE hr.person SET 
                        phone = COALESCE(@Telephone, phone),
                        address_line1 = COALESCE(@Adresse, address_line1),
                        city = COALESCE(@Ville, city),
                        marital_status = COALESCE(@SituationMatrimoniale, marital_status),
                        profile_picture_url = COALESCE(@PhotoUrl, profile_picture_url),
                        emergency_contact = COALESCE(@ContactUrgence, emergency_contact)
                    WHERE id = @empId", 
                    new { 
                        req.Telephone, req.Adresse, req.Ville, req.SituationMatrimoniale, 
                        PhotoUrl = photoUrl, 
                        req.ContactUrgence,
                        empId 
                    }, tx);

                if (req.NbEnfants.HasValue)
                {
                    await conn.ExecuteAsync(@"
                        UPDATE hr.employee SET 
                            nb_dependents_child = COALESCE(@NbEnfants, nb_dependents_child)
                        WHERE id = @empId", 
                        new { req.NbEnfants, empId }, tx);
                }

                await tx.CommitAsync();
                await audit.LogAsync(new AuditLog { UserId = http.User.Sub(), Action = "UPDATE_PROFILE", EntityName = "Employee", EntityId = empId.ToString() });
                return Results.Ok(new { message = "Profil mis à jour avec succès.", photoUrl });
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync();
                return Results.Problem(detail: $"Erreur lors de la mise à jour : {ex.Message}", statusCode: 500);
            }
        }).WithName("UpdateMyProfile")
          .RequireAuthorization()
          .WithTags("Portail Agent | Mon Dossier")
          .WithGroupName("employee")
          .WithSummary("Mettre à jour mon profil (Employé)")
          .WithDescription("Permet à l'employé de modifier ses coordonnées personnelles et sa situation familiale. Supporte JSON ou multipart/form-data.")
          .Accepts<UpdateProfileRequest>("application/json", "multipart/form-data");

        // GET /v1/employees/{id}
        employees.MapGet("/{id:long}", async (
            HttpContext http,
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            long id) =>
        {
            var u = http.User;
            if (!u.HasAny("ADMIN_SIRH", "GESTIONNAIRE_RH") && u.EmployeeId() != id) return Results.Forbid();

            var emp = await GetEmployeeDetailInternalAsync(db, id);
            return emp == null ? Results.NotFound() : Results.Ok(emp);
        }).WithSummary("Détail d'un employé")
          .WithDescription("Récupère le dossier complet de l'agent.");

        // PUT /v1/employees/{id}
        employees.MapPut("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long id,
            [FromBody] CreateUserRequest req) =>
        {
            var userId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            await using var tx = await conn.BeginTransactionAsync();
            try
            {
                // 1. hr.person — Onglets 1 & 2
                await conn.ExecuteAsync(@"
                    UPDATE hr.person SET 
                        family_name       = COALESCE(@Nom, family_name),
                        first_name        = COALESCE(@Prenom, first_name),
                        birth_date        = COALESCE(@Dob, birth_date),
                        birth_place       = COALESCE(@LieuNaissance, birth_place),
                        gender            = COALESCE(@Genre, gender),
                        nationality       = COALESCE(@Nationalite, nationality),
                        marital_status    = COALESCE(@SituationMatrimoniale, marital_status),
                        email             = COALESCE(@Email, email),
                        personal_email    = COALESCE(@EmailPersonnel, personal_email),
                        phone             = COALESCE(@Telephone, phone),
                        phone_landline    = COALESCE(@TelephoneFixe, phone_landline),
                        address_line1     = COALESCE(@Adresse, address_line1),
                        city              = COALESCE(@Ville, city),
                        cnss_number       = COALESCE(@NumeroCNSS, cnss_number),
                        cnamgs_number     = COALESCE(@NumeroCNAMGS, cnamgs_number),
                        ifu_number        = COALESCE(@NumeroIFU, ifu_number),
                        emergency_contact = COALESCE(@ContactUrgence, emergency_contact)
                    WHERE id = @id",
                    new { 
                        id, req.Nom, req.Prenom, 
                        Dob = req.DateNaissance != default ? (DateTime?)req.DateNaissance.ToDateTime(TimeOnly.MinValue) : null,
                        req.LieuNaissance, 
                        Genre = (req.Genre?.ToLower()) switch { "m" or "1" or "masculin" => "Masculin", "f" or "2" or "féminin" or "feminin" => "Féminin", var s => s },
                        Nationalite = req.Nationalite != null ? req.Nationalite.Substring(0, Math.Min(2, req.Nationalite.Length)).ToUpper() : null,
                        req.SituationMatrimoniale,
                        req.Email, req.EmailPersonnel, 
                        req.Telephone, req.TelephoneFixe,
                        req.Adresse, req.Ville,
                        req.NumeroCNSS, req.NumeroCNAMGS, req.NumeroIFU,
                        req.ContactUrgence
                    }, tx);

                // 2. hr.employee — Onglets 1, 3 & 4
                string updateStatus = (req.Statut?.ToLower()) switch {
                    "actif" => "active",
                    "suspendu" => "suspended",
                    "licencié" => "terminated",
                    "retraité" => "terminated",
                    _ => req.Statut ?? "active"
                };

                await conn.ExecuteAsync(@"
                    UPDATE hr.employee SET 
                        contract_type     = COALESCE(@TypeContrat, contract_type),
                        nb_dependents_child = COALESCE(@NbEnfants, nb_dependents_child),
                        cnss_employer     = COALESCE(@CnssEmployeur, cnss_employer),
                        status            = COALESCE(@Statut, status)
                    WHERE id = @id",
                    new { id, req.TypeContrat, NbEnfants = (int?)req.NbEnfants, CnssEmployeur = req.NumeroCNSSEmployeur, Statut = updateStatus }, tx);

                // 3. hr.assignment (affectation courante) — Onglet 3
                if (req.CategorieId > 0 || req.AgenceId > 0 || req.SalaireBase > 0 || req.ManagerId != null)
                {
                    await conn.ExecuteAsync(@"
                        UPDATE hr.assignment SET 
                            work_unit_id = CASE WHEN @AgenceId > 0 THEN @AgenceId ELSE work_unit_id END,
                            cat_conv_id  = CASE WHEN @CategorieId > 0 THEN @CategorieId ELSE cat_conv_id END,
                            base_salary  = CASE WHEN @SalaireBase > 0 THEN @SalaireBase ELSE base_salary END,
                            manager_id   = COALESCE(@ManagerId, manager_id)
                        WHERE employee_id = @id AND upper_inf(effective_period)",
                        new { id, req.AgenceId, req.CategorieId, req.SalaireBase, req.ManagerId }, tx);
                }

                // 4. hr.bank_account — Onglet 5
                if (!string.IsNullOrEmpty(req.RIB) || !string.IsNullOrEmpty(req.IBAN))
                {
                    var hasBankAccount = await conn.ExecuteScalarAsync<bool>(
                        "SELECT EXISTS(SELECT 1 FROM hr.bank_account WHERE employee_id = @id AND is_primary)", new { id }, tx);
                    
                    if (hasBankAccount)
                    {
                        await conn.ExecuteAsync(@"
                            UPDATE hr.bank_account SET 
                                rib = COALESCE(@RIB, rib),
                                iban = COALESCE(@IBAN, iban),
                                bank_code = COALESCE(@Banque, bank_code),
                                bank_name = COALESCE(@Banque, bank_name)
                            WHERE employee_id = @id AND is_primary",
                            new { id, req.RIB, req.IBAN, req.Banque }, tx);
                    }
                    else
                    {
                        await conn.ExecuteAsync(@"
                            INSERT INTO hr.bank_account (employee_id, bank_code, bank_name, iban, rib, holder_name, is_primary)
                            VALUES (@id, @Banque, @Banque, @IBAN, @RIB, @Holder, true)",
                            new { id, Banque = req.Banque ?? "N/A", req.IBAN, req.RIB, Holder = $"{req.Nom} {req.Prenom}" }, tx);
                    }
                }

                // 5. core.user_account — Onglet 6
                if (!string.IsNullOrEmpty(req.Role))
                {
                    await conn.ExecuteAsync(
                        "UPDATE core.user_account SET role = @Role WHERE id = @id",
                        new { id, req.Role }, tx);
                }

                await audit.LogAsync(new AuditLog { 
                    UserId = userId, 
                    Action = "UPDATE", 
                    EntityName = "Employee", 
                    EntityId = id.ToString(),
                    NewValues = JsonSerializer.Serialize(new { req.Nom, req.Prenom, req.Email, req.Statut, req.TypeContrat })
                });
                await tx.CommitAsync();
                return Results.NoContent();
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync();
                return Results.BadRequest(new ApiError("error", ex.Message));
            }
        }).RequireAuthorization(RbacPolicies.IsAdmin)
          .WithSummary("Modifier un employé (6 onglets)")
          .WithDescription("Met à jour toutes les informations de l'agent : identité, coordonnées, affectation, paie, banque et accès système.");

        // PATCH /v1/employees/{id}/status
        employees.MapPatch("/{id:long}/status", async (HttpContext http, [FromServices] NpgsqlDataSource db, [FromServices] IAuditService audit, long id, [FromBody] string status) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var rows = await conn.ExecuteAsync("UPDATE hr.employee SET status = @status WHERE id = @id", new { id, status });
            if (rows == 0) return Results.NotFound();
            await audit.LogAsync(new AuditLog { 
                UserId = http.User.Sub(), 
                Action = "STATUS_CHANGE", 
                EntityName = "Employee", 
                EntityId = id.ToString(), 
                NewValues = JsonSerializer.Serialize(new { Status = status }) 
            });
            return Results.NoContent();
        }).RequireAuthorization(RbacPolicies.IsAdmin)
          .WithSummary("Changer le statut")
          .WithDescription("Active, suspend ou désactive un agent.");

        // GET /v1/employees/{id}/fiche-signaletique/pdf
        employees.MapGet("/{id:long}/fiche-signaletique/pdf", async (
            [FromServices] NpgsqlDataSource db,
            [FromServices] FicheSignaletiqueService pdfService,
            [FromServices] MinioStorage minio,
            long id) =>
        {
            try
            {
                var emp = await GetEmployeeDetailInternalAsync(db, id);
                if (emp == null) return Results.NotFound();
                var pdf = await pdfService.GeneratePdfAsync(emp, minio);
                return Results.File(pdf, "application/pdf", $"fiche_{emp.Matricule}.pdf");
            }
            catch (Exception ex)
            {
                return Results.Problem(detail: ex.ToString(), title: "Erreur génération fiche signalétique");
            }
        }).WithSummary("Télécharger la fiche signalétique (PDF)")
          .WithDescription("Génère la fiche agent au format PDF officiel SEEG.");

        // POST /v1/employees/{id}/assignment
        employees.MapPost("/{id:long}/assignment", async (HttpContext http, [FromServices] NpgsqlDataSource db, [FromServices] IAuditService audit, long id, [FromBody] UpdateAssignmentRequest req) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            await using var tx = await conn.BeginTransactionAsync();
            try {
                DateTime effectiveFromDt = req.EffectiveFrom.ToDateTime(TimeOnly.MinValue);
                await conn.ExecuteAsync("UPDATE hr.assignment SET effective_period = daterange(lower(effective_period), @EffectiveFrom::date) WHERE employee_id = @id AND upper_inf(effective_period)", new { id, EffectiveFrom = effectiveFromDt }, tx);
                await conn.ExecuteAsync("INSERT INTO hr.assignment (employee_id, work_unit_id, csp_code, cat_conv_id, echelon, base_salary, fte_ratio, effective_period) VALUES (@id, @WorkUnitId, @College, @CatConvId, @Echelon, @BaseSalary, @FteRatio, daterange(@EffectiveFrom::date, NULL::date))", new { id, req.WorkUnitId, req.College, req.CatConvId, req.Echelon, req.BaseSalary, req.FteRatio, EffectiveFrom = effectiveFromDt }, tx);
                await audit.LogAsync(new AuditLog { UserId = http.User.Sub(), Action = "ASSIGN", EntityName = "Employee", EntityId = id.ToString() });
                await tx.CommitAsync();
                return Results.NoContent();
            } catch (Exception ex) { await tx.RollbackAsync(); return Results.BadRequest(new ApiError("error", ex.Message)); }
        }).RequireAuthorization(RbacPolicies.IsAdmin)
          .WithSummary("Nouvelle affectation")
          .WithDescription("Gère les mutations et changements de poste.");

        // ──────────────────────────────────────────────────────────────
        // Photo de profil (upload/download image dans MinIO)
        // ──────────────────────────────────────────────────────────────

        // POST /v1/employees/{id}/photo — Uploader la photo de profil
        employees.MapPost("/{id:long}/photo", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromServices] MinioStorage minio,
            long id) =>
        {
            var form = await http.Request.ReadFormAsync();
            var file = form.Files.GetFile("photo");
            if (file == null || file.Length == 0)
                return Results.BadRequest(new ApiError("no_file", "Aucune photo fournie. Envoyez un fichier dans le champ 'photo'."));

            // Validation du type (images uniquement)
            var allowedTypes = new[] { "image/jpeg", "image/png", "image/webp", "image/gif" };
            if (!allowedTypes.Contains(file.ContentType.ToLower()))
                return Results.BadRequest(new ApiError("invalid_type", "Format non supporté. Utilisez JPEG, PNG, WebP ou GIF."));

            // Validation de la taille (max 5 Mo)
            if (file.Length > 5 * 1024 * 1024)
                return Results.BadRequest(new ApiError("too_large", "La photo ne doit pas dépasser 5 Mo."));

            await using var conn = await db.OpenConnectionAsync();
            var exists = await conn.ExecuteScalarAsync<bool>("SELECT EXISTS(SELECT 1 FROM hr.employee WHERE id = @id)", new { id });
            if (!exists) return Results.NotFound(new ApiError("not_found", "Employé introuvable."));

            // Upload vers MinIO
            var ext = Path.GetExtension(file.FileName)?.ToLower() ?? ".jpg";
            var objectKey = $"photos/employees/{id}{ext}";

            using var stream = file.OpenReadStream();
            await minio.PutAsync(minio.Bucket, objectKey, stream, file.ContentType);

            // Sauvegarder la référence en base
            await conn.ExecuteAsync(
                "UPDATE hr.person SET profile_picture_url = @key WHERE id = @id",
                new { id, key = objectKey });

            await audit.LogAsync(new AuditLog {
                UserId = http.User.Sub(),
                Action = "UPLOAD_PHOTO",
                EntityName = "Employee",
                EntityId = id.ToString(),
                NewValues = $"Photo uploadée: {objectKey} ({file.Length} bytes)"
            });

            return Results.Ok(new { objectKey, size = file.Length });
        }).RequireAuthorization(RbacPolicies.IsAdmin)
          .DisableAntiforgery()
          .Accepts<IFormFile>("multipart/form-data")
          .WithTags("Admin SIRH | Gestion des Employés")
          .WithSummary("Uploader la photo de profil")
          .WithDescription("Upload une image (JPEG, PNG, WebP, GIF, max 5 Mo) comme photo de profil de l'employé.");

        // GET /v1/employees/{id}/photo — Télécharger la photo de profil
        employees.MapGet("/{id:long}/photo", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromServices] MinioStorage minio,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var photoKey = await conn.QueryFirstOrDefaultAsync<string>(
                "SELECT profile_picture_url FROM hr.person WHERE id = @id", new { id });

            if (string.IsNullOrEmpty(photoKey))
                return Results.NotFound(new ApiError("no_photo", "Aucune photo de profil enregistrée."));

            var ms = await minio.GetStreamAsync(minio.Bucket, photoKey);
            if (ms == null || ms.Length == 0)
                return Results.NotFound(new ApiError("storage_error", "Photo introuvable dans le stockage."));

            var contentType = photoKey.EndsWith(".png") ? "image/png" 
                            : photoKey.EndsWith(".webp") ? "image/webp"
                            : photoKey.EndsWith(".gif") ? "image/gif"
                            : "image/jpeg";

            return Results.File(ms, contentType, Path.GetFileName(photoKey));
        }).WithTags("Admin SIRH | Gestion des Employés")
          .Produces(200, contentType: "image/jpeg")
          .Produces<ApiError>(404)
          .WithSummary("Télécharger la photo de profil")
          .WithDescription("Récupère l'image de profil de l'employé depuis le stockage MinIO.");

        // ══════════════════════════════════════════════════════════════
        // SIRH — Intégration d'un nouvel employé créé par le RH
        // ══════════════════════════════════════════════════════════════
        var sirh = v1.MapGroup("/sirh")
                     .WithTags("Admin SIRH | Intégration Employé")
                     .WithGroupName("sirh")
                     .RequireAuthorization(RbacPolicies.IsAdmin);

        // GET /v1/sirh/matricule/generate
        sirh.MapGet("/matricule/generate", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            // Génère un matricule numérique 4 chiffres max non existant en BD
            for (int attempt = 0; attempt < 1000; attempt++)
            {
                var candidate = Random.Shared.Next(1, 10000).ToString("D4");
                var taken = await conn.ExecuteScalarAsync<bool>(
                    "SELECT EXISTS(SELECT 1 FROM hr.employee WHERE matricule = @m)", new { m = candidate });
                if (!taken) return Results.Ok(new { matricule = candidate });
            }
            return Results.Problem("Impossible de générer un matricule unique. La plage 0001-9999 est saturée.", statusCode: 500);
        })
        .WithSummary("Générer un matricule unique")
        .WithDescription("Génère un matricule numérique à 4 chiffres (ex: '0042') non encore utilisé en base de données.");

        // GET /v1/sirh/employees/pending
        sirh.MapGet("/employees/pending", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var pending = await conn.QueryAsync<PendingIntegrationDto>(@"
                SELECT e.id, p.family_name as Nom, p.first_name as Prenom, p.email, 
                       e.status, e.contract_type as ContractType, e.first_hire_date as HireDate, e.matricule as TempMatricule
                FROM hr.employee e
                JOIN hr.person p ON p.id = e.id
                WHERE e.status = 'inactive'
                ORDER BY e.first_hire_date DESC");
            return Results.Ok(pending);
        })
        .WithSummary("Lister les employés en attente d'intégration")
        .WithDescription("Retourne tous les employés ayant le statut 'inactive' (créés par le RH mais non encore activés par le SIRH).");

        // POST /v1/sirh/employees/{id}/integrate
        sirh.MapPost("/employees/{id:long}/integrate", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromServices] INotificationService notifications,
            long id,
            [FromBody] IntegrateEmployeeRequest req) =>
        {
            var adminId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();

            // 1. Vérifier que l'employé existe et est bien en attente d'intégration
            var emp = await conn.QueryFirstOrDefaultAsync(@"
                SELECT e.id, e.status, e.matricule, p.email, p.family_name, p.first_name
                FROM hr.employee e
                JOIN hr.person p ON p.id = e.id
                WHERE e.id = @id", new { id });

            if (emp == null) return Results.NotFound(new ApiError("not_found", "Employé introuvable."));

            string currentStatus = emp.status?.ToString() ?? "";
            if (currentStatus == "active")
                return Results.Conflict(new ApiError("already_active", "Cet employé est déjà intégré et actif."));

            // 2. Vérifier que le matricule n'est pas déjà pris
            var matriculeTaken = await conn.ExecuteScalarAsync<bool>(
                "SELECT EXISTS(SELECT 1 FROM hr.employee WHERE matricule = @Matricule AND id != @id)",
                new { req.Matricule, id });
            if (matriculeTaken)
                return Results.Conflict(new ApiError("matricule_taken", $"Le matricule '{req.Matricule}' est déjà attribué."));

            await using var tx = await conn.BeginTransactionAsync();
            try
            {
                // 2b. Valider et assigner l'email SEEG
                if (!string.IsNullOrWhiteSpace(req.Email))
                {
                    if (!System.Text.RegularExpressions.Regex.IsMatch(req.Email, @"^[a-zA-Z0-9._%+-]+@seeg-gabon\.com$"))
                        return Results.UnprocessableEntity(new ApiError("invalid_email", "L'email SEEG doit être au format xxxx@seeg-gabon.com."));

                    var emailTaken = await conn.ExecuteScalarAsync<bool>(
                        "SELECT EXISTS(SELECT 1 FROM hr.person WHERE email = @Email AND id != @id)", new { Email = req.Email, id }, tx);
                    if (emailTaken)
                        return Results.Conflict(new ApiError("email_taken", $"L'email '{req.Email}' est déjà attribué à un autre employé."));

                    await conn.ExecuteAsync("UPDATE hr.person SET email = @Email WHERE id = @id", new { Email = req.Email, id }, tx);
                }

                // 3. Assigner matricule et statut
                string newStatus = req.Status?.ToLower() switch {
                    "actif" or "active" => "active",
                    "inactif" or "inactive" => "inactive",
                    _ => "active"
                };

                await conn.ExecuteAsync(@"
                    UPDATE hr.employee SET matricule = @Matricule, status = @Status WHERE id = @id",
                    new { req.Matricule, Status = newStatus, id }, tx);

                // 4. Créer ou mettre à jour le compte système avec le rôle
                string tempPassword = Guid.NewGuid().ToString("N")[..10];
                string hash = BCrypt.Net.BCrypt.HashPassword(tempPassword, 12);

                var accountExists = await conn.ExecuteScalarAsync<bool>(
                    "SELECT EXISTS(SELECT 1 FROM core.user_account WHERE id = @id)", new { id }, tx);

                var normalizedRole = RoleCodes.Normalize(req.Role);

                if (accountExists)
                {
                    await conn.ExecuteAsync(@"
                        UPDATE core.user_account SET username = @Matricule, role = @Role WHERE id = @id",
                        new { req.Matricule, Role = normalizedRole, id }, tx);
                }
                else
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO core.user_account (id, username, password_hash, role)
                        VALUES (@id, @Matricule, @Hash, @Role)",
                        new { id, req.Matricule, Hash = hash, Role = normalizedRole }, tx);
                }

                await audit.LogAsync(new AuditLog {
                    UserId = adminId,
                    Action = "INTEGRATE",
                    EntityName = "Employee",
                    EntityId = id.ToString(),
                    NewValues = JsonSerializer.Serialize(new { req.Matricule, req.Role, Status = newStatus })
                });

                await tx.CommitAsync();

                // 5. Envoyer l'email de bienvenue UNIQUEMENT si on active l'employé
                if (newStatus == "active")
                {
                    string email = emp.email?.ToString() ?? "";
                    string fullName = $"{emp.first_name} {emp.family_name}";
                    _ = Task.Run(async () => {
                        try {
                            await notifications.NotifyUserAsync(
                                userId: email,
                                title: "Bienvenue sur SEEG ONE HCM",
                                message: $"Votre compte est maintenant actif. Matricule: {req.Matricule}",
                                sendEmail: !string.IsNullOrEmpty(email),
                                emailAddress: email,
                                emailSubject: "Vos identifiants de connexion — SEEG ONE HCM",
                                emailBody: $"<h1>Bienvenue {fullName}</h1><p>Votre compte SEEG ONE HCM est désormais actif.</p><p><strong>Matricule :</strong> {req.Matricule}</p><p><strong>Mot de passe temporaire :</strong> {tempPassword}</p><p>Veuillez vous connecter et modifier votre mot de passe dès que possible.</p>"
                            );
                        } catch (Exception ex) {
                            Console.WriteLine($"[Warning] Failed to send welcome email: {ex.Message}");
                        }
                    });
                }

                return Results.Ok(new {
                    id,
                    matricule = req.Matricule,
                    role = normalizedRole,
                    email = req.Email,
                    status = newStatus,
                    tempPassword = tempPassword,
                    message = newStatus == "active" ? "Employé intégré et activé. Email de bienvenue envoyé." : "Employé intégré (statut inactif)."
                });
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync();
                return Results.Problem(title: "Erreur lors de l'intégration", detail: ex.Message, statusCode: 500);
            }
        })
        .WithSummary("Intégrer un nouvel employé (SIRH)")
        .WithDescription("Assigne le matricule, le rôle et active l'employé créé par le RH. L'email de bienvenue est envoyé uniquement lorsque le statut devient 'active'.");
    }

    /// <summary>Public wrapper for cross-endpoint access (e.g. RH fiche signalétique).</summary>
    public static Task<UserDetailDto?> GetEmployeeDetailPublicAsync(NpgsqlDataSource db, long id)
        => GetEmployeeDetailInternalAsync(db, id);

    internal static async Task<UserDetailDto?> GetEmployeeDetailInternalAsync(NpgsqlDataSource db, long id)
    {
        const string sql = @"
            SELECT e.id, e.matricule, p.family_name AS Nom, p.first_name AS Prenom, p.birth_date AS DateNaissance,
                   p.birth_place AS LieuNaissance, p.gender AS Genre, p.nationality AS Nationalite, 
                   p.marital_status AS SituationMatrimoniale,
                   e.nb_dependents_child AS NbEnfants, p.emergency_contact AS ContactUrgence, p.profile_picture_url AS PhotoProfileUrl,
                   -- Coordonnées
                   p.email, p.personal_email AS EmailPersonnel, p.phone AS Telephone, p.phone_landline AS TelephoneFixe,
                   p.address_line1 AS Adresse, p.city AS Ville,
                   -- Infos professionnelles
                   a.work_unit_id AS AgenceId, a.cat_conv_id AS CategorieId, a.manager_id AS ManagerId,
                   wu.direction_code AS DirectionCode, j.label_fr AS Poste,
                   lower(a.effective_period) AS DateEmbauche,
                   e.contract_type AS TypeContrat, e.status AS Status, e.echelon AS Echelon,
                   cat.label_fr AS College,
                   -- Paie & Admin
                   a.base_salary AS SalaireBase, e.payment_mode AS ModePaiement,
                   p.cnss_number AS NumeroCNSS, e.cnss_employer AS NumeroCNSSEmployeur,
                   p.ifu_number AS NumeroIFU, p.cnamgs_number AS NumeroCNAMGS,
                   -- Bancaire
                   b.rib AS RIB, b.iban AS IBAN, b.bank_code AS Banque
            FROM hr.employee e
            JOIN hr.person p ON p.id = e.id
            LEFT JOIN LATERAL (
                SELECT * FROM hr.assignment a 
                WHERE a.employee_id = e.id AND upper_inf(a.effective_period)
                ORDER BY lower(a.effective_period) DESC LIMIT 1
            ) a ON TRUE
            LEFT JOIN core.collective_agreement_category cat ON cat.id = a.cat_conv_id
            LEFT JOIN core.work_unit wu ON wu.id = a.work_unit_id
            LEFT JOIN core.job j ON j.id = a.job_id
            LEFT JOIN hr.bank_account b ON b.employee_id = e.id AND b.is_primary
            WHERE e.id = @id";

        await using var conn = await db.OpenConnectionAsync();
        var r = await conn.QueryFirstOrDefaultAsync(sql, new { id });
        if (r == null) return null;

        string role = "EMPLOYE";
        try {
            role = await conn.QueryFirstOrDefaultAsync<string>("SELECT role FROM core.user_account WHERE id = @id", new { id }) ?? "EMPLOYE";
        } catch { /* Table may not exist */ }

        var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);

        T Get<T>(string key, T def = default!) {
            if (!d.TryGetValue(key, out var val) || val == null || val == DBNull.Value) return def;
            try {
                var t = typeof(T);
                if (t.IsGenericType && t.GetGenericTypeDefinition() == typeof(Nullable<>)) {
                    t = Nullable.GetUnderlyingType(t)!;
                }
                return (T)Convert.ChangeType(val, t);
            } catch { return def; }
        }

        // Résolution DirectionId depuis direction_code
        int? directionId = null;
        string? dirCode = Get<string>("directioncode");
        if (!string.IsNullOrEmpty(dirCode))
        {
            directionId = await conn.QueryFirstOrDefaultAsync<int?>(
                "SELECT id FROM core.work_unit WHERE code = @code LIMIT 1",
                new { code = dirCode });
        }

        try 
        {
            return new UserDetailDto(
                Get<long>("id"),
                Get<string>("matricule", ""),
                Get<string>("nom", ""),
                Get<string>("prenom", ""),
                ToDateOnly(d.GetValueOrDefault("datenaissance")) ?? DateOnly.MinValue,
                Get<string>("email", ""),
                Get<string>("poste", "N/A"),
                Convert.ToInt32(d.GetValueOrDefault("categorieid") ?? 0),
                Convert.ToInt32(d.GetValueOrDefault("agenceid") ?? 0),
                ToDateOnly(d.GetValueOrDefault("dateembauche")) ?? DateOnly.MinValue,
                Get<string>("typecontrat", "N/A"),
                Get<decimal>("salairebase"),
                Get<string>("modepaiement", "VIREMENT"),
                role,
                Get<string>("status", "active"),
                // Optionnels
                Get<string>("lieunaissance"),
                Get<string>("nationalite"),
                Get<string>("situationmatrimoniale"),
                Get<int>("nbenfants"),
                Get<string>("contacturgence"),
                Get<string>("photoprofileurl"),
                Get<string>("emailpersonnel"),
                Get<string>("telephone"),
                Get<string>("telephonefixe"),
                Get<string>("adresse"),
                Get<string>("ville"),
                directionId,
                d.TryGetValue("managerid", out var mid) && mid != null && mid != DBNull.Value ? Convert.ToInt64(mid) : (long?)null,
                Get<string>("numerocnss"),
                Get<string>("numerocnssemployeur"),
                Get<string>("numeroifu"),
                Get<string>("numerocnamgs"),
                Get<string>("status", "active"),
                Get<string>("rib"),
                Get<string>("iban"),
                Get<string>("banque"),
                Get<string>("genre") switch { "1" or "M" or "Homme" => "Homme", "2" or "F" or "Femme" => "Femme", _ => "Autre" },
                Get<string>("college"),
                Get<int?>("echelon")
            );
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[ERROR] Mapping UserDetailDto for ID {id} failed: {ex.Message}");
            throw;
        }
    }

    private static async Task<UpdateProfileRequest?> ReadUpdateProfileRequestAsync(HttpContext http)
    {
        if (http.Request.HasFormContentType)
        {
            var form = await http.Request.ReadFormAsync();
            
            string? GetFormStr(string key1, string key2) {
                var val = form[key1].ToString();
                if (string.IsNullOrEmpty(val)) val = form[key2].ToString();
                return string.IsNullOrEmpty(val) ? null : val;
            }
            
            int? GetFormInt(string key1, string key2) {
                var s = GetFormStr(key1, key2);
                return int.TryParse(s, out var val) ? val : null;
            }

            return new UpdateProfileRequest(
                Telephone: GetFormStr("telephone", "telephone"),
                Adresse: GetFormStr("adresse", "adresse"),
                Ville: GetFormStr("ville", "ville"),
                SituationMatrimoniale: GetFormStr("situation_matrimoniale", "situationMatrimoniale"),
                NbEnfants: GetFormInt("nb_enfants", "nbEnfants"),
                ContactUrgence: GetFormStr("contact_urgence", "contactUrgence"),
                Photo: form.Files.GetFile("photo")
            );
        }
        
        try {
            using var doc = await JsonDocument.ParseAsync(http.Request.Body);
            var root = doc.RootElement;
            
            string? GetStr(string snake, string camel) {
                if (root.TryGetProperty(snake, out var el) || root.TryGetProperty(camel, out el)) {
                    if (el.ValueKind == JsonValueKind.String) return el.GetString();
                    if (el.ValueKind == JsonValueKind.Number) return el.GetRawText();
                    if (el.ValueKind != JsonValueKind.Null) return el.ToString();
                }
                return null;
            }
            
            int? GetInt(string snake, string camel) {
                if (root.TryGetProperty(snake, out var el) || root.TryGetProperty(camel, out el)) {
                    if (el.ValueKind == JsonValueKind.Number) return el.GetInt32();
                    if (el.ValueKind == JsonValueKind.String && int.TryParse(el.GetString(), out var val)) return val;
                }
                return null;
            }

            return new UpdateProfileRequest(
                Telephone: GetStr("telephone", "telephone"),
                Adresse: GetStr("adresse", "adresse"),
                Ville: GetStr("ville", "ville"),
                SituationMatrimoniale: GetStr("situation_matrimoniale", "situationMatrimoniale"),
                NbEnfants: GetInt("nb_enfants", "nbEnfants"),
                ContactUrgence: GetStr("contact_urgence", "contactUrgence")
            );
        }
        catch {
            return null;
        }
    }
}
