using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;
using Dapper;
using Npgsql;

// ═══════════════════════════════════════════════════════════════════
// Suite de Tests d'Intégration Unifiée — Admin SIRH
// ═══════════════════════════════════════════════════════════════════

var baseUrl = "http://localhost:5000";
var pgConnStr = "Host=dpg-d7utvobeo5us73dcu0ig-a.frankfurt-postgres.render.com;Port=5432;Database=seeg_db;Username=seeg_db_user;Password=4dYJ4Uid6BkHbLpVjaqBzCv4n6hg27I7;Pooling=true;SSL Mode=Require;Trust Server Certificate=true;";

var jsonOpts = new JsonSerializerOptions
{
    PropertyNameCaseInsensitive = true,
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
};

var passed = 0;
var failed = 0;
var errors = new List<string>();

string validCspCode = "D";
int validCatConvId = 4;
string validRubriqueCode = "IND_LOGEMENT";

// ── Étape 0 : Récupération dynamique des clés valides ──────────
Console.WriteLine("═══════════════════════════════════════════════════════");
Console.WriteLine("  INITIALISATION : Récupération des clés étrangères valides");
Console.WriteLine("═══════════════════════════════════════════════════════");

try
{
    await using var conn = new NpgsqlConnection(pgConnStr);
    await conn.OpenAsync();
    Console.WriteLine("✅ Connexion à PostgreSQL établie avec succès.");

    try
    {
        var csp = await conn.QueryFirstOrDefaultAsync<string>("SELECT code FROM core.csp LIMIT 1");
        if (!string.IsNullOrEmpty(csp))
        {
            validCspCode = csp;
            Console.WriteLine($"  → CSP Code valide trouvé : '{validCspCode}'");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"  ⚠️ Impossible de lire core.csp : {ex.Message}");
    }

    try
    {
        var catConv = await conn.QueryFirstOrDefaultAsync<int?>("SELECT id FROM core.collective_agreement_category LIMIT 1");
        if (catConv.HasValue)
        {
            validCatConvId = catConv.Value;
            Console.WriteLine($"  → Catégorie Conventionnelle valide trouvée : {validCatConvId}");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"  ⚠️ Impossible de lire core.collective_agreement_category : {ex.Message}");
    }

    try
    {
        var rub = await conn.QueryFirstOrDefaultAsync<string>("SELECT code FROM pay.rubrique LIMIT 1");
        if (!string.IsNullOrEmpty(rub))
        {
            validRubriqueCode = rub;
            Console.WriteLine($"  → Code Rubrique valide trouvé : '{validRubriqueCode}'");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"  ⚠️ Impossible de lire pay.rubrique : {ex.Message}");
    }
}
catch (Exception ex)
{
    Console.WriteLine($"⚠️ Impossible de se connecter à la DB : {ex.Message}");
}

Console.WriteLine();

using var http = new HttpClient { BaseAddress = new Uri(baseUrl) };

// ── Étape 1 : Authentification ─────────────────────────────────
Console.WriteLine("═══════════════════════════════════════════════════════");
Console.WriteLine("  AUTH & CONFIGURATION");
Console.WriteLine("═══════════════════════════════════════════════════════");

string token;
try
{
    Console.Write("🔑 Authentification via /v1/auth/login-debug ... ");
    var loginResp = await http.PostAsJsonAsync("/v1/auth/login-debug", new
    {
        matricule = "ADMIN",
        role = "ADMIN_SIRH",
        employeeId = 1000
    });
    loginResp.EnsureSuccessStatusCode();
    var loginBody = await loginResp.Content.ReadFromJsonAsync<JsonElement>();
    token = loginBody.GetProperty("access_token").GetString()!;
    http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
    Console.WriteLine("✅ OK");
}
catch (Exception ex)
{
    Console.WriteLine($"❌ ÉCHEC FATAL : {ex.Message}");
    return 1;
}

Console.WriteLine();

// ═══════════════════════════════════════════════════════════════════
// PARTIE 1 : Paramètres Légaux
// ═══════════════════════════════════════════════════════════════════
Console.WriteLine("═══════════════════════════════════════════════════════");
Console.WriteLine("  PARTIE 1 : PARAMÈTRES LÉGAUX");
Console.WriteLine("═══════════════════════════════════════════════════════");

// Section A : Cotisations Sociales
Console.WriteLine("\n───────────────────────────────────────────────────────");
Console.WriteLine("  SECTION A : Cotisations Sociales");
Console.WriteLine("───────────────────────────────────────────────────────");

