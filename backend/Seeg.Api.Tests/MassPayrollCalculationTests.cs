using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;
using Xunit;

namespace Seeg.Api.Tests;

public class MassPayrollCalculationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public MassPayrollCalculationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth(string role = "admin")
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
        return client;
    }

    [Theory]
    [InlineData(5679)] [InlineData(5305)] [InlineData(100002)] [InlineData(5089)]
    [InlineData(5317)] [InlineData(5973)] [InlineData(5958)] [InlineData(5082)]
    [InlineData(5851)] [InlineData(5665)] [InlineData(5782)] [InlineData(5406)]
    [InlineData(5780)] [InlineData(5781)] [InlineData(5701)] [InlineData(5902)]
    [InlineData(5137)] [InlineData(5635)] [InlineData(5401)] [InlineData(5994)]
    [InlineData(5989)] [InlineData(5986)] [InlineData(5907)] [InlineData(5849)]
    [InlineData(5320)] [InlineData(5146)] [InlineData(8141)] [InlineData(5328)]
    [InlineData(5298)] [InlineData(5898)] [InlineData(6052)] [InlineData(5783)]
    [InlineData(5403)] [InlineData(5790)]
    public async Task Calculate_AgentCoveringAllDimensions_ReturnsSuccess(long empId)
    {
        var client = CreateClientWithAuth();
        long periodId = 292; // Avril 2026

        // 0. Reload references (important to have rules in cache)
        await client.PostAsync("/v1/admin/refs/reload", null);

        // 1. Trigger calculation
        var empResp = await client.GetAsync($"/v1/employees/{empId}");
        var employee = await empResp.Content.ReadFromJsonAsync<EmployeeDetail>();
        string matricule = employee!.Matricule;

        var req = new PayrollTargetedCalculateRequest(2026, 4, new List<string> { matricule }, DryRun: false);
        var resp = await client.PostAsJsonAsync("/v1/payroll/calculate/targeted", req);
        Assert.Equal(HttpStatusCode.Accepted, resp.StatusCode);

        var accepted = await resp.Content.ReadFromJsonAsync<dynamic>();
        string pollUrl = accepted.pollUrl;
        
        CalculationRunSummary? run = null;
        for (int i = 0; i < 10; i++)
        {
            await Task.Delay(1000);
            var pollResult = await client.GetFromJsonAsync<dynamic>(pollUrl);
            run = System.Text.Json.JsonSerializer.Deserialize<CalculationRunSummary>(pollResult!.GetProperty("run").GetRawText(), new System.Text.Json.JsonSerializerOptions { PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase });
            if (run?.Status == "succeeded") break;
            if (run?.Status == "failed") break;
        }

        Assert.NotNull(run);
        Assert.Equal("succeeded", run.Status);
        Assert.Equal(1, run.EmployeesCount);
        Assert.Equal(0, run.ErrorCount);

        // 2. Verify PDF extraction works for this specific agent config
        // Get payslip ID
        var psResp = await client.GetAsync($"/v1/employees/{empId}/payslips");
        var payslips = await psResp.Content.ReadFromJsonAsync<Page<PayslipSummary>>();
        var payslipId = payslips!.Items.First().PayslipId;

        var pdfResp = await client.GetAsync($"/v1/payslips/{payslipId}/pdf");
        Assert.Equal(HttpStatusCode.OK, pdfResp.StatusCode);
        Assert.Equal("application/pdf", pdfResp.Content.Headers.ContentType?.MediaType);
    }
}
