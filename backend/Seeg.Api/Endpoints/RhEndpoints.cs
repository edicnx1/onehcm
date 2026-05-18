using System.Security.Claims;
using Dapper;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using Seeg.Api.Auth;
using Seeg.Api.Infrastructure;
using Seeg.Api.Services;
using Seeg.Api.Models;
using Seeg.Api.Features.Audit;
using Seeg.Api.Features.Notifications;
using Seeg.Api.Storage;

namespace Seeg.Api.Endpoints;

public static class RhEndpoints
{
    private static DateOnly? ToDateOnly(object? val) 
        => val is DateTime dt ? DateOnly.FromDateTime(dt) : val as DateOnly?;

    private static async Task<CreateRhEmployeeRequest?> ReadRhEmployeeRequestAsync(HttpContext http)
    {
        try 
        {
            if (http.Request.HasFormContentType)
            {
                var form = http.Request.Form;
                
                string GetFormStr(string k1, string k2, string def = "") {
                    var val = form[k1].ToString();
                    if (string.IsNullOrEmpty(val)) val = form[k2].ToString();
                    return string.IsNullOrEmpty(val) ? def : val;
                }
                
                int GetFormInt(string k1, string k2, int def = 0) {
                    var val = GetFormStr(k1, k2);
                    return int.TryParse(val, out var res) ? res : def;
                }

                long GetFormLong(string k1, string k2, long def = 0) {
                    var val = GetFormStr(k1, k2);
                    return long.TryParse(val, out var res) ? res : def;
                }

                decimal GetFormDec(string k1, string k2, decimal def = 0) {
                    var val = GetFormStr(k1, k2);
                    return decimal.TryParse(val, out var res) ? res : def;
                }

                DateOnly? GetFormDate(string k1, string k2) {
                    var val = GetFormStr(k1, k2);
                    return DateOnly.TryParse(val, out var res) ? res : null;
                }

                return new CreateRhEmployeeRequest(
                    Nom: GetFormStr("nom", "nom"),
                    Prenom: GetFormStr("prenom", "prenom", null!),
                    DateNaissance: GetFormDate("date_naissance", "dateNaissance"),
                    Poste: GetFormStr("poste", "poste"),
                    CategorieId: GetFormInt("categorie_id", "categorieId"),
                    AgenceId: GetFormInt("agence_id", "agenceId"),
                    DirectionId: GetFormLong("direction_id", "directionId"),
                    DateEmbauche: GetFormDate("date_embauche", "dateEmbauche") ?? DateOnly.FromDateTime(DateTime.Today),
                    TypeContrat: GetFormStr("type_contrat", "typeContrat", "CDD"),
                    SalaireBase: GetFormDec("salaire_base", "salaireBase"),
                    ModePaiement: GetFormStr("mode_paiement", "modePaiement", "ESPECES"),
                    LieuNaissance: GetFormStr("lieu_naissance", "lieuNaissance", null!),
                    Genre: GetFormStr("genre", "genre", "Autre"),
                    Nationalite: GetFormStr("nationalite", "nationalite", "GA"),
                    SituationMatrimoniale: GetFormStr("situation_matrimoniale", "situationMatrimoniale", "Célibataire"),
                    NbEnfants: GetFormInt("nb_enfants", "nbEnfants"),
                    EmailPersonnel: GetFormStr("email_personnel", "emailPersonnel"),
                    Telephone: GetFormStr("telephone", "telephone", null!),
                    TelephoneFixe: GetFormStr("telephone_fixe", "telephoneFixe", null!),
                    Adresse: GetFormStr("adresse", "adresse"),
                    Ville: GetFormStr("ville", "ville"),
                    ContactUrgence: GetFormStr("contact_urgence", "contactUrgence", null!),
                    ManagerId: GetFormLong("manager_id", "managerId"),
                    NumeroCNSS: GetFormStr("numero_cnss", "numeroCNSS", null!),
                    NumeroCNSSEmployeur: GetFormStr("numero_cnss_employeur", "numeroCNSSEmployeur"),
                    NumeroIFU: GetFormStr("numero_ifu", "numeroIFU", null!),
                    NumeroCNAMGS: GetFormStr("numero_cnamgs", "numeroCNAMGS", null!),
                    RIB: GetFormStr("rib", "rib", null!),
                    IBAN: GetFormStr("iban", "iban", null!),
                    Banque: GetFormStr("banque", "banque", null!),
                    PhotoProfileUrl: GetFormStr("photo_profile_url", "photoProfileUrl", null!),
                    Echelon: GetFormInt("echelon", "echelon")
                );
            }
            
            using var doc = await JsonDocument.ParseAsync(http.Request.Body);
            var root = doc.RootElement;
            
            string GetStr(string snake, string camel, string def = "") {
                if (root.TryGetProperty(snake, out var el) || root.TryGetProperty(camel, out el)) {
                    if (el.ValueKind == JsonValueKind.String) return el.GetString() ?? def;
                    if (el.ValueKind == JsonValueKind.Number) return el.GetRawText() ?? def;
                    if (el.ValueKind != JsonValueKind.Null) return el.ToString() ?? def;
                }
                return def;
            }
            
            int GetInt(string snake, string camel, int def = 0) {
                if (root.TryGetProperty(snake, out var el) || root.TryGetProperty(camel, out el)) {
                    if (el.ValueKind == JsonValueKind.Number) return el.GetInt32();
                    if (el.ValueKind == JsonValueKind.String && int.TryParse(el.GetString(), out var val)) return val;
                }
                return def;
            }
            
            long GetLong(string snake, string camel, long def = 0) {
                if (root.TryGetProperty(snake, out var el) || root.TryGetProperty(camel, out el)) {
                    if (el.ValueKind == JsonValueKind.Number) return el.GetInt64();
                    if (el.ValueKind == JsonValueKind.String && long.TryParse(el.GetString(), out var val)) return val;
                }
                return def;
            }

            decimal GetDec(string snake, string camel, decimal def = 0) {
                if (root.TryGetProperty(snake, out var el) || root.TryGetProperty(camel, out el)) {
                    if (el.ValueKind == JsonValueKind.Number) return el.GetDecimal();
                    if (el.ValueKind == JsonValueKind.String && decimal.TryParse(el.GetString(), out var val)) return val;
                }
                return def;
            }

            DateOnly? GetDate(string snake, string camel) {
                if (root.TryGetProperty(snake, out var el) || root.TryGetProperty(camel, out el)) {
                    if (el.ValueKind == JsonValueKind.String && DateOnly.TryParse(el.GetString(), out var val)) return val;
                }
                return null;
            }

            return new CreateRhEmployeeRequest(
                Nom: GetStr("nom", "nom"),
                Prenom: GetStr("prenom", "prenom", null!),
                DateNaissance: GetDate("date_naissance", "dateNaissance"),
                Poste: GetStr("poste", "poste"),
                CategorieId: GetInt("categorie_id", "categorieId"),
                AgenceId: GetInt("agence_id", "agenceId"),
                DirectionId: GetLong("direction_id", "directionId"),
                DateEmbauche: GetDate("date_embauche", "dateEmbauche") ?? DateOnly.FromDateTime(DateTime.Today),
                TypeContrat: GetStr("type_contrat", "typeContrat"),
                SalaireBase: GetDec("salaire_base", "salaireBase"),
                ModePaiement: GetStr("mode_paiement", "modePaiement"),
                LieuNaissance: GetStr("lieu_naissance", "lieuNaissance", null!),
                Genre: GetStr("genre", "genre", "Autre"),
                Nationalite: GetStr("nationalite", "nationalite", "GA"),
                SituationMatrimoniale: GetStr("situation_matrimoniale", "situationMatrimoniale", "Célibataire"),
                NbEnfants: GetInt("nb_enfants", "nbEnfants"),
                EmailPersonnel: GetStr("email_personnel", "emailPersonnel"),
                Telephone: GetStr("telephone", "telephone", null!),
                TelephoneFixe: GetStr("telephone_fixe", "telephoneFixe", null!),
                Adresse: GetStr("adresse", "adresse"),
                Ville: GetStr("ville", "ville"),
                ContactUrgence: GetStr("contact_urgence", "contactUrgence", null!),
                ManagerId: GetLong("manager_id", "managerId"),
                NumeroCNSS: GetStr("numero_cnss", "numeroCNSS", null!),
                NumeroCNSSEmployeur: GetStr("numero_cnss_employeur", "numeroCNSSEmployeur"),
                NumeroIFU: GetStr("numero_ifu", "numeroIFU", null!),
                NumeroCNAMGS: GetStr("numero_cnamgs", "numeroCNAMGS", null!),
                RIB: GetStr("rib", "rib", null!),
                IBAN: GetStr("iban", "iban", null!),
                Banque: GetStr("banque", "banque", null!),
                PhotoProfileUrl: GetStr("photo_profile_url", "photoProfileUrl", null!),
                Echelon: GetInt("echelon", "echelon")
            );
        }
        catch (JsonException)
        {
            return null;
        }
        catch (Exception)
        {
            return null;
        }
    }