await Test("A.1 GET /contributions (liste)", async () =>
{
    var resp = await http.GetAsync("/v1/legal-params/contributions");
    resp.EnsureSuccessStatusCode();
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body length: {body.Length} chars");
});

long createdContribId = 0;
var contribCode = $"TEST_COT_{DateTime.Now:HHmmss}";
await Test("A.2 POST /contributions (créer)", async () =>
{
    var payload = new
    {
        code = contribCode,
        labelFr = "Cotisation de test intégration",
        ratePct = 5.25m,
        capAmount = (decimal?)null,
        party = "employee",
        baseFormulaCode = (string?)null,
        effectiveFrom = "2025-01-01",
        effectiveTo = (string?)null
    };
    var resp = await http.PostAsJsonAsync("/v1/legal-params/contributions", payload);
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (!resp.IsSuccessStatusCode)
        throw new Exception($"Attendu 201, reçu {(int)resp.StatusCode}: {body}");

    var json = JsonSerializer.Deserialize<JsonElement>(body);
    createdContribId = json.GetProperty("id").GetInt64();
    Console.WriteLine($"     → ID créé : {createdContribId}");
});

await Test("A.3 GET /contributions/{id} (détail)", async () =>
{
    if (createdContribId == 0) throw new Exception("Skip: Pas d'ID créé à l'étape A.2");
    var resp = await http.GetAsync($"/v1/legal-params/contributions/{createdContribId}");
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {Truncate(body, 200)}");
    resp.EnsureSuccessStatusCode();
});

await Test("A.4 PUT /contributions/{id} (modifier)", async () =>
{
    if (createdContribId == 0) throw new Exception("Skip: Pas d'ID créé à l'étape A.2");
    var payload = new
    {
        labelFr = "Cotisation modifiée par test",
        ratePct = 6.50m,
        capAmount = 500000m,
        baseFormulaCode = (string?)null
    };
    var resp = await http.PutAsJsonAsync($"/v1/legal-params/contributions/{createdContribId}", payload);
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (resp.StatusCode != HttpStatusCode.NoContent)
        throw new Exception($"Attendu 204, reçu {(int)resp.StatusCode}: {body}");
});

await Test("A.5 DELETE /contributions/{id} (supprimer)", async () =>
{
    if (createdContribId == 0) throw new Exception("Skip: Pas d'ID créé à l'étape A.2");
    var resp = await http.DeleteAsync($"/v1/legal-params/contributions/{createdContribId}");
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (resp.StatusCode != HttpStatusCode.NoContent)
        throw new Exception($"Attendu 204, reçu {(int)resp.StatusCode}: {body}");
});

await Test("A.6 GET /contributions/{id} (vérifier suppression → 404)", async () =>
{
    if (createdContribId == 0) throw new Exception("Skip: Pas d'ID créé à l'étape A.2");
    var resp = await http.GetAsync($"/v1/legal-params/contributions/{createdContribId}");
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}");
    
    if (resp.StatusCode != HttpStatusCode.NotFound)
        throw new Exception($"Attendu 404, reçu {(int)resp.StatusCode}");
});

// Section B : Barème IRPP
Console.WriteLine("\n───────────────────────────────────────────────────────");
Console.WriteLine("  SECTION B : Barème IRPP");
Console.WriteLine("───────────────────────────────────────────────────────");

await Test("B.1 GET /irpp-brackets (liste)", async () =>
{
    var resp = await http.GetAsync("/v1/legal-params/irpp-brackets");
    resp.EnsureSuccessStatusCode();
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body length: {body.Length} chars");
});

long createdIrppId = 0;
await Test("B.2 POST /irpp-brackets (créer)", async () =>
{
    var payload = new
    {
        bracketIndex = 99,
        minAmount = 99000000m,
        maxAmount = (decimal?)null,
        ratePct = 35.0m,
        minorant = 0m,
        effectiveFrom = "2025-01-01",
        effectiveTo = (string?)null
    };
    var resp = await http.PostAsJsonAsync("/v1/legal-params/irpp-brackets", payload);
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (!resp.IsSuccessStatusCode)
        throw new Exception($"Attendu 201, reçu {(int)resp.StatusCode}: {body}");

    var json = JsonSerializer.Deserialize<JsonElement>(body);
    createdIrppId = json.GetProperty("id").GetInt64();
    Console.WriteLine($"     → ID créé : {createdIrppId}");
});

