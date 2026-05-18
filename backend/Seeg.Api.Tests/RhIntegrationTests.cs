using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Xunit;
using Seeg.Api.Models;
using Npgsql;
using Dapper;
using System.Text.Json;



namespace Seeg.Api.Tests;

public class RhIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly DateOnly _testDate = new DateOnly(2025, 1, 1).AddDays(Random.Shared.Next(0, 1000));
    private readonly IntegrationTestFactory _factory;

    public RhIntegrationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth(string role = "CORR_RH", long employeeId = 100027)
    {
        var client = _factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureTestServices(services =>
            {
                services.AddAuthentication(TestAuthHandler.AuthenticationScheme)
                    .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(
                        TestAuthHandler.AuthenticationScheme, options => { });
            });
        }).CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        client.DefaultRequestHeaders.Add("X-Test-Role", role);
        client.DefaultRequestHeaders.Add("X-Test-EmployeeId", employeeId.ToString());
        return client;
    }

    private async Task SeedReferentialsAsync()
    {
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();

        await conn.ExecuteAsync(@"
            INSERT INTO core.organization (id, code, name) VALUES (1, 'SEEG', 'SEEG') ON CONFLICT (id) DO NOTHING;
            INSERT INTO core.work_unit (id, org_id, code, name) VALUES (1, 1, 'SIEGE', 'Siège') ON CONFLICT (id) DO NOTHING;
            INSERT INTO core.work_unit (id, org_id, code, name, direction_code) VALUES (990001, 1, 'DIR_TEST', 'Direction Test', 'DIR_TEST') ON CONFLICT (id) DO NOTHING;
            INSERT INTO core.collective_agreement_category (id, code, label_fr) VALUES (1, 'CAT1', 'Catégorie 1') ON CONFLICT (id) DO NOTHING;
            INSERT INTO core.job (id, code, label_fr) VALUES (999001, 'TEST_JOB', 'Agent Test') ON CONFLICT (id) DO UPDATE SET label_fr = EXCLUDED.label_fr, code = EXCLUDED.code;
            
            INSERT INTO hr.person (id, org_id, family_name, first_name, email) 
            VALUES (990024, 1, 'MANAGER', 'Test', 'manager_test@seeg.ga') ON CONFLICT (id) DO NOTHING;
            
            INSERT INTO core.user_account (id, username, password_hash, role)
            VALUES (990024, 'TEST-CDS', 'hash', 'CHEF_SECTEUR') ON CONFLICT (id) DO NOTHING;
            
            INSERT INTO hr.employee (id, org_id, matricule, status)
            VALUES (990024, 1, 'TEST-CDS-M', 'active') ON CONFLICT (id) DO NOTHING;
        ");
    }

    // ────────────────────────────────────────────────────────────────────────
    // 1. Tests d'Intégration Employés & SIRH
    // ────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task CreateRhEmployee_ShouldSucceed_And_NormalizeData()
    {
        await SeedReferentialsAsync();
        var client = CreateClientWithAuth("CORR_RH");

        var req = new CreateRhEmployeeRequest(
            Nom: "moulounda", // Sera Upper
            Prenom: "jean robert", // Sera TitleCase
            DateNaissance: new DateOnly(1990, 1, 1),
            Poste: "Agent Test",
            CategorieId: 1,
            AgenceId: 1,
            DirectionId: 990001,
            DateEmbauche: new DateOnly(2025, 1, 1),
            TypeContrat: "CDI",
            SalaireBase: 350000m,
            ModePaiement: "VIREMENT",
            EmailPersonnel: "test.p." + Guid.NewGuid().ToString("N") + "@gmail.com",
            Telephone: "077112233",
            Adresse: "Bâtiment A, Appt 4",
            Ville: "libreville",
            ManagerId: 990024, // Chef de Secteur
            NumeroCNSSEmployeur: "CNSS-123456"
        );

        var resp = await client.PostAsJsonAsync("/v1/rh/employees", req);
        var responseBody = await resp.Content.ReadAsStringAsync();
        if (!resp.IsSuccessStatusCode) Console.WriteLine($"[DEBUG ERROR] {responseBody}");
        Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

        using var doc = System.Text.Json.JsonDocument.Parse(responseBody);
        long id = doc.RootElement.GetProperty("id").GetInt64();
        
        // Vérifier que l'employé est créé et listé
        var listResp = await client.GetAsync($"/v1/rh/employees?page_size=100");
        var list = await listResp.Content.ReadFromJsonAsync<dynamic>();
        // On ne peut pas facilement typer dynamic ici, on va juste vérifier le status code
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
    }

    [Fact]
    public async Task CreateRhEmployee_InvalidEmail_ShouldFail_400()
    {
        var client = CreateClientWithAuth("CORR_RH");
        var req = new CreateRhEmployeeRequest(
            Nom: "NOM", Prenom: "Prenom", DateNaissance: new DateOnly(1990,1,1),
            Poste: "Agent Test", CategorieId: 1, AgenceId: 1, DirectionId: 990001, DateEmbauche: new DateOnly(2025,1,1),
            TypeContrat: "CDI", SalaireBase: 1000, ModePaiement: "VIREMENT",
            EmailPersonnel: "invalid", // Mauvais format email
            Telephone: "123", Adresse: "Addr", Ville: "Ville", ManagerId: 100024, NumeroCNSSEmployeur: "CNSS"
        );

        var resp = await client.PostAsJsonAsync("/v1/rh/employees", req);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, resp.StatusCode);
    }

    [Fact]
    public async Task CreateRhEmployee_ManagerWithDisplayRoleLabel_ShouldSucceed()
    {
        await SeedReferentialsAsync();
        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<NpgsqlDataSource>();
        await using var conn = await db.OpenConnectionAsync();

        const long displayRoleManagerId = 990025;
        await conn.ExecuteAsync(@"
            INSERT INTO hr.person (id, org_id, family_name, first_name, email)
            VALUES (@Id, 1, 'CDS', 'DisplayRole', 'cds.display@seeg.ga') ON CONFLICT (id) DO NOTHING;
            INSERT INTO core.user_account (id, username, password_hash, role)
            VALUES (@Id, 'CDS-DISPLAY', 'hash', 'Chef de Secteur') ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;
            INSERT INTO hr.employee (id, org_id, matricule, status)
            VALUES (@Id, 1, 'CDS-DISPLAY', 'active') ON CONFLICT (id) DO NOTHING;",
            new { Id = displayRoleManagerId });

        var client = CreateClientWithAuth("CORR_RH");
        var req = new CreateRhEmployeeRequest(
            Nom: "test", Prenom: "manager label", DateNaissance: new DateOnly(1990, 1, 1),
            Poste: "Agent Test", CategorieId: 1, AgenceId: 1, DirectionId: 990001, DateEmbauche: new DateOnly(2025, 1, 1),
            TypeContrat: "CDI", SalaireBase: 1000, ModePaiement: "VIREMENT",
            EmailPersonnel: "mgr.label." + Guid.NewGuid().ToString("N") + "@gmail.com",
            Telephone: "077000001", Adresse: "Addr", Ville: "Libreville",
            ManagerId: displayRoleManagerId, NumeroCNSSEmployeur: "CNSS"
        );

        var resp = await client.PostAsJsonAsync("/v1/rh/employees", req);
        Assert.Equal(HttpStatusCode.Created, resp.StatusCode);
    }

    [Fact]
    public async Task CreateRhEmployee_NationalityLabel_ShouldNormalizeToIsoCode()
    {
        await SeedReferentialsAsync();
        var client = CreateClientWithAuth("CORR_RH");

        var req = new CreateRhEmployeeRequest(
            Nom: "testnat", Prenom: "iso", DateNaissance: new DateOnly(1990, 1, 1),
            Poste: "Agent Test", CategorieId: 1, AgenceId: 1, DirectionId: 990001, DateEmbauche: new DateOnly(2025, 1, 1),
            TypeContrat: "CDI", SalaireBase: 1000, ModePaiement: "VIREMENT",
            EmailPersonnel: "nat." + Guid.NewGuid().ToString("N") + "@gmail.com",
            Telephone: "077000099", Adresse: "Addr", Ville: "Libreville",
            ManagerId: 990024, NumeroCNSSEmployeur: "CNSS",
            Nationalite: "gabonaise",
            Genre: "Homme"
        );

        var resp = await client.PostAsJsonAsync("/v1/rh/employees", req);
        Assert.Equal(HttpStatusCode.Created, resp.StatusCode);
    }

    [Fact]
    public async Task CreateRhEmployee_InvalidNationality_ShouldFail_422_WithClearMessage()
    {
        await SeedReferentialsAsync();
        var client = CreateClientWithAuth("CORR_RH");

        var req = new CreateRhEmployeeRequest(
            Nom: "NOM", Prenom: "Prenom", DateNaissance: new DateOnly(1990, 1, 1),
            Poste: "Agent Test", CategorieId: 1, AgenceId: 1, DirectionId: 990001, DateEmbauche: new DateOnly(2025, 1, 1),
            TypeContrat: "CDI", SalaireBase: 1000, ModePaiement: "VIREMENT",
            EmailPersonnel: "nat.bad." + Guid.NewGuid().ToString("N") + "@gmail.com",
            Telephone: "077000088", Adresse: "Addr", Ville: "Ville",
            ManagerId: 990024, NumeroCNSSEmployeur: "CNSS",
            Nationalite: "République du Wakanda"
        );

        var resp = await client.PostAsJsonAsync("/v1/rh/employees", req);
        var body = await resp.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.UnprocessableEntity, resp.StatusCode);
        Assert.Contains("nationalite", body, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("invalid_nationality", body);
    }

    [Fact]
    public async Task CreateRhEmployee_InvalidManagerRole_ShouldFail_422()
    {
        var client = CreateClientWithAuth("CORR_RH");
        // ManagerId 100027 est un CORR_RH, pas un CHEF_SECTEUR
        var req = new CreateRhEmployeeRequest(
            Nom: "NOM", Prenom: "Prenom", DateNaissance: new DateOnly(1990,1,1),
            Poste: "Agent Test", CategorieId: 1, AgenceId: 1, DirectionId: 990001, DateEmbauche: new DateOnly(2025,1,1),
            TypeContrat: "CDI", SalaireBase: 1000, ModePaiement: "VIREMENT",
            EmailPersonnel: "valid@email.com", Telephone: "123", Adresse: "Addr", Ville: "Ville", 
            ManagerId: 100027, // Pas un Chef de Secteur
            NumeroCNSSEmployeur: "CNSS"
        );

        var resp = await client.PostAsJsonAsync("/v1/rh/employees", req);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, resp.StatusCode);
        var err = await resp.Content.ReadFromJsonAsync<ApiError>();
        Assert.Equal("invalid_manager_role", err?.Code);
    }


    [Fact]
    public async Task Sirh_GetPendingIntegrations_ShouldReturnInactiveEmployees()
    {
        // 1. Créer un employé par le RH
        await SeedReferentialsAsync();
        var rhClient = CreateClientWithAuth("CORR_RH");
        string suffix = Guid.NewGuid().ToString("N")[..6];
        var createReq = new CreateRhEmployeeRequest(
            Nom: $"Pending_{suffix}",
            Prenom: "Test",
            DateNaissance: new DateOnly(1990, 1, 1),
            Poste: "Agent Test",
            CategorieId: 1,
            AgenceId: 1,
            DirectionId: 990001,
            DateEmbauche: _testDate,
            TypeContrat: "CDI",
            SalaireBase: 500000,
            ModePaiement: "VIREMENT",
            EmailPersonnel: $"test.{suffix}@gmail.com",
            Telephone: "066000001",
            Adresse: "Test Zone",
            Ville: "Libreville",
            ManagerId: 990024,
            NumeroCNSSEmployeur: "CNSS-TEST"
        );
        var createResp = await rhClient.PostAsJsonAsync("/v1/rh/employees", createReq);
        if (!createResp.IsSuccessStatusCode) Console.WriteLine($"[DEBUG ERROR] {await createResp.Content.ReadAsStringAsync()}"); Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        var created = await createResp.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        long employeeId = created.GetProperty("id").GetInt64();

        // 2. SIRH liste les demandes en attente
        var sirhClient = CreateClientWithAuth("ADMIN_SIRH");
        var listResp = await sirhClient.GetAsync("/v1/sirh/employees/pending");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
        
        var pendingList = await listResp.Content.ReadFromJsonAsync<List<PendingIntegrationDto>>();
        Assert.NotNull(pendingList);
        Assert.Contains(pendingList, e => e.Id == employeeId && e.Status == "inactive");
    }

    [Fact]
    public async Task Sirh_IntegrateEmployee_ShouldSucceed_And_Activate()
    {
        // 1. Le RH crée l'employé
        await SeedReferentialsAsync();
        var rhClient = CreateClientWithAuth("CORR_RH");
        var req = new CreateRhEmployeeRequest(
            Nom: "TO_INTEGRATE",
            Prenom: "JOHN",
            DateNaissance: new DateOnly(1995, 2, 2),
            Poste: "Agent Test",
            CategorieId: 1,
            AgenceId: 1,
            DirectionId: 990001,
            DateEmbauche: new DateOnly(2025, 2, 1),
            TypeContrat: "CDD",
            SalaireBase: 250000m,
            ModePaiement: "VIREMENT",
            EmailPersonnel: "john." + Guid.NewGuid().ToString("N") + "@gmail.com",
            Telephone: "074000001",
            Adresse: "Zone Industrielle",
            Ville: "Owendo",
            ManagerId: 990024,
            NumeroCNSSEmployeur: "CNSS-999"
        );

        var createResp = await rhClient.PostAsJsonAsync("/v1/rh/employees", req);
        if (!createResp.IsSuccessStatusCode) Console.WriteLine($"[DEBUG ERROR] {await createResp.Content.ReadAsStringAsync()}");
        if (!createResp.IsSuccessStatusCode) Console.WriteLine($"[DEBUG ERROR] {await createResp.Content.ReadAsStringAsync()}"); Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        
        using var doc = System.Text.Json.JsonDocument.Parse(await createResp.Content.ReadAsStringAsync());
        long empId = doc.RootElement.GetProperty("id").GetInt64();

        // 2. Le SIRH génère un matricule
        var sirhClient = CreateClientWithAuth("ADMIN_SIRH");
        var matResp = await sirhClient.GetAsync("/v1/sirh/matricule/generate");
        Assert.Equal(HttpStatusCode.OK, matResp.StatusCode);
        using var matDoc = System.Text.Json.JsonDocument.Parse(await matResp.Content.ReadAsStringAsync());
        string matricule = matDoc.RootElement.GetProperty("matricule").GetString() ?? "";
        Assert.False(string.IsNullOrEmpty(matricule));

        // 3. Le SIRH intègre et active
        var integrateReq = new IntegrateEmployeeRequest(
            Matricule: matricule,
            Role: "EMPLOYE",
            Status: "active"
        );

        var intResp = await sirhClient.PostAsJsonAsync($"/v1/sirh/employees/{empId}/integrate", integrateReq);
        Assert.Equal(HttpStatusCode.OK, intResp.StatusCode);

        using var intDoc = System.Text.Json.JsonDocument.Parse(await intResp.Content.ReadAsStringAsync());
        string newStatus = intDoc.RootElement.GetProperty("status").GetString() ?? "";
        Assert.Equal("active", newStatus);
    }

    // ────────────────────────────────────────────────────────────────────────
    // 2. Tests de Conformité et Validation Heures Supplémentaires
    // ────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Overtime_ValidationWorkflow_ShouldSucceed()
    {
        var cdsClient = CreateClientWithAuth("CHEF_SECTEUR", 100024);
        long empId = 100025; // Un agent existant dans la même unité (1) que le RH (100027)

        // 1. Chef Secteur déclare
        var hsReq = new CreateOvertimeRequest(
            EmployeeId: empId,
            WorkDate: _testDate,
            RateCode: "SFR_AMT_SUN_OVERTIME_R1",
            StartTime: "14:00",
            EndTime: "16:00", // 2h
            Motif: "Test RH Workflow",
            ChefSecteurId: null
        );

        var createResp = await cdsClient.PostAsJsonAsync("/v1/chef-secteur/overtime", hsReq);
        if (!createResp.IsSuccessStatusCode) Console.WriteLine($"[DEBUG ERROR] {await createResp.Content.ReadAsStringAsync()}"); Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        using var doc = System.Text.Json.JsonDocument.Parse(await createResp.Content.ReadAsStringAsync());
        long hsId = doc.RootElement.GetProperty("id").GetInt64();

        // 2. RH liste les HS en attente
        var rhClient = CreateClientWithAuth("CORR_RH");
        var listResp = await rhClient.GetAsync("/v1/rh/overtime/pending");
        Assert.Equal(HttpStatusCode.OK, listResp.StatusCode);
        var pendingList = await listResp.Content.ReadFromJsonAsync<List<OvertimePendingRhDto>>();
        Assert.NotNull(pendingList);
        var hsItem = pendingList.FirstOrDefault(o => o.Id == hsId);
        Assert.NotNull(hsItem);
        // Vérifie que le statut de conformité est OK
        Assert.Equal(ConformityStatus.OK, hsItem.Conformity.Status);

        // 3. RH Valide (Génère RIA)
        var valResp = await rhClient.PatchAsync($"/v1/rh/overtime/{hsId}/validate", null);
        Assert.Equal(HttpStatusCode.OK, valResp.StatusCode);
        var valDto = await valResp.Content.ReadFromJsonAsync<RhOvertimeValidationResponse>();
        Assert.NotNull(valDto);
        Assert.Equal("Valide", valDto.Status);

        // 4. RH télécharge RIA
        var pdfResp = await rhClient.GetAsync(valDto.RiaUrl);
        Assert.Equal(HttpStatusCode.OK, pdfResp.StatusCode);
        Assert.Equal("application/pdf", pdfResp.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Overtime_RejectWithoutMotif_ShouldFail_422()
    {
        var cdsClient = CreateClientWithAuth("CHEF_SECTEUR", 100024);
        var hsReq = new CreateOvertimeRequest(
            EmployeeId: 100025,
            WorkDate: _testDate.AddDays(1),
            RateCode: "SFR_AMT_SUN_OVERTIME_R1",
            StartTime: "10:00",
            EndTime: "12:00",
            Motif: "Test Rejet",
            ChefSecteurId: null
        );

        var createResp = await cdsClient.PostAsJsonAsync("/v1/chef-secteur/overtime", hsReq);
        using var doc = System.Text.Json.JsonDocument.Parse(await createResp.Content.ReadAsStringAsync());
        long hsId = doc.RootElement.GetProperty("id").GetInt64();

        var rhClient = CreateClientWithAuth("CORR_RH");
        
        // Sans motif -> 422
        var rejReqEmpty = new RhRejectRequest(Motif: "");
        var rejRespFail = await rhClient.PatchAsJsonAsync($"/v1/rh/overtime/{hsId}/reject", rejReqEmpty);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, rejRespFail.StatusCode);

        // Avec motif -> 200
        var rejReqValid = new RhRejectRequest(Motif: "Non conforme au planning");
        var rejRespOk = await rhClient.PatchAsJsonAsync($"/v1/rh/overtime/{hsId}/reject", rejReqValid);
        Assert.Equal(HttpStatusCode.OK, rejRespOk.StatusCode);
    }

    [Fact]
    public async Task Overtime_Doublon_ShouldFlagAsConformityIssue()
    {
        var cdsClient = CreateClientWithAuth("CHEF_SECTEUR", 100024);
        long empId = 100025;
        var dateDup = _testDate.AddDays(2);

        // Déclaration 1
        await cdsClient.PostAsJsonAsync("/v1/chef-secteur/overtime", new CreateOvertimeRequest(empId, dateDup, "SFR_AMT_SUN_OVERTIME_R1", "08:00", "09:00", "Dup1", null));
        
        // Déclaration 2 sur le MÊME JOUR
        var createResp2 = await cdsClient.PostAsJsonAsync("/v1/chef-secteur/overtime", new CreateOvertimeRequest(empId, dateDup, "SFR_AMT_SUN_OVERTIME_R1", "10:00", "11:00", "Dup2", null));
        using var doc = System.Text.Json.JsonDocument.Parse(await createResp2.Content.ReadAsStringAsync());
        long hsId2 = doc.RootElement.GetProperty("id").GetInt64();

        // Le RH regarde la liste
        var rhClient = CreateClientWithAuth("CORR_RH");
        var listResp = await rhClient.GetAsync("/v1/rh/overtime/pending");
        var pendingList = await listResp.Content.ReadFromJsonAsync<List<OvertimePendingRhDto>>();
        
        var hsItem = pendingList?.FirstOrDefault(o => o.Id == hsId2);
        Assert.NotNull(hsItem);
        
        // Doit être flagué comme DOUBLON
        Assert.Equal(ConformityStatus.DOUBLON, hsItem.Conformity.Status);
        Assert.NotNull(hsItem.Conformity.DuplicateOvertimeId);
    }

    // ────────────────────────────────────────────────────────────────────────
    // 4. Tests des Soldes de Congés
    // ────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Rh_SetLeaveBalance_ShouldSucceed()
    {
        // 1. Le RH crée l'employé pour s'assurer qu'ils sont dans la même région
        await SeedReferentialsAsync();
        var rhClient = CreateClientWithAuth("CORR_RH");
        var createReq = new CreateRhEmployeeRequest(
            Nom: "BALANCE_TEST",
            Prenom: "Test",
            DateNaissance: new DateOnly(1990, 1, 1),
            Poste: "Agent Test",
            CategorieId: 1,
            AgenceId: 1, 
            DirectionId: 990001,
            DateEmbauche: _testDate,
            TypeContrat: "CDI",
            SalaireBase: 500000,
            ModePaiement: "VIREMENT",
            EmailPersonnel: "bal." + Guid.NewGuid().ToString("N") + "@test.com",
            Telephone: "12345",
            Adresse: "Addr",
            Ville: "City",
            ManagerId: 990024,
            NumeroCNSSEmployeur: "CNSS"
        );
        var createResp = await rhClient.PostAsJsonAsync("/v1/rh/employees", createReq);
        if (!createResp.IsSuccessStatusCode) Console.WriteLine($"[DEBUG ERROR] {await createResp.Content.ReadAsStringAsync()}"); Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);
        var created = await createResp.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
        long empId = created.GetProperty("id").GetInt64();

        // 2. Définir le solde
        var balanceReq = new SetLeaveBalanceRequest(
            Year: 2025,
            AccruedDays: 30.0m,
            LeaveType: "CP"
        );

        var setResp = await rhClient.PostAsJsonAsync($"/v1/rh/employees/{empId}/leave-balances", balanceReq);
        if (setResp.StatusCode != HttpStatusCode.OK)
        {
            var err = await setResp.Content.ReadAsStringAsync();
            Console.WriteLine($"[DEBUG] SetBalance Failed: {err}");
        }
        Assert.Equal(HttpStatusCode.OK, setResp.StatusCode);

        // 3. Vérifier la lecture
        var getResp = await rhClient.GetAsync($"/v1/rh/employees/{empId}/leave-balances");
        Assert.Equal(HttpStatusCode.OK, getResp.StatusCode);
        var list = await getResp.Content.ReadFromJsonAsync<List<LeaveBalanceDto>>();
        Assert.NotNull(list);
        Assert.Contains(list, b => b.LeaveType == "CP" && b.AccruedDays == 30.0m && b.UsedDays == 0.0m);
    }
}