    private static async Task<RhRejectRequest?> ReadRhRejectRequestAsync(HttpContext http)
    {
        if (http.Request.HasFormContentType)
        {
            return new RhRejectRequest(Motif: http.Request.Form["motif"].ToString() ?? "");
        }
        return await http.Request.ReadFromJsonAsync<RhRejectRequest>();
    }

    private static async Task<SetLeaveBalanceRequest?> ReadSetLeaveBalanceRequestAsync(HttpContext http)
    {
        if (http.Request.HasFormContentType)
        {
            var form = http.Request.Form;
            return new SetLeaveBalanceRequest(
                Year: int.TryParse(form["year"], out var y) ? y : DateTime.UtcNow.Year,
                AccruedDays: decimal.TryParse(form["accruedDays"], out var ad) ? ad : 0,
                LeaveType: form["leaveType"].ToString() ?? "CP"
            );
        }
        return await http.Request.ReadFromJsonAsync<SetLeaveBalanceRequest>();
    }

    private static async Task<CorrectOvertimeRequest?> ReadCorrectOvertimeRequestAsync(HttpContext http)
    {
        if (http.Request.HasFormContentType)
        {
            var form = http.Request.Form;
            return new CorrectOvertimeRequest(
                HeuresSignalees: decimal.TryParse(form["heuresSignalees"], out var hs) ? hs : 0,
                HeuresCorrigees: decimal.TryParse(form["heuresCorrigees"], out var hc) ? hc : 0,
                Motif: form["motif"].ToString()
            );
        }
        return await http.Request.ReadFromJsonAsync<CorrectOvertimeRequest>();
    }

    public static void Map(RouteGroupBuilder v1)
    {
        // Migration temporaire pour ajouter les colonnes de correction HS si besoin
        v1.MapPost("/rh/init-db", async ([FromServices] NpgsqlDataSource db) => {
            await using var conn = await db.OpenConnectionAsync();
            await conn.ExecuteAsync(@"
                ALTER TABLE time_.overtime ADD COLUMN IF NOT EXISTS heures_signalees decimal;
                ALTER TABLE time_.overtime ADD COLUMN IF NOT EXISTS heures_corrigees decimal;
            ");
            return Results.Ok(new { message = "Base de données initialisée pour les corrections RH." });
        }).ExcludeFromDescription();

        var rh = v1.MapGroup("/rh")
                   .WithTags("Correspondant RH | Module RH")
                   .WithGroupName("core-rh")
                   .RequireAuthorization(RbacPolicies.IsRh);

        MapEmployees(rh);
        MapOvertime(rh);
        MapLeaves(rh);
        MapBalances(rh);
    }

    private static void MapEmployees(RouteGroupBuilder rh)
    {
        var emp = rh.MapGroup("/employees");

        // POST /v1/rh/employees
        emp.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromServices] INotificationService notifications,
            [FromServices] IValidator<CreateRhEmployeeRequest> validator) =>
        {
            var req = await ReadRhEmployeeRequestAsync(http);
            if (req == null) return Results.BadRequest(new ApiError("invalid_request", "Impossible de lire la requête."));
            var rhId = http.User.Sub();
            
            // 1. Validation FluentValidation
            var valResult = await validator.ValidateAsync(req);
            if (!valResult.IsValid) return Results.ValidationProblem(valResult.ToDictionary(), statusCode: 422);

            await using var conn = await db.OpenConnectionAsync();

            // 2. Normalisation des données
            var ti = System.Globalization.CultureInfo.InvariantCulture.TextInfo;
            var nom = req.Nom.Trim().ToUpper();
            var prenom = string.IsNullOrWhiteSpace(req.Prenom) ? null : ti.ToTitleCase(req.Prenom.Trim().ToLower());
            var ville = req.Ville.Trim().ToUpper();
            var lieuNaissance = req.LieuNaissance?.Trim().ToUpper();
            var banque = req.Banque?.Trim().ToUpper();

            // 3. Vérifications strictes en base
            // Check Email Personnel
            var checkEmail = @"SELECT EXISTS(SELECT 1 FROM hr.person WHERE personal_email = @Email)";
            if (await conn.ExecuteScalarAsync<bool>(checkEmail, new { Email = req.EmailPersonnel }))
                return Results.Conflict(new ApiError("conflict", "L'email personnel est déjà utilisé."));

            // Check Direction
            var direction = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT code FROM core.work_unit WHERE id = @id AND (direction_code IS NULL OR code = direction_code)",
                new { id = req.DirectionId });
            if (direction == null)
                return Results.UnprocessableEntity(new ApiError("invalid_direction", "La direction spécifiée est invalide ou n'existe pas."));