await Test("B.3 PUT /irpp-brackets/{id} (modifier)", async () =>
{
    if (createdIrppId == 0) throw new Exception("Skip: Pas d'ID créé à l'étape B.2");
    var payload = new
    {
        minAmount = 99000000m,
        maxAmount = (decimal?)null,
        ratePct = 40.0m,
        minorant = 100m
    };
    var resp = await http.PutAsJsonAsync($"/v1/legal-params/irpp-brackets/{createdIrppId}", payload);
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (resp.StatusCode != HttpStatusCode.NoContent)
        throw new Exception($"Attendu 204, reçu {(int)resp.StatusCode}: {body}");
});

await Test("B.4 DELETE /irpp-brackets/{id} (supprimer)", async () =>
{
    if (createdIrppId == 0) throw new Exception("Skip: Pas d'ID créé à l'étape B.2");
    var resp = await http.DeleteAsync($"/v1/legal-params/irpp-brackets/{createdIrppId}");
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (resp.StatusCode != HttpStatusCode.NoContent)
        throw new Exception($"Attendu 204, reçu {(int)resp.StatusCode}: {body}");
});

// Section C : Grille Salariale
Console.WriteLine("\n───────────────────────────────────────────────────────");
Console.WriteLine("  SECTION C : Grille Salariale");
Console.WriteLine("───────────────────────────────────────────────────────");

await Test("C.1 GET /salary-grid (liste)", async () =>
{
    var resp = await http.GetAsync("/v1/legal-params/salary-grid");
    resp.EnsureSuccessStatusCode();
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body length: {body.Length} chars");
});

long createdGridId = 0;
var gridEchelon = new Random().Next(1000, 9999);
await Test("C.2 POST /salary-grid (créer)", async () =>
{
    var payload = new
    {
        cspCode = validCspCode,
        echelon = gridEchelon,
        catConvId = (int?)validCatConvId,
        baseSalary = 750000m,
        effectiveFrom = "2025-01-01",
        effectiveTo = (string?)null
    };
    var resp = await http.PostAsJsonAsync("/v1/legal-params/salary-grid", payload);
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (!resp.IsSuccessStatusCode)
        throw new Exception($"Attendu 201, reçu {(int)resp.StatusCode}: {body}");

    var json = JsonSerializer.Deserialize<JsonElement>(body);
    createdGridId = json.GetProperty("id").GetInt64();
    Console.WriteLine($"     → ID créé : {createdGridId}");
});

await Test("C.3 PUT /salary-grid/{id} (modifier)", async () =>
{
    if (createdGridId == 0) throw new Exception("Skip: Pas d'ID créé à l'étape C.2");
    var payload = new { baseSalary = 800000m };
    var resp = await http.PutAsJsonAsync($"/v1/legal-params/salary-grid/{createdGridId}", payload);
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (resp.StatusCode != HttpStatusCode.NoContent)
        throw new Exception($"Attendu 204, reçu {(int)resp.StatusCode}: {body}");
});

// Section D : Indemnités Conventionnelles
Console.WriteLine("\n───────────────────────────────────────────────────────");
Console.WriteLine("  SECTION D : Indemnités Conventionnelles");
Console.WriteLine("───────────────────────────────────────────────────────");

await Test("D.1 GET /cat-conv-indemnities (liste)", async () =>
{
    var resp = await http.GetAsync("/v1/legal-params/cat-conv-indemnities");
    resp.EnsureSuccessStatusCode();
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body length: {body.Length} chars");
});

long createdIndemId = 0;
await Test("D.2 POST /cat-conv-indemnities (créer)", async () =>
{
    var payload = new
    {
        catConvId = (short)validCatConvId,
        rubriqueCode = validRubriqueCode,
        baseAmount = 50000m,
        pct = (decimal?)null,
        refEchelon = (short?)null,
        effectiveFrom = "2025-01-01",
        effectiveTo = (string?)null
    };
    var resp = await http.PostAsJsonAsync("/v1/legal-params/cat-conv-indemnities", payload);
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (!resp.IsSuccessStatusCode)
        throw new Exception($"Attendu 201, reçu {(int)resp.StatusCode}: {body}");

    var json = JsonSerializer.Deserialize<JsonElement>(body);
    createdIndemId = json.GetProperty("id").GetInt64();
    Console.WriteLine($"     → ID créé : {createdIndemId}");
});

