using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class PayrollItemsIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public PayrollItemsIntegrationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth(string role = "ADMIN_SIRH")
    {
        var client = _factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureTestServices(services =>
            {
                services.AddAuthentication(TestAuthHandler.AuthenticationScheme)
                    .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(
                        TestAuthHandler.AuthenticationScheme, options => { });
            });
        }).CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
        });

        client.DefaultRequestHeaders.Add("X-Test-Role", role);
        return client;
    }

    [Fact]
    public async Task GetPayrollItems_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/payroll-items");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetPayrollItemByCode_NotFound_Returns404()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/payroll-items/NOT_EXIST_CODE_999");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreateAndGetPayrollItem_ReturnsCreatedAndOk()
    {
        var client = CreateClientWithAuth();
        var code = "TEST_ITEM_001";
        var req = new CreatePayrollItemRequest(
            Code: code,
            LabelFr: "Test Item",
            LabelEn: null,
            Classification: "GAIN_IMP",
            Template: "amount",
            Section: "GAIN_IMP",
            DisplayOrder: 10,
            PrintOnPayslip: true,
            FormulaCode: null,
            LegacyCodes: new List<string>()
        );

        // Delete first if it already exists from a previous test run
        await client.DeleteAsync($"/v1/payroll-items/{code}");

        var postResponse = await client.PostAsJsonAsync("/v1/payroll-items", req);
        Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);

        var getResponse = await client.GetAsync($"/v1/payroll-items/{code}");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        
        var dto = await getResponse.Content.ReadFromJsonAsync<PayrollItemDto>();
        Assert.NotNull(dto);
        Assert.Equal(code, dto.Code);
    }

    [Fact]
    public async Task UpdatePayrollItem_ReturnsNoContent()
    {
        var client = CreateClientWithAuth();
        var code = "TEST_ITEM_002";
        
        await client.DeleteAsync($"/v1/payroll-items/{code}");

        var reqCreate = new CreatePayrollItemRequest(
            Code: code, LabelFr: "Test 2", LabelEn: null, Classification: "GAIN_IMP", 
            Template: "amount", Section: "GAIN_IMP", DisplayOrder: 1, PrintOnPayslip: true, FormulaCode: null, LegacyCodes: null);
        await client.PostAsJsonAsync("/v1/payroll-items", reqCreate);

        var reqUpdate = new UpdatePayrollItemRequest(
            LabelFr: "Test 2 Updated", LabelEn: null, Classification: "GAIN_IMP", 
            Template: "amount", Section: "GAIN_IMP", DisplayOrder: 2, PrintOnPayslip: false, FormulaCode: null, LegacyCodes: null);
        
        var putResponse = await client.PutAsJsonAsync($"/v1/payroll-items/{code}", reqUpdate);
        Assert.Equal(HttpStatusCode.NoContent, putResponse.StatusCode);

        var getResponse = await client.GetAsync($"/v1/payroll-items/{code}");
        var dto = await getResponse.Content.ReadFromJsonAsync<PayrollItemDto>();
        
        Assert.NotNull(dto);
        Assert.Equal("Test 2 Updated", dto.LabelFr);
        Assert.False(dto.PrintOnPayslip);
    }

    [Fact]
    public async Task PatchPayrollItemStatus_ReturnsNoContent()
    {
        var client = CreateClientWithAuth();
        var code = "TEST_ITEM_STATUS";
        
        await client.DeleteAsync($"/v1/payroll-items/{code}");

        var reqCreate = new CreatePayrollItemRequest(
            Code: code, LabelFr: "Test Status", LabelEn: null, Classification: "GAIN_IMP", 
            Template: "amount", Section: "GAIN_IMP", DisplayOrder: 1, PrintOnPayslip: true, FormulaCode: null, LegacyCodes: null);
        await client.PostAsJsonAsync("/v1/payroll-items", reqCreate);

        // Deactivate
        var patchResp = await client.PatchAsJsonAsync($"/v1/payroll-items/{code}/status", false);
        Assert.Equal(HttpStatusCode.NoContent, patchResp.StatusCode);

        var getResponse = await client.GetAsync($"/v1/payroll-items/{code}");
        var dto = await getResponse.Content.ReadFromJsonAsync<PayrollItemDto>();
        Assert.NotNull(dto);
        Assert.False(dto.IsActive);

        // Reactivate
        patchResp = await client.PatchAsJsonAsync($"/v1/payroll-items/{code}/status", true);
        Assert.Equal(HttpStatusCode.NoContent, patchResp.StatusCode);

        getResponse = await client.GetAsync($"/v1/payroll-items/{code}");
        dto = await getResponse.Content.ReadFromJsonAsync<PayrollItemDto>();
        Assert.NotNull(dto);
        Assert.True(dto.IsActive);

        // Cleanup
        await client.DeleteAsync($"/v1/payroll-items/{code}");
    }

    [Fact]
    public async Task DeletePayrollItem_ReturnsNoContent()
    {
        var client = CreateClientWithAuth();
        var code = "TEST_ITEM_DEL";

        await client.DeleteAsync($"/v1/payroll-items/{code}");

        var reqCreate = new CreatePayrollItemRequest(
            Code: code, LabelFr: "Test Del", LabelEn: null, Classification: "GAIN_IMP", 
            Template: "amount", Section: "GAIN_IMP", DisplayOrder: 1, PrintOnPayslip: true, FormulaCode: null, LegacyCodes: null);
        await client.PostAsJsonAsync("/v1/payroll-items", reqCreate);

        var delResponse = await client.DeleteAsync($"/v1/payroll-items/{code}");
        Assert.Equal(HttpStatusCode.NoContent, delResponse.StatusCode);

        var getResponse = await client.GetAsync($"/v1/payroll-items/{code}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task ExportXml_ReturnsXmlFile()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/payroll-items/export");
        
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/xml", response.Content.Headers.ContentType?.MediaType);
        
        var xmlContent = await response.Content.ReadAsStringAsync();
        Assert.Contains("<Rubriques", xmlContent);
    }

    [Fact]
    public async Task ImportXml_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        
        var xmlData = @"<?xml version=""1.0"" encoding=""utf-8""?>
<Rubriques>
  <Rubrique code=""TEST_IMPORT_001"">
    <LabelFr>Test Import</LabelFr>
    <Classification>GAIN_IMP</Classification>
    <Template>amount</Template>
    <Section>GAIN_IMP</Section>
    <DisplayOrder>5</DisplayOrder>
    <PrintOnPayslip>true</PrintOnPayslip>
  </Rubrique>
</Rubriques>";

        using var content = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(Encoding.UTF8.GetBytes(xmlData));
        fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse("application/xml");
        content.Add(fileContent, "file", "import.xml");

        var response = await client.PostAsync("/v1/payroll-items/import", content);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        
        // Verify it was created
        var getResponse = await client.GetAsync("/v1/payroll-items/TEST_IMPORT_001");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
    }
}