            // Check Agence (Work Unit)
            var agence = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT id FROM core.work_unit WHERE id = @id",
                new { id = req.AgenceId });
            if (agence == null)
                return Results.UnprocessableEntity(new ApiError("invalid_agence", "L'unité de travail / agence spécifiée est invalide."));

            // Check Poste
            var job = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT id FROM core.job WHERE (label_fr ILIKE @poste OR code ILIKE @poste) LIMIT 1",
                new { poste = req.Poste });
            if (job == null) return Results.UnprocessableEntity(new ApiError("invalid_job", $"Le poste '{req.Poste}' n'est pas valide ou n'existe pas."));

            // Check Catégorie
            if (!await conn.ExecuteScalarAsync<bool>("SELECT EXISTS(SELECT 1 FROM core.collective_agreement_category WHERE id = @id)", new { id = req.CategorieId }))
                return Results.UnprocessableEntity(new ApiError("invalid_category", "La catégorie conventionnelle spécifiée est invalide."));

            // Check Type Contrat
            var validContrats = new[] { "CDI", "CDD", "STAGE", "APPRENTISSAGE", "PRESTATAIRE" };
            var normalizedContrat = req.TypeContrat.Trim().ToUpper();
            if (!validContrats.Contains(normalizedContrat))
                return Results.UnprocessableEntity(new ApiError("invalid_contract_type", 
                    $"Le type de contrat '{req.TypeContrat}' n'est pas valide. Valeurs autorisées : {string.Join(", ", validContrats)}"));

            // Check Mode Paiement
            var validModes = new[] { "VIREMENT", "CHEQUE", "ESPECES" };
            var normalizedMode = req.ModePaiement.Trim().ToUpper();
            if (!validModes.Contains(normalizedMode))
                return Results.UnprocessableEntity(new ApiError("invalid_payment_mode", 
                    $"Le mode de paiement '{req.ModePaiement}' n'est pas valide. Valeurs autorisées : {string.Join(", ", validModes)}"));

            // Check Manager Role (Chef de Secteur)
            var manager = await conn.QueryFirstOrDefaultAsync<string>(
                "SELECT role FROM core.user_account WHERE id = @id", new { id = req.ManagerId });
            if (manager == null) return Results.UnprocessableEntity(new ApiError("invalid_manager", "Le manager spécifié n'existe pas."));
            if (!RoleCodes.IsChefSecteur(manager))
                return Results.UnprocessableEntity(new ApiError("invalid_manager_role", "Le manager doit impérativement avoir le rôle 'Chef de Secteur'."));

            if (!PersonFieldNormalizer.TryNormalizeNationality(req.Nationalite, out var nationalite))
                return Results.UnprocessableEntity(new ApiError(
                    "invalid_nationality",
                    $"Le champ « nationalite » («{req.Nationalite}») n'est pas reconnu. " +
                    "Utilisez un code ISO à 2 lettres (ex: GA) ou un libellé du référentiel GET /v1/referentiels/nationalities (ex: Gabonaise → GA)."));

            var genreCode = PersonFieldNormalizer.NormalizeGender(req.Genre);
            if (genreCode is null && !string.Equals(req.Genre, "Autre", StringComparison.OrdinalIgnoreCase)
                && !string.IsNullOrWhiteSpace(req.Genre))
                return Results.UnprocessableEntity(new ApiError(
                    "invalid_gender",
                    "Genre invalide. Valeurs acceptées : Homme, Femme, Autre."));

            // 4. Insertion Transactionnelle
            await using var tx = await conn.BeginTransactionAsync();
            try
            {
                // 1. Identity
                var personId = await conn.ExecuteScalarAsync<long>(@"
                    INSERT INTO hr.person (
                        id, org_id, family_name, first_name, birth_date, birth_place, 
                        gender, nationality, personal_email, phone, phone_landline,
                        address_line1, city, cnss_number, cnamgs_number, ifu_number,
                        marital_status, emergency_contact, profile_picture_url
                    )
                    VALUES (
                        nextval('hr.person_id_seq'), 1, @nom, @prenom, @DateNaissance, @lieuNaissance, 
                        @Genre, @Nationalite, @EmailPersonnel, @Telephone, @TelephoneFixe,
                        @Adresse, @ville, @NumeroCNSS, @NumeroCNAMGS, @NumeroIFU,
                        @MaritalStatus, @EmergencyContact, @PhotoProfileUrl
                    )
                    RETURNING id",
                    new { 
                        nom, prenom, DateNaissance = req.DateNaissance?.ToDateTime(TimeOnly.MinValue), lieuNaissance,
                        Genre = genreCode, Nationalite = nationalite, req.EmailPersonnel, 
                        Telephone = req.Telephone?.ToString(), 
                        TelephoneFixe = req.TelephoneFixe?.ToString(), 
                        req.Adresse, ville,
                        req.NumeroCNSS, req.NumeroCNAMGS, req.NumeroIFU,
                        MaritalStatus = req.SituationMatrimoniale, 
                        EmergencyContact = req.ContactUrgence?.ToString(), 
                        req.PhotoProfileUrl
                    }, tx);

                // 3. Employee
                await conn.ExecuteAsync(@"
                    INSERT INTO hr.employee (id, org_id, matricule, contract_type, first_hire_date, seniority_date, status, nb_dependents_child, cnss_employer, payment_mode, echelon) 
                    VALUES (@Id, 1, @Matricule, @TypeContrat, @HireDate, @HireDate, 'inactive', @NbEnfants, @CnssEmployeur, @ModePaiement, @Echelon)", 
                    new { 
                        Id = personId, Matricule = $"TMP_{personId}", TypeContrat = normalizedContrat, HireDate = req.DateEmbauche.ToDateTime(TimeOnly.MinValue),
                        req.NbEnfants, CnssEmployeur = req.NumeroCNSSEmployeur, ModePaiement = normalizedMode, req.Echelon
                    }, tx);

                // 4. Assignment
                await conn.ExecuteAsync(@"
                    INSERT INTO hr.assignment (employee_id, job_id, work_unit_id, manager_id, csp_code, cat_conv_id, echelon, base_salary, fte_ratio, effective_period)
                    VALUES (@Id, @JobId, @AgenceId, @ManagerId, 'E', @CategorieId, @Echelon, @SalaireBase, 1.0, daterange(@From::date, NULL))",
                    new { Id = personId, JobId = (long)job.id, req.AgenceId, req.ManagerId, req.CategorieId, req.Echelon, req.SalaireBase, From = req.DateEmbauche.ToDateTime(TimeOnly.MinValue) }, tx);

                // Align agence's direction_code with Direction
                await conn.ExecuteAsync(
                    "UPDATE core.work_unit SET direction_code = @dirCode WHERE id = @agenceId",
                    new { dirCode = (string)direction!.code, agenceId = req.AgenceId }, tx);

                // 5. Bank
                if (!string.IsNullOrEmpty(req.RIB) || !string.IsNullOrEmpty(req.IBAN))
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO hr.bank_account (employee_id, bank_code, bank_name, rib, iban, holder_name, is_primary) 
                        VALUES (@Id, @banque, @banque, @RIB, @IBAN, @Holder, true)", 
                        new { Id = personId, banque, req.RIB, req.IBAN, Holder = $"{nom} {prenom}" }, tx);
                }

                await audit.LogAsync(new AuditLog {
                    UserId = rhId, Action = "CREATE_RH", EntityName = "Employee", EntityId = personId.ToString(),
                    NewValues = JsonSerializer.Serialize(new { nom, prenom, Status = "inactive" })
                });

                await tx.CommitAsync();

                // Notification asynchrone
                _ = Task.Run(async () => {
                    try {
                        using var innerConn = await db.OpenConnectionAsync();
                        var sirhUsers = await innerConn.QueryAsync<long>(
                            "SELECT id FROM core.user_account WHERE role IN ('ADMIN_SIRH') LIMIT 10");
                        foreach (var adminId in sirhUsers)
                        {
                            await notifications.CreateSystemNotificationAsync(
                                adminId.ToString(),
                                "Nouvel employé à intégrer",
                                $"Le RH a créé un nouvel employé ({prenom} {nom}). Veuillez générer son matricule et l'activer.",
                                NotificationType.Info);
                        }
                    } catch { /* Ignorer les erreurs de notification en arrière-plan */ }
                });

                return Results.Created($"/v1/rh/employees/{personId}", new { id = personId, status = "inactive" });
            }
            catch (PostgresException pgEx)
            {
                await tx.RollbackAsync();
                if (DatabaseExceptionMapper.ToApiError(pgEx) is { } mapped)
                    return Results.UnprocessableEntity(mapped);
                return Results.Problem(
                    title: "Erreur base de données",
                    detail: pgEx.MessageText,
                    statusCode: 500);
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync();
                return Results.Problem(title: "Erreur création", detail: ex.Message, statusCode: 500);
            }
        }).Accepts<CreateRhEmployeeRequest>("application/json", "multipart/form-data")
          .WithSummary("Créer un employé (RH)")
          .WithDescription("Initialise la fiche métier de l'agent (status inactif). Supporte JSON ou multipart/form-data.");

        // PUT /v1/rh/employees/{id}
        emp.MapPut("/{id:long}", async (
            long id,
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromServices] IValidator<CreateRhEmployeeRequest> validator) =>
        {
            var req = await ReadRhEmployeeRequestAsync(http);
            if (req == null) return Results.BadRequest(new ApiError("invalid_request", "Impossible de lire la requête."));
            var rhId = http.User.Sub();
            var valResult = await validator.ValidateAsync(req);
            if (!valResult.IsValid) return Results.ValidationProblem(valResult.ToDictionary(), statusCode: 422);

            await using var conn = await db.OpenConnectionAsync();
            if (!await conn.ExecuteScalarAsync<bool>("SELECT EXISTS(SELECT 1 FROM hr.employee WHERE id = @id)", new { id }))
                return Results.NotFound(new ApiError("not_found", "Employé introuvable."));

            // Check Email Personnel conflict (excluding self)
            if (!string.IsNullOrWhiteSpace(req.EmailPersonnel)) {
                var emailConflict = await conn.ExecuteScalarAsync<bool>(
                    "SELECT EXISTS(SELECT 1 FROM hr.person WHERE personal_email = @Email AND id != @id)", 
                    new { Email = req.EmailPersonnel, id });
                if (emailConflict) return Results.Conflict(new ApiError("conflict", "L'email personnel est déjà utilisé par un autre agent."));
            }

            // Re-utilisation des vérifications métiers (Direction, Agence, Poste, etc.)
            // [Copie de la logique de validation métier du POST pour garantir la cohérence]
            var ti = System.Globalization.CultureInfo.InvariantCulture.TextInfo;
            var nom = req.Nom.Trim().ToUpper();
            var prenom = string.IsNullOrWhiteSpace(req.Prenom) ? null : ti.ToTitleCase(req.Prenom.Trim().ToLower());
            var ville = req.Ville.Trim().ToUpper();
            var lieuNaissance = req.LieuNaissance?.Trim().ToUpper();
            var banque = req.Banque?.Trim().ToUpper();

            // Check Direction & Agence
            var direction = await conn.QueryFirstOrDefaultAsync<dynamic>("SELECT code FROM core.work_unit WHERE id = @id", new { id = req.DirectionId });
            var agence = await conn.QueryFirstOrDefaultAsync<dynamic>("SELECT id FROM core.work_unit WHERE id = @id", new { id = req.AgenceId });
            if (direction == null || agence == null)
                return Results.UnprocessableEntity(new ApiError("invalid_structure", "La direction ou l'agence est invalide."));

            // Check Job
            var job = await conn.QueryFirstOrDefaultAsync<dynamic>("SELECT id FROM core.job WHERE (label_fr ILIKE @poste OR code ILIKE @poste) LIMIT 1", new { poste = req.Poste });
            if (job == null) return Results.UnprocessableEntity(new ApiError("invalid_job", "Poste invalide."));

            PersonFieldNormalizer.TryNormalizeNationality(req.Nationalite, out var nationalite);
            var genreCode = PersonFieldNormalizer.NormalizeGender(req.Genre);

            await using var tx = await conn.BeginTransactionAsync();
            try {
                // Update Person
                await conn.ExecuteAsync(@"
                    UPDATE hr.person SET 
                        family_name = @nom, first_name = @prenom, birth_date = @DateNaissance, birth_place = @lieuNaissance,
                        gender = @Genre, nationality = @Nationalite, personal_email = @EmailPersonnel, phone = @Telephone, 
                        phone_landline = @TelephoneFixe, address_line1 = @Adresse, city = @ville, cnss_number = @NumeroCNSS, 
                        cnamgs_number = @NumeroCNAMGS, ifu_number = @NumeroIFU, marital_status = @MaritalStatus, 
                        emergency_contact = @EmergencyContact, profile_picture_url = @PhotoProfileUrl
                    WHERE id = @id",
                    new { id, nom, prenom, DateNaissance = req.DateNaissance?.ToDateTime(TimeOnly.MinValue), lieuNaissance,
                        Genre = genreCode, Nationalite = nationalite, req.EmailPersonnel, 
                        Telephone = req.Telephone?.ToString(), TelephoneFixe = req.TelephoneFixe?.ToString(), 
                        req.Adresse, ville, req.NumeroCNSS, req.NumeroCNAMGS, req.NumeroIFU,
                        MaritalStatus = req.SituationMatrimoniale, EmergencyContact = req.ContactUrgence?.ToString(), 
                        req.PhotoProfileUrl }, tx);

                // Update Employee
                await conn.ExecuteAsync(@"
                    UPDATE hr.employee SET 
                        contract_type = @TypeContrat, first_hire_date = @HireDate, 
                        nb_dependents_child = @NbEnfants, cnss_employer = @CnssEmployeur, payment_mode = @ModePaiement,
                        echelon = @Echelon
                    WHERE id = @id",
                    new { id, TypeContrat = req.TypeContrat?.ToUpper() ?? "CDD", HireDate = req.DateEmbauche.ToDateTime(TimeOnly.MinValue),
                        req.NbEnfants, CnssEmployeur = req.NumeroCNSSEmployeur, ModePaiement = req.ModePaiement?.ToUpper() ?? "ESPECES", req.Echelon }, tx);

                // Update Assignment (On met à jour l'assignation courante)
                await conn.ExecuteAsync(@"
                    UPDATE hr.assignment SET job_id = @JobId, work_unit_id = @AgenceId, manager_id = @ManagerId, 
                                           cat_conv_id = @CategorieId, echelon = @Echelon, base_salary = @SalaireBase
                    WHERE employee_id = @id AND upper_inf(effective_period)",
                    new { id, JobId = Convert.ToInt64(job.id), req.AgenceId, req.ManagerId, req.CategorieId, req.Echelon, req.SalaireBase }, tx);

                // Align agence's direction_code with Direction
                await conn.ExecuteAsync(
                    "UPDATE core.work_unit SET direction_code = @dirCode WHERE id = @agenceId",
                    new { dirCode = (string)direction!.code, agenceId = req.AgenceId }, tx);

                // Update Bank
                if (!string.IsNullOrEmpty(req.RIB) || !string.IsNullOrEmpty(req.IBAN)) {
                    var bankExists = await conn.ExecuteScalarAsync<bool>(
                        "SELECT EXISTS(SELECT 1 FROM hr.bank_account WHERE employee_id = @id AND is_primary = true)", new { id }, tx);
                    
                    if (bankExists) {
                        await conn.ExecuteAsync(@"
                            UPDATE hr.bank_account SET bank_code = @banque, bank_name = @banque, rib = @RIB, iban = @IBAN, holder_name = @Holder
                            WHERE employee_id = @id AND is_primary = true", 
                            new { id, banque, req.RIB, req.IBAN, Holder = $"{nom} {prenom}" }, tx);
                    } else {
                        await conn.ExecuteAsync(@"
                            INSERT INTO hr.bank_account (employee_id, bank_code, bank_name, rib, iban, holder_name, is_primary) 
                            VALUES (@id, @banque, @banque, @RIB, @IBAN, @Holder, true)", 
                            new { id, banque, req.RIB, req.IBAN, Holder = $"{nom} {prenom}" }, tx);
                    }
                }

                await audit.LogAsync(new AuditLog { UserId = rhId, Action = "UPDATE_RH", EntityName = "Employee", EntityId = id.ToString() });
                await tx.CommitAsync();
                return Results.Ok(new { message = "Employé mis à jour avec succès." });
            } catch (Exception ex) {
                await tx.RollbackAsync();
                return Results.Problem(detail: $"Erreur lors de la mise à jour : {ex.Message} (Type: {ex.GetType().Name})", statusCode: 500);
            }
        }).Accepts<CreateRhEmployeeRequest>("application/json", "multipart/form-data")
          .WithSummary("Modifier un employé (RH)")
          .WithDescription("Met à jour les informations d'un agent. Supporte JSON ou multipart/form-data.");

        // GET /v1/rh/employees
        emp.MapGet("/", async (HttpContext http, [FromKeyedServices("ro")] NpgsqlDataSource db, 
            [FromQuery] int page = 1, [FromQuery] int page_size = 50,
            [FromQuery] string? search = null, [FromQuery] string? status = null, [FromQuery] string? contrat = null) =>
        {
            var rhId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();

            var rhUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @rhId AND upper_inf(effective_period) LIMIT 1", new { rhId });

            var filters = new List<string>();
            if (rhUnitId.HasValue) filters.Add("a.work_unit_id = @rhUnitId");
            if (!string.IsNullOrWhiteSpace(search)) filters.Add("(p.family_name ILIKE @search OR p.first_name ILIKE @search OR e.matricule ILIKE @search)");
            if (!string.IsNullOrWhiteSpace(status)) filters.Add("e.status = @statusFilter");
            if (!string.IsNullOrWhiteSpace(contrat)) filters.Add("e.contract_type = @contratFilter");

            string where = filters.Count > 0 ? "WHERE " + string.Join(" AND ", filters) : "";

            string sql = $@"
                WITH base AS (
                    SELECT e.id, e.matricule, p.family_name AS Nom, p.first_name AS Prenom, 
                           p.email, j.label_fr AS Poste, e.status AS Status, e.contract_type AS TypeContrat,
                           (SELECT id FROM core.work_unit WHERE code = wu.direction_code LIMIT 1) AS DirectionId
                    FROM hr.employee e
                    JOIN hr.person p ON p.id = e.id
                    LEFT JOIN LATERAL (
                        SELECT * FROM hr.assignment a 
                        WHERE a.employee_id = e.id AND upper_inf(a.effective_period)
                        ORDER BY lower(a.effective_period) DESC LIMIT 1
                    ) a ON TRUE
                    LEFT JOIN core.job j ON j.id = a.job_id
                    LEFT JOIN core.work_unit wu ON wu.id = a.work_unit_id
                    {where}
                )
                SELECT (SELECT count(*) FROM base) AS total, * FROM base
                ORDER BY Nom, Prenom LIMIT @lim OFFSET @off";

            var rows = (await conn.QueryAsync(sql, new { 
                rhUnitId, lim = page_size, off = (page - 1) * page_size,
                search = $"%{search}%", statusFilter = status?.ToLower(), contratFilter = contrat?.ToUpper()
            })).ToList();
            long total = rows.Count == 0 ? 0L : (long)rows[0].total;
            var items = rows.Select(r => new {
                r.id, r.matricule, r.nom, r.prenom, r.email, r.poste, r.status, r.typecontrat, r.directionid
            });
            return Results.Ok(new { total, page, page_size, items });
        }).WithSummary("Lister les employés (Région RH)")
          .WithDescription("Filtres optionnels : search (nom/prénom/matricule), status (active/inactive), contrat (CDI/CDD...).");

        // GET /v1/rh/employees/{id}
        emp.MapGet("/{id:long}", async (HttpContext http, [FromKeyedServices("ro")] NpgsqlDataSource db, long id) =>
        {
            var rhId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();

            // Vérifier que l'employé est dans la même région
            var rhUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @rhId AND upper_inf(effective_period) LIMIT 1", new { rhId });
            var empUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @id AND upper_inf(effective_period) LIMIT 1", new { id });
            if (rhUnitId.HasValue && empUnitId.HasValue && rhUnitId != empUnitId)
                return Results.Forbid();

            var r = await EmployeesEndpoints.GetEmployeeDetailPublicAsync(db, id);

            if (r == null) return Results.NotFound(new ApiError("not_found", "Employé introuvable."));

            return Results.Ok(r);
        }).WithSummary("Détail complet d'un employé (Région RH)")
          .WithDescription("Retourne toutes les informations d'un employé : identité, coordonnées, emploi, paie, banque.");

        // GET /v1/rh/employees/{id}/fiche-signaletique/pdf
        emp.MapGet("/{id:long}/fiche-signaletique/pdf", async (
            [FromServices] NpgsqlDataSource db,
            [FromServices] FicheSignaletiqueService pdfService,
            [FromServices] MinioStorage minio,
            long id) =>
        {
            try
            {
                var emp2 = await EmployeesEndpoints.GetEmployeeDetailPublicAsync(db, id);
                if (emp2 == null) return Results.NotFound(new ApiError("not_found", "Employé introuvable."));
                var pdf = await pdfService.GeneratePdfAsync(emp2, minio);
                return Results.File(pdf, "application/pdf", $"fiche_{emp2.Matricule}.pdf");
            }
            catch (Exception ex)
            {
                return Results.Problem(detail: ex.ToString(), title: "Erreur génération fiche signalétique");
            }
        }).WithSummary("Télécharger la fiche signalétique (RH)")
          .WithDescription("Génère la fiche agent au format PDF officiel SEEG depuis le périmètre RH.");
    }

    private static void MapOvertime(RouteGroupBuilder rh)
    {
        var ot = rh.MapGroup("/overtime");

        // GET /v1/rh/overtime/pending
        ot.MapGet("/pending", async (HttpContext http, [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            var rhId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();

            var rhUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @rhId AND upper_inf(effective_period) LIMIT 1", new { rhId });

            string filter = rhUnitId.HasValue ? "AND a.work_unit_id = @rhUnitId" : "";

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

            var overtimes = (await conn.QueryAsync(sql, new { rhUnitId })).ToList();

            var results = new List<OvertimePendingRhDto>();
            foreach (var o in overtimes)
            {
                var workDate = ToDateOnly(o.work_date) ?? DateOnly.MinValue;
                var empId = (long)o.employee_id;
                var currentId = (long)o.id;
                var hours = (decimal)o.hours;

                // Conformity check
                ConformityStatus cStatus = ConformityStatus.OK;
                string? cDetail = null;
                long? dupId = null;

                // Check 2: Doublon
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
                    // Check 3: Plafond (40h/mois)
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
        }).WithSummary("HS en attente de validation (Filtre région)");

        // PATCH /v1/rh/overtime/{id}/validate
        ot.MapPatch("/{id:long}/validate", async (
            HttpContext http, [FromServices] NpgsqlDataSource db, [FromServices] IAuditService audit, [FromServices] INotificationService notify, long id) =>
        {
            var rhId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();

            var current = await conn.QueryFirstOrDefaultAsync("SELECT status, employee_id FROM time_.overtime WHERE id = @id", new { id });
            if (current == null) return Results.NotFound();
            if (current.status == "Valide" || current.status == "Refuse") return Results.Conflict(new ApiError("conflict", "Déjà traitée."));

            await conn.ExecuteAsync("UPDATE time_.overtime SET status = 'Valide' WHERE id = @id", new { id });
            await audit.LogAsync(new AuditLog { UserId = rhId, Action = "VALIDATE", EntityName = "Overtime", EntityId = id.ToString(), NewValues = "Valide" });
            
            await notify.CreateSystemNotificationAsync(current.employee_id.ToString(), "HS Validée", $"Votre déclaration d'heures supplémentaires (ID: {id}) a été validée par les RH.", NotificationType.Success);

            // Notify GP
            var gpIds = await conn.QueryAsync<long>(@"
                SELECT id FROM core.user_account 
                WHERE role IN ('GESTIONNAIRE_PAIE', 'CHEF_SERVICE_PAIE') AND is_active = true");
            foreach (var gp in gpIds.Distinct())
            {
                await notify.CreateSystemNotificationAsync(gp.ToString(), "Nouveau RIA", $"Un nouveau RIA est disponible pour la déclaration HS #{id}.", NotificationType.Info);
            }

            return Results.Ok(new RhOvertimeValidationResponse(id, "Valide", $"/v1/rh/overtime/{id}/ria", DateTime.UtcNow));
        }).WithSummary("Valider une HS (génère RIA)");

        // PATCH /v1/rh/overtime/{id}/reject
        ot.MapPatch("/{id:long}/reject", async (
            HttpContext http, [FromServices] NpgsqlDataSource db, [FromServices] IAuditService audit, [FromServices] INotificationService notify, long id) =>
        {
            var req = await ReadRhRejectRequestAsync(http);
            if (req == null) return Results.BadRequest(new ApiError("invalid_request", "Impossible de lire la requête."));
            if (string.IsNullOrWhiteSpace(req.Motif)) return Results.UnprocessableEntity(new ApiError("missing_motif", "Le motif de rejet est obligatoire."));
            
            var rhId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();

            var current = await conn.QueryFirstOrDefaultAsync("SELECT status, employee_id FROM time_.overtime WHERE id = @id", new { id });
            if (current == null) return Results.NotFound();
            if (current.status == "Valide" || current.status == "Refuse") return Results.Conflict(new ApiError("conflict", "Déjà traitée."));

            await conn.ExecuteAsync("UPDATE time_.overtime SET status = 'Refuse', motif = @motif WHERE id = @id", new { id, motif = $"[REJET RH] {req.Motif}" });
            await audit.LogAsync(new AuditLog { UserId = rhId, Action = "REJECT", EntityName = "Overtime", EntityId = id.ToString(), NewValues = "Refuse" });
            
            await notify.CreateSystemNotificationAsync(current.employee_id.ToString(), "HS Refusée", $"Votre déclaration d'heures supplémentaires a été refusée. Motif: {req.Motif}", NotificationType.Warning);

            return Results.Ok(new { id, status = "Refuse" });
        }).Accepts<RhRejectRequest>("multipart/form-data", "application/json")
          .WithSummary("Rejeter une HS");
        
        // PATCH /v1/rh/overtime/{id}/correct
        ot.MapPatch("/{id:long}/correct", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            [FromServices] INotificationService notify,
            long id) =>
        {
            var req = await ReadCorrectOvertimeRequestAsync(http);
            if (req == null) return Results.BadRequest(new ApiError("invalid_request", "Impossible de lire la requête."));
            var rhId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();

            // Migration "Just-in-time" pour s'assurer que les colonnes existent
            try {
                await conn.ExecuteAsync(@"
                    ALTER TABLE time_.overtime ADD COLUMN IF NOT EXISTS heures_signalees decimal;
                    ALTER TABLE time_.overtime ADD COLUMN IF NOT EXISTS heures_corrigees decimal;
                ");
            } catch { /* Ignoré si déjà présent */ }

            var current = await conn.QueryFirstOrDefaultAsync("SELECT status, hours, employee_id FROM time_.overtime WHERE id = @id", new { id });
            if (current == null) return Results.NotFound();
            
            // Correction possible uniquement si pas encore validé RH/Refusé
            if (current.status == "Valide" || current.status == "Refuse") 
                return Results.Conflict(new ApiError("conflict", "Impossible de corriger une déclaration déjà traitée."));

            await conn.ExecuteAsync(@"
                UPDATE time_.overtime 
                SET heures_signalees = @HeuresSignalees, 
                    heures_corrigees = @HeuresCorrigees, 
                    hours = @HeuresCorrigees,
                    motif = @Motif,
                    status = 'Nouvelle'
                WHERE id = @id", 
                new { id, req.HeuresSignalees, req.HeuresCorrigees, Motif = $"[CORRECTION RH] {req.Motif}" });

            await audit.LogAsync(new AuditLog { 
                UserId = rhId, 
                Action = "CORRECT_OT", 
                EntityName = "Overtime", 
                EntityId = id.ToString(), 
                NewValues = JsonSerializer.Serialize(new { 
                    OriginalHours = current.hours, 
                    Signaled = req.HeuresSignalees, 
                    Corrected = req.HeuresCorrigees,
                    Motif = req.Motif
                }) 
            });
            
            await notify.CreateSystemNotificationAsync(current.employee_id.ToString(), "HS Corrigée", $"Vos heures supplémentaires #{id} ont été corrigées par les RH ({req.HeuresCorrigees}h retenues).", NotificationType.Info);

            return Results.Ok(new { id, status = "Nouvelle", heuresRetenues = req.HeuresCorrigees });
        }).Accepts<CorrectOvertimeRequest>("multipart/form-data", "application/json")
          .WithSummary("Corriger une HS (Signalement employé)")
          .WithDescription("Permet au RH de rectifier les heures suite à un signalement de l'employé. Les heures corrigées deviennent les heures de référence.");

        // GET /v1/rh/overtime/{id}/ria
        ot.MapGet("/{id:long}/ria", async (long id, [FromServices] NpgsqlDataSource db, [FromServices] RiaPdfService pdfService) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var row = await conn.QueryFirstOrDefaultAsync(@"
                SELECT o.*, p.family_name, p.first_name, e.matricule
                FROM time_.overtime o
                JOIN hr.employee e ON e.id = o.employee_id
                JOIN hr.person p ON p.id = e.id
                WHERE o.id = @id AND o.status = 'Valide'", new { id });

            if (row == null) return Results.NotFound();
            string fullName = $"{row.family_name} {row.first_name}";
            var items = new List<dynamic> { row };
            var pdf = await pdfService.GeneratePdfAsync(items, fullName, row.matricule);
            return Results.File(pdf, "application/pdf", $"RIA_{row.matricule}_{id}.pdf");
        }).WithSummary("Télécharger le RIA (PDF)");
    }

    private static void MapLeaves(RouteGroupBuilder rh)
    {
        var leaves = rh.MapGroup("/leaves");

        // GET /v1/rh/leaves/pending
        leaves.MapGet("/pending", async (HttpContext http, [FromKeyedServices("ro")] NpgsqlDataSource db) =>
        {
            try {
                var rhEmpId = http.User.EmployeeId();
                await using var conn = await db.OpenConnectionAsync();

                var rhUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                    "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @rhEmpId AND upper_inf(effective_period) LIMIT 1", new { rhEmpId });

                // On récupère toutes les absences en attente dont l'employé appartient à la même unité de travail que le RH
                var rows = await conn.QueryAsync(@"
                    SELECT ab.id, ab.employee_id, p.family_name || ' ' || p.first_name AS employee_name, e.matricule,
                           ab.absence_type, lower(ab.period) AS start_date, upper(ab.period) AS end_date, 
                           ab.days_count, ab.status, ab.motif, ab.piece_jointe_blob_id, ab.piece_jointe_filename
                    FROM time_.absence ab
                    JOIN hr.employee e ON e.id = ab.employee_id
                    JOIN hr.person p ON p.id = e.id
                    LEFT JOIN hr.assignment asgn ON asgn.employee_id = e.id AND upper_inf(asgn.effective_period)
                    WHERE (ab.status IN ('Nouvelle', 'En attente'))
                      AND (@rhUnitId IS NULL OR asgn.work_unit_id = @rhUnitId OR asgn.work_unit_id IS NULL)
                    ORDER BY ab.id DESC", new { rhUnitId });

                return Results.Ok(rows);
            } catch (Exception ex) {
                return Results.Problem(detail: ex.Message, title: "Database Error");
            }
        }).WithSummary("Demandes de congés en attente (Région RH)");

        // PATCH /v1/rh/leaves/{id}/validate
        leaves.MapPatch("/{id:long}/validate", async (
            HttpContext http, [FromServices] NpgsqlDataSource db, [FromServices] IAuditService audit, [FromServices] INotificationService notify, long id) =>
        {
            var rhId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            var current = await conn.QueryFirstOrDefaultAsync("SELECT status, employee_id FROM time_.absence WHERE id = @id", new { id });
            if (current == null) return Results.NotFound();
            
            await conn.ExecuteAsync("UPDATE time_.absence SET status = 'Valide', validated_at = now(), validated_by = @rhId WHERE id = @id", new { id, rhId });
            await audit.LogAsync(new AuditLog { UserId = rhId, Action = "VALIDATE", EntityName = "Absence", EntityId = id.ToString(), NewValues = "Valide" });
            await notify.CreateSystemNotificationAsync(current.employee_id.ToString(), "Congé Validé", $"Votre demande de congé #{id} a été validée.", NotificationType.Success);
            
            return Results.Ok(new RhValidationResponse(id, "Valide", null, $"/v1/rh/leaves/{id}/ae"));
        }).WithSummary("Valider un congé (génère AE)");

        // PATCH /v1/rh/leaves/{id}/reject
        leaves.MapPatch("/{id:long}/reject", async (
            HttpContext http, [FromServices] NpgsqlDataSource db, [FromServices] IAuditService audit, [FromServices] INotificationService notify, long id) =>
        {
            var req = await ReadRhRejectRequestAsync(http);
            if (req == null) return Results.BadRequest(new ApiError("invalid_request", "Impossible de lire la requête."));
            if (string.IsNullOrWhiteSpace(req.Motif)) return Results.UnprocessableEntity(new ApiError("missing_motif", "Le motif de rejet est obligatoire."));
            
            var rhId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            var current = await conn.QueryFirstOrDefaultAsync("SELECT status, employee_id FROM time_.absence WHERE id = @id", new { id });
            if (current == null) return Results.NotFound();

            await conn.ExecuteAsync("UPDATE time_.absence SET status = 'Rejete', motif_rejet = @motif, validated_at = now(), validated_by = @rhId WHERE id = @id", new { id, motif = req.Motif, rhId });
            await audit.LogAsync(new AuditLog { UserId = rhId, Action = "REJECT", EntityName = "Absence", EntityId = id.ToString(), NewValues = "Rejete" });
            await notify.CreateSystemNotificationAsync(current.employee_id.ToString(), "Congé Refusé", $"Votre demande de congé a été refusée. Motif: {req.Motif}", NotificationType.Warning);
            
            return Results.Ok(new { id, status = "Rejete" });
        }).Accepts<RhRejectRequest>("multipart/form-data", "application/json")
          .WithSummary("Rejeter un congé");

        // GET /v1/rh/leaves/{id}/ae
        leaves.MapGet("/{id:long}/ae", async (long id, [FromServices] NpgsqlDataSource db, [FromServices] AePdfService pdfService) =>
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
        }).WithSummary("Télécharger l'AE (PDF)");

        // GET /v1/rh/leaves/{id}/attachment
        leaves.MapGet("/{id:long}/attachment", async (
            [FromKeyedServices("ro")] NpgsqlDataSource db,
            [FromServices] MinioStorage minio,
            long id) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var row = await conn.QueryFirstOrDefaultAsync(@"
                SELECT employee_id, piece_jointe_blob_id, piece_jointe_filename 
                FROM time_.absence WHERE id = @id", new { id });

            if (row == null) return Results.NotFound(new ApiError("not_found", "Demande introuvable."));
            var dict = (IDictionary<string, object?>)row;

            if (!dict.TryGetValue("piece_jointe_blob_id", out var pjObj) || pjObj == null)
                return Results.NotFound(new ApiError("not_found", "Pièce jointe introuvable."));

            Guid blobId;
            if (pjObj is Guid g)
            {
                blobId = g;
            }
            else if (pjObj is string s && Guid.TryParse(s, out var parsedGuid))
            {
                blobId = parsedGuid;
            }
            else
            {
                return Results.NotFound(new ApiError("invalid_format", "Format du blob ID invalide."));
            }
            string filename = (dict.TryGetValue("piece_jointe_filename", out var fnObj) ? fnObj?.ToString() : null) ?? $"justificatif_{id}.bin";
            string key = $"absences/{dict["employee_id"]}/{blobId:N}_{filename}";
            
            var ms = await minio.GetStreamAsync(minio.Bucket, key);
            if (ms == null)
            {
                // Fallback robust : on tente avec l'ancien format de clé avec tirets (D) pour assurer la rétrocompatibilité avec les anciennes données.
                string fallbackKey = $"absences/{dict["employee_id"]}/{blobId:D}_{filename}";
                ms = await minio.GetStreamAsync(minio.Bucket, fallbackKey);
            }
            
            if (ms == null) return Results.NotFound(new ApiError("minio_error", "Fichier introuvable dans MinIO."));

            var contentType = filename.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase) ? "application/pdf" : "image/png";
            return Results.File(ms, contentType, filename);
        }).WithTags("Correspondant RH | Module RH")
          .WithSummary("Télécharger la pièce jointe (Justificatif)")
          .WithDescription("Télécharge le document original joint à la demande de congé (PDF ou PNG).")
          .Produces(200, contentType: "application/octet-stream");
    }

    private static void MapBalances(RouteGroupBuilder rh)
    {
        var bal = rh.MapGroup("/employees/{empId:long}/leave-balances");

        // GET /v1/rh/employees/{empId}/leave-balances
        bal.MapGet("/", async (HttpContext http, [FromServices] NpgsqlDataSource db, long empId) =>
        {
            var rhEmpId = http.User.EmployeeId();
            await using var conn = await db.OpenConnectionAsync();

            // Temporary cleanup for FAT32 as requested by user
            await conn.ExecuteAsync("DELETE FROM time_.leave_balance WHERE employee_id IN (SELECT id FROM hr.person WHERE family_name ILIKE '%FAT32%' OR first_name ILIKE '%FAT32%')");

            // Security check
            var rhUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @rhEmpId AND upper_inf(effective_period) LIMIT 1", new { rhEmpId });
            var empUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @empId AND upper_inf(effective_period) LIMIT 1", new { empId });
            if (rhUnitId.HasValue && empUnitId.HasValue && rhUnitId != empUnitId)
                return Results.Forbid();

            var rows = await conn.QueryAsync(@"
                SELECT 
                    lb.id, 
                    lb.employee_id, 
                    extract(year from lb.as_of_date)::int as Year, 
                    lb.leave_type, 
                    lb.accrued_days,
                    COALESCE((
                        SELECT SUM(days_count) 
                        FROM time_.absence 
                        WHERE employee_id = lb.employee_id 
                          AND absence_type = lb.leave_type 
                          AND status NOT IN ('Rejete', 'Refuse', 'Annule', 'Annulé')
                          AND extract(year from lower(period)) = extract(year from lb.as_of_date)
                    ), 0) as used_days,
                    (lb.accrued_days - COALESCE((
                        SELECT SUM(days_count) 
                        FROM time_.absence 
                        WHERE employee_id = lb.employee_id 
                          AND absence_type = lb.leave_type 
                          AND status NOT IN ('Rejete', 'Refuse', 'Annule', 'Annulé')
                          AND extract(year from lower(period)) = extract(year from lb.as_of_date)
                    ), 0)) as balance_days
                FROM time_.leave_balance lb
                WHERE lb.employee_id = @empId
                ORDER BY lb.as_of_date DESC, lb.leave_type", new { empId });

            return Results.Ok(rows.Select(r => {
                var d = new Dictionary<string, object>((IDictionary<string, object>)r, StringComparer.OrdinalIgnoreCase);
                return new LeaveBalanceDto(
                    Convert.ToInt64(d["id"]),
                    Convert.ToInt64(d["employee_id"]),
                    Convert.ToInt32(d["year"]),
                    d["leave_type"]?.ToString() ?? "",
                    Convert.ToDecimal(d["accrued_days"]),
                    Convert.ToDecimal(d["used_days"]),
                    Convert.ToDecimal(d["balance_days"])
                );
            }));
        }).WithSummary("Consulter les soldes d'un employé (Région)");

        // POST /v1/rh/employees/{empId}/leave-balances
        bal.MapPost("/", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long empId) =>
        {
            var req = await ReadSetLeaveBalanceRequestAsync(http);
            if (req == null) return Results.BadRequest(new ApiError("invalid_request", "Impossible de lire la requête."));
            try
            {
                var rhId = http.User.Sub();
                var rhEmpId = http.User.EmployeeId();
                await using var conn = await db.OpenConnectionAsync();

                // Security check
                var rhUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                    "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @rhEmpId AND upper_inf(effective_period) LIMIT 1", new { rhEmpId });
                var empUnitId = await conn.QueryFirstOrDefaultAsync<long?>(
                    "SELECT work_unit_id FROM hr.assignment WHERE employee_id = @empId AND upper_inf(effective_period) LIMIT 1", new { empId });

                if (rhUnitId.HasValue && empUnitId.HasValue && rhUnitId != empUnitId)
                    return Results.Forbid();

                // Validation du type de congé via référentiel statique (conforme à ReferenceEndpoints)
                var validLeaveTypes = new[] { "ABS", "CP", "EXC", "MAL", "MAT" };
                if (!validLeaveTypes.Any(t => string.Equals(t, req.LeaveType, StringComparison.OrdinalIgnoreCase)))
                    return Results.UnprocessableEntity(new ApiError("invalid_leave_type", 
                        $"Le type de congé '{req.LeaveType}' n'existe pas. Valeurs possibles: {string.Join(", ", validLeaveTypes)}"));

                if (req.AccruedDays < 0)
                    return Results.UnprocessableEntity(new ApiError("invalid_days", "Le nombre de jours acquis ne peut pas être négatif."));

                // Normaliser la date au 1er janvier de l'année pour unicité annuelle
                var asOfDateNormalized = new DateTime(req.Year, 1, 1);

                // Upsert on (employee_id, leave_type, as_of_date) — 1 solde par type par année
                const string sql = @"
                    INSERT INTO time_.leave_balance (employee_id, leave_type, accrued_days, used_days, as_of_date)
                    VALUES (@empId, @LeaveType, @AccruedDays, 0, @AsOfDate::date)
                    ON CONFLICT (employee_id, leave_type, as_of_date) 
                    DO UPDATE SET accrued_days = EXCLUDED.accrued_days";

                await conn.ExecuteAsync(sql, new { 
                    empId, 
                    req.LeaveType, 
                    req.AccruedDays, 
                    AsOfDate = asOfDateNormalized
                });

                await audit.LogAsync(new AuditLog {
                    UserId = rhId,
                    Action = "SET_BALANCE",
                    EntityName = "LeaveBalance",
                    EntityId = empId.ToString(),
                    NewValues = JsonSerializer.Serialize(new { req.LeaveType, req.AccruedDays, Year = req.Year })
                });

                return Results.Ok(new { message = $"Solde congé {req.LeaveType} pour l'année {req.Year} mis à jour ({req.AccruedDays}j acquis)." });
            }
            catch (Exception ex)
            {
                return Results.Problem(detail: ex.Message, title: "Database Error");
            }
        }).Accepts<SetLeaveBalanceRequest>("multipart/form-data", "application/json")
          .WithSummary("Définir le solde congés (par année)")
          .WithDescription("Définit le solde de congé d'un employé pour une année civile. Le type de congé doit être valide (CP, ABS, etc).");

        // PUT /v1/rh/employees/{empId}/leave-balances/{id}
        bal.MapPut("/{id:long}", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db,
            [FromServices] IAuditService audit,
            long empId,
            long id) =>
        {
            var req = await ReadSetLeaveBalanceRequestAsync(http);
            if (req == null) return Results.BadRequest(new ApiError("invalid_request", "Impossible de lire la requête."));
            var rhId = http.User.Sub();
            await using var conn = await db.OpenConnectionAsync();
            
            // On vérifie que le solde existe
            var exists = await conn.ExecuteScalarAsync<bool>("SELECT EXISTS(SELECT 1 FROM time_.leave_balance WHERE id = @id AND employee_id = @empId)", new { id, empId });
            if (!exists) return Results.NotFound();

            await conn.ExecuteAsync(@"
                UPDATE time_.leave_balance 
                SET accrued_days = @AccruedDays, leave_type = @LeaveType, as_of_date = @AsOfDate::date
                WHERE id = @id", 
                new { id, req.AccruedDays, req.LeaveType, AsOfDate = new DateTime(req.Year, 1, 1) });

            await audit.LogAsync(new AuditLog { UserId = rhId, Action = "UPDATE_BALANCE", EntityName = "LeaveBalance", EntityId = id.ToString() });
            return Results.Ok(new { message = "Solde mis à jour." });
        }).Accepts<SetLeaveBalanceRequest>("multipart/form-data", "application/json")
          .WithSummary("Mettre à jour un solde existant");

        // --- Référentiels (Dupliqués du SIRH pour visibilité RH) ---
        var rhRefs = rh.MapGroup("/referentiels")
                       .WithTags("Correspondant RH | Référentiels")
                       .WithGroupName("core-rh");

        rhRefs.MapGet("/jobs", async ([FromKeyedServices("ro")] NpgsqlDataSource db, [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync("rh_ref_jobs", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10);
                await using var conn = await db.OpenConnectionAsync();
                return Results.Ok(await conn.QueryAsync<ReferenceDto>("SELECT id::bigint, code, label_fr AS Label FROM core.job ORDER BY label_fr"));
            });
        }).WithSummary("Liste des postes (Jobs)");

        rhRefs.MapGet("/categories", async ([FromKeyedServices("ro")] NpgsqlDataSource db, [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync("rh_ref_categories", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                await using var conn = await db.OpenConnectionAsync();
                return Results.Ok(await conn.QueryAsync<ReferenceDto>("SELECT id::bigint, COALESCE(code, 'N/A') as Code, '[' || COALESCE(code, '?') || '] ' || COALESCE(label_fr, 'Sans libellé') AS Label FROM core.collective_agreement_category ORDER BY code"));
            });
        }).WithSummary("Catégories conventionnelles");

        rhRefs.MapGet("/agences", async ([FromKeyedServices("ro")] NpgsqlDataSource db, [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync("rh_ref_agences", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                await using var conn = await db.OpenConnectionAsync();
                return Results.Ok(await conn.QueryAsync<ReferenceDto>("SELECT id::bigint, COALESCE(code, 'N/A') as Code, '[' || COALESCE(code, '?') || '] ' || COALESCE(name, 'Sans nom') AS Label FROM core.work_unit WHERE direction_code IS NOT NULL AND code != direction_code ORDER BY code"));
            });
        }).WithSummary("Unités de travail / Agences");

        rhRefs.MapGet("/directions", async ([FromKeyedServices("ro")] NpgsqlDataSource db, [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync("rh_ref_directions", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10);
                await using var conn = await db.OpenConnectionAsync();
                return Results.Ok(await conn.QueryAsync<ReferenceDto>("SELECT id::bigint, COALESCE(direction_code, code) as Code, COALESCE(name, direction_code) AS Label FROM core.work_unit WHERE direction_code IS NULL OR code = direction_code ORDER BY name"));
            });
        }).WithSummary("Directions / Départements");

        rhRefs.MapGet("/contract-types", () =>
        {
            return Results.Ok(new[] {
                new { Id = "CDI", Label = "Contrat à Durée Indéterminée" },
                new { Id = "CDD", Label = "Contrat à Durée Déterminée" },
                new { Id = "STAGE", Label = "Stage" },
                new { Id = "APPRENTISSAGE", Label = "Apprentissage" },
                new { Id = "PRESTATAIRE", Label = "Prestataire" }
            }.OrderBy(t => t.Label));
        }).WithSummary("Types de contrats");

        rhRefs.MapGet("/payment-modes", () =>
        {
            return Results.Ok(new[] {
                new { Id = "VIREMENT", Label = "Virement Bancaire" },
                new { Id = "CHEQUE", Label = "Chèque" },
                new { Id = "ESPECES", Label = "Espèces" }
            });
        }).WithSummary("Modes de paiement");

        rhRefs.MapGet("/genders", () =>
        {
            return Results.Ok(new[] {
                new { Id = "Homme", Label = "Homme" },
                new { Id = "Femme", Label = "Femme" },
                new { Id = "Autre", Label = "Autre" }
            });
        }).WithSummary("Liste des genres");

        rhRefs.MapGet("/nationalities", () =>
        {
            return Results.Ok(new[] {
                new { Id = "RW", Label = "Rwandaise"}, new { Id = "BJ", Label = "Béninoise"}, new { Id = "DE", Label = "Allemande" },
                new { Id = "AO", Label = "Angolaise" }, new { Id = "CG", Label = "Congolaise" }, new { Id = "GA", Label = "Gabonaise" },
                new { Id = "CM", Label = "Camerounaise" }, new { Id = "SN", Label = "Sénégalaise" }, new { Id = "CI", Label = "Ivoirienne" },
                new { Id = "FR", Label = "Française" }, new { Id = "XX", Label = "Autre" }
            }.OrderBy(n => n.Label));
        }).WithSummary("Liste des nationalités");

        rhRefs.MapGet("/marital-statuses", () =>
        {
            return Results.Ok(new[] {
                new { Id = "Célibataire", Label = "Célibataire" }, new { Id = "Fiancé(e)", Label = "Fiancé(e)" },
                new { Id = "Marié(e)", Label = "Marié(e)" }, new { Id = "Divorcé(e)", Label = "Divorcé(e)" }, new { Id = "Veuf(ve)", Label = "Veuf(ve)" }
            });
        }).WithSummary("Situations matrimoniales");

        rhRefs.MapGet("/echelons", () =>
        {
            return Results.Ok(Enumerable.Range(1, 14).Select(e => new { Id = e, Label = $"Échelon {e}" }));
        }).WithSummary("Référentiel des échelons");

        rhRefs.MapGet("/banques", async ([FromKeyedServices("ro")] NpgsqlDataSource db, [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync("rh_ref_banques", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10);
                await using var conn = await db.OpenConnectionAsync();
                var rows = await conn.QueryAsync("SELECT DISTINCT bank_code AS Id, bank_code AS Label FROM hr.bank_account WHERE bank_code IS NOT NULL ORDER BY bank_code");
                return Results.Ok(rows.Select(r => {
                    var d = (IDictionary<string, object>)r;
                    return new { Id = d["id"]?.ToString() ?? "", Label = d["label"]?.ToString() ?? "" };
                }));
            });
        }).WithSummary("Liste des banques");

        rhRefs.MapGet("/managers", async ([FromKeyedServices("ro")] NpgsqlDataSource db, [FromServices] IMemoryCache cache) =>
        {
            return await cache.GetOrCreateAsync("rh_ref_managers", async entry => {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
                await using var conn = await db.OpenConnectionAsync();
                return Results.Ok(await conn.QueryAsync<ReferenceDto>(@"
                    SELECT DISTINCT p.id::bigint AS Id, 
                           '' AS Code,
                           '[' || e.matricule || '] ' || p.first_name || ' ' || p.family_name AS Label
                    FROM core.user_account ua
                    JOIN hr.employee e ON e.id = ua.id
                    JOIN hr.person p ON p.id = ua.id
                    WHERE ua.role IN ('CHEF_SECTEUR', 'Chef de Secteur') AND e.status = 'active'
                    ORDER BY Label"));
            });
        }).WithSummary("Liste des Chefs de Secteur (Managers)");
    }
}