await Test("D.3 PUT /cat-conv-indemnities/{id} (modifier)", async () =>
{
    if (createdIndemId == 0) throw new Exception("Skip: Pas d'ID créé à l'étape D.2");
    var payload = new
    {
        baseAmount = 60000m,
        pct = (decimal?)null,
        refEchelon = (short?)null
    };
    var resp = await http.PutAsJsonAsync($"/v1/legal-params/cat-conv-indemnities/{createdIndemId}", payload);
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (resp.StatusCode != HttpStatusCode.NoContent)
        throw new Exception($"Attendu 204, reçu {(int)resp.StatusCode}: {body}");
});

await Test("D.4 DELETE /cat-conv-indemnities/{id} (supprimer)", async () =>
{
    if (createdIndemId == 0) throw new Exception("Skip: Pas d'ID créé à l'étape D.2");
    var resp = await http.DeleteAsync($"/v1/legal-params/cat-conv-indemnities/{createdIndemId}");
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (resp.StatusCode != HttpStatusCode.NoContent)
        throw new Exception($"Attendu 204, reçu {(int)resp.StatusCode}: {body}");
});

Console.WriteLine();

// ═══════════════════════════════════════════════════════════════════
// PARTIE 2 : Rubriques de Paie (Champs Étendus SIRH)
// ═══════════════════════════════════════════════════════════════════
Console.WriteLine("═══════════════════════════════════════════════════════");
Console.WriteLine("  PARTIE 2 : RUBRIQUES DE PAIE (CHAMPS ÉTENDUS)");
Console.WriteLine("═══════════════════════════════════════════════════════");

await Test("E.1 GET /payroll-items (liste complète et DTO)", async () =>
{
    var resp = await http.GetAsync("/v1/payroll-items");
    resp.EnsureSuccessStatusCode();
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body length: {body.Length} chars");
    
    var doc = JsonDocument.Parse(body);
    var firstItem = doc.RootElement.GetProperty("data")[0];
    
    Console.WriteLine("     → Vérification des champs optionnels présents dans le DTO :");
    Console.WriteLine($"       • CategorieCollege : {GetPropertyType(firstItem, "categorieCollege")}");
    Console.WriteLine($"       • Description : {GetPropertyType(firstItem, "description")}");
    Console.WriteLine($"       • BaseCalcul : {GetPropertyType(firstItem, "baseCalcul")}");
    Console.WriteLine($"       • Taux : {GetPropertyType(firstItem, "taux")}");
    Console.WriteLine($"       • MontantValeur : {GetPropertyType(firstItem, "montantValeur")}");
    Console.WriteLine($"       • Plafond : {GetPropertyType(firstItem, "plafond")}");
    Console.WriteLine($"       • Seuil : {GetPropertyType(firstItem, "seuil")}");
    Console.WriteLine($"       • IsIrpp : {GetPropertyType(firstItem, "isIrpp")}");
    Console.WriteLine($"       • IsTcs : {GetPropertyType(firstItem, "isTcs")}");
    Console.WriteLine($"       • IsCnss : {GetPropertyType(firstItem, "isCnss")}");
    Console.WriteLine($"       • IsCnamgs : {GetPropertyType(firstItem, "isCnamgs")}");
    Console.WriteLine($"       • RegleCalcul : {GetPropertyType(firstItem, "regleCalcul")}");
    Console.WriteLine($"       • RegleMetier : {GetPropertyType(firstItem, "regleMetier")}");
    Console.WriteLine($"       • RegleMetierLabel : {GetPropertyType(firstItem, "regleMetierLabel")}");
    Console.WriteLine($"       • ParametresAssocies : {GetPropertyType(firstItem, "parametresAssocies")}");
    Console.WriteLine($"       • ReferenceLegaleId : {GetPropertyType(firstItem, "referenceLegaleId")}");
    Console.WriteLine($"       • ReferenceLegaleTitre : {GetPropertyType(firstItem, "referenceLegaleTitre")}");
});

var testCode = $"TEST_RUB_{DateTime.Now:HHmmss}";
await Test("E.2 POST /payroll-items (créer avec champs optionnels)", async () =>
{
    var payload = new
    {
        code = testCode,
        labelFr = "Rubrique Intégration Optionnelle",
        labelEn = "Optional Integration Rubrique",
        classification = "GAIN_IMP",
        template = "amount",
        section = "GAIN_IMP",
        displayOrder = 999,
        printOnPayslip = true,
        formulaCode = (string?)null,
        legacyCodes = new List<string> { "OLD1", "OLD2" },
        categorieCollege = "Execution",
        description = "Description de test",
        baseCalcul = "Salaire de base",
        taux = 12.5m,
        montantValeur = 150000m,
        plafond = 500000m,
        seuil = "10000",
        isIrpp = true,
        isTcs = false,
        isCnss = true,
        isCnamgs = false,
        regleCalcul = "BASE * TAUX",
        regleMetier = "EXTERNE",
        regleMetierLabel = "Calcul de charge",
        parametresAssocies = new { min_age = 18, max_age = 60 },
        referenceLegaleId = (long?)null
    };

    var resp = await http.PostAsJsonAsync("/v1/payroll-items", payload);
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}, Body: {body}");
    
    if (resp.StatusCode != HttpStatusCode.Created)
        throw new Exception($"Attendu 201 Created, reçu {(int)resp.StatusCode}: {body}");
});

await Test("E.3 GET /payroll-items/{code} (vérifier insertion et valeurs)", async () =>
{
    var resp = await http.GetAsync($"/v1/payroll-items/{testCode}");
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}");
    resp.EnsureSuccessStatusCode();

    var doc = JsonDocument.Parse(body);
    var item = doc.RootElement;
    
    AssertEqual(item.GetProperty("categorieCollege").GetString(), "Execution", "CategorieCollege");
    AssertEqual(item.GetProperty("description").GetString(), "Description de test", "Description");
    AssertEqual(item.GetProperty("baseCalcul").GetString(), "Salaire de base", "BaseCalcul");
    AssertEqual(item.GetProperty("taux").GetDecimal(), 12.5m, "Taux");
    AssertEqual(item.GetProperty("montantValeur").GetDecimal(), 150000m, "MontantValeur");
    AssertEqual(item.GetProperty("plafond").GetDecimal(), 500000m, "Plafond");
    AssertEqual(item.GetProperty("seuil").GetString(), "10000", "Seuil");
    AssertEqual(item.GetProperty("isIrpp").GetBoolean(), true, "IsIrpp");
    AssertEqual(item.GetProperty("isTcs").GetBoolean(), false, "IsTcs");
    AssertEqual(item.GetProperty("isCnss").GetBoolean(), true, "IsCnss");
    AssertEqual(item.GetProperty("isCnamgs").GetBoolean(), false, "IsCnamgs");
    AssertEqual(item.GetProperty("regleCalcul").GetString(), "BASE * TAUX", "RegleCalcul");
    AssertEqual(item.GetProperty("regleMetier").GetString(), "EXTERNE", "RegleMetier");
    AssertEqual(item.GetProperty("regleMetierLabel").GetString(), "Calcul de charge", "RegleMetierLabel");
    
    Console.WriteLine("     ✅ Toutes les valeurs insérées correspondent parfaitement.");
});

await Test("E.4 PUT /payroll-items/{code} (modifier les valeurs optionnelles)", async () =>
{
    var payload = new
    {
        labelFr = "Rubrique Intégration Optionnelle Modifiée",
        labelEn = "Optional Integration Rubrique Modified",
        classification = "GAIN_NIMP",
        template = "amount",
        section = "GAIN_NIMP",
        displayOrder = 999,
        printOnPayslip = false,
        formulaCode = (string?)null,
        legacyCodes = new List<string> { "OLD_MOD" },
        categorieCollege = "Cadre",
        description = "Description modifiée",
        baseCalcul = "Nouveau calcul",
        taux = 15.0m,
        montantValeur = 200000m,
        plafond = 800000m,
        seuil = "20000",
        isIrpp = false,
        isTcs = true,
        isCnss = false,
        isCnamgs = true,
        regleCalcul = "VALEUR",
        regleMetier = "INTERNE",
        regleMetierLabel = "Calcul fixe",
        parametresAssocies = new { min_age = 21 },
        referenceLegaleId = (long?)null
    };

    var resp = await http.PutAsJsonAsync($"/v1/payroll-items/{testCode}", payload);
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}");
    
    if (resp.StatusCode != HttpStatusCode.NoContent)
        throw new Exception($"Attendu 204 NoContent, reçu {(int)resp.StatusCode}");
});

await Test("E.5 GET /payroll-items/{code} (vérifier modifications)", async () =>
{
    var resp = await http.GetAsync($"/v1/payroll-items/{testCode}");
    var body = await resp.Content.ReadAsStringAsync();
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}");
    resp.EnsureSuccessStatusCode();

    var doc = JsonDocument.Parse(body);
    var item = doc.RootElement;
    
    AssertEqual(item.GetProperty("categorieCollege").GetString(), "Cadre", "CategorieCollege");
    AssertEqual(item.GetProperty("description").GetString(), "Description modifiée", "Description");
    AssertEqual(item.GetProperty("baseCalcul").GetString(), "Nouveau calcul", "BaseCalcul");
    AssertEqual(item.GetProperty("taux").GetDecimal(), 15.0m, "Taux");
    AssertEqual(item.GetProperty("montantValeur").GetDecimal(), 200000m, "MontantValeur");
    AssertEqual(item.GetProperty("plafond").GetDecimal(), 800000m, "Plafond");
    AssertEqual(item.GetProperty("seuil").GetString(), "20000", "Seuil");
    AssertEqual(item.GetProperty("isIrpp").GetBoolean(), false, "IsIrpp");
    AssertEqual(item.GetProperty("isTcs").GetBoolean(), true, "IsTcs");
    AssertEqual(item.GetProperty("isCnss").GetBoolean(), false, "IsCnss");
    AssertEqual(item.GetProperty("isCnamgs").GetBoolean(), true, "IsCnamgs");
    AssertEqual(item.GetProperty("regleCalcul").GetString(), "VALEUR", "RegleCalcul");
    AssertEqual(item.GetProperty("regleMetier").GetString(), "INTERNE", "RegleMetier");
    AssertEqual(item.GetProperty("regleMetierLabel").GetString(), "Calcul fixe", "RegleMetierLabel");
    
    Console.WriteLine("     ✅ Toutes les valeurs modifiées correspondent parfaitement.");
});

await Test("E.6 DELETE /payroll-items/{code} (nettoyage)", async () =>
{
    var resp = await http.DeleteAsync($"/v1/payroll-items/{testCode}");
    Console.WriteLine($"     → Status: {(int)resp.StatusCode}");
    
    if (resp.StatusCode != HttpStatusCode.NoContent)
        throw new Exception($"Attendu 204, reçu {(int)resp.StatusCode}");
});

Console.WriteLine();

// ═══════════════════════════════════════════════════════════════════
// NETTOYAGE BASE DE DONNÉES (PARTIE 1)
// ═══════════════════════════════════════════════════════════════════
Console.WriteLine("═══════════════════════════════════════════════════════");
Console.WriteLine("  NETTOYAGE DES ENREGISTREMENTS DE TEST");
Console.WriteLine("═══════════════════════════════════════════════════════");

try
{
    await using var conn = new NpgsqlConnection(pgConnStr);
    await conn.OpenAsync();

    if (createdGridId > 0)
    {
        var rows = await conn.ExecuteAsync("DELETE FROM core.salary_grid WHERE id = @Id", new { Id = createdGridId });
        Console.WriteLine($"🗑️ Salary Grid Entry (ID: {createdGridId}) supprimée de la base : {rows} ligne(s)");
    }
}
catch (Exception ex)
{
    Console.WriteLine($"⚠️ Erreur lors du nettoyage : {ex.Message}");
}

Console.WriteLine();

// ═══════════════════════════════════════════════════════════════════
// RAPPORT FINAL
// ═══════════════════════════════════════════════════════
Console.WriteLine("═══════════════════════════════════════════════════════");
Console.WriteLine($"  RAPPORT FINAL : {passed} ✅ passé(s), {failed} ❌ échoué(s)");
Console.WriteLine("═══════════════════════════════════════════════════════");

if (errors.Count > 0)
{
    Console.WriteLine();
    Console.WriteLine("  DÉTAIL DES ÉCHECS :");
    foreach (var e in errors)
        Console.WriteLine($"  ❌ {e}");
}

Console.WriteLine();
return failed > 0 ? 1 : 0;

// ── Helpers ─────────────────────────────────────────────────────
async Task Test(string name, Func<Task> action)
{
    Console.WriteLine($"  📋 {name}");
    try
    {
        await action();
        Console.WriteLine($"     ✅ PASS");
        passed++;
    }
    catch (Exception ex)
    {
        Console.WriteLine($"     ❌ FAIL : {ex.Message}");
        errors.Add($"{name} → {ex.Message}");
        failed++;
    }
}

string Truncate(string s, int max) => s.Length <= max ? s : s[..max] + "...";

string GetPropertyType(JsonElement el, string name)
{
    if (el.TryGetProperty(name, out var p))
    {
        return p.ValueKind.ToString();
    }
    return "ABSENT";
}

void AssertEqual<T>(T actual, T expected, string name)
{
    if (!EqualityComparer<T>.Default.Equals(actual, expected))
    {
        throw new Exception($"Vérification échouée pour '{name}' : Attendu '{expected}', Reçu '{actual}'");
    }
}
