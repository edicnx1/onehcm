using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class RealPayrollCalculationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public RealPayrollCalculationTests(IntegrationTestFactory factory)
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

    [Fact]
    public async Task Calculate_RealEmployee_RealPeriod_ReturnsSuccess()
    {
        var client = CreateClientWithAuth();
        long periodId = 292; // Avril 2026
        long empId = 5968;

        // 0. Reload references
        await client.PostAsync("/v1/admin/refs/reload", null);

        // 1. Trigger calculation
        // Fetch matricule first
        var empResp = await client.GetAsync($"/v1/employees/{empId}");
        var employee = await empResp.Content.ReadFromJsonAsync<EmployeeDetail>();
        string matricule = employee!.Matricule;

        var req = new PayrollTargetedCalculateRequest(2026, 4, new List<string> { matricule }, DryRun: false);
        var resp = await client.PostAsJsonAsync("/v1/payroll/calculate/targeted", req);
        
        if (resp.StatusCode != HttpStatusCode.Accepted)
        {
            var error = await resp.Content.ReadAsStringAsync();
            throw new Exception($"Calculation failed with {resp.StatusCode}: {error}");
        }
        
        // Polling loop to wait for success (it's async now)
        var accepted = await resp.Content.ReadFromJsonAsync<dynamic>();
        string pollUrl = accepted.pollUrl;
        
        CalculationRunSummary? run = null;
        for (int i = 0; i < 10; i++)
        {
            await Task.Delay(1000);
            var pollResult = await client.GetFromJsonAsync<dynamic>(pollUrl);
            // The endpoint returns { run: { ... }, sample: [ ... ] }
            run = System.Text.Json.JsonSerializer.Deserialize<CalculationRunSummary>(pollResult!.GetProperty("run").GetRawText(), new System.Text.Json.JsonSerializerOptions { PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase });
            
            if (run?.Status == "succeeded") break;
            if (run?.Status == "failed") throw new Exception("Calculation failed");
        }

        Assert.NotNull(run);
        Assert.Equal("succeeded", run.Status);
        Assert.Equal(1, run.EmployeesCount);
        Assert.Equal(0, run.ErrorCount);

        // 2. Verify lines exist in DB (via another endpoint or direct SQL check if needed, but let's use the API)
        // Note: We don't have a specific endpoint to GET payslip lines yet in my SIRH work, 
        // but PayslipsEndpoints.Map exists. Let's check it.
        var psResp = await client.GetAsync($"/v1/employees/{empId}/payslips");
        if (psResp.StatusCode != HttpStatusCode.OK)
        {
            var error = await psResp.Content.ReadAsStringAsync();
            throw new Exception($"GET payslips failed with {psResp.StatusCode}: {error}");
        }

        var payslips = await psResp.Content.ReadFromJsonAsync<Page<PayslipSummary>>();
        Assert.NotNull(payslips);
        Assert.NotEmpty(payslips.Items);
        long payslipId = payslips.Items.First().PayslipId;

        // 3. Test PDF extraction
        var pdfResp = await client.GetAsync($"/v1/payslips/{payslipId}/pdf");
        Assert.Equal(HttpStatusCode.OK, pdfResp.StatusCode);
        Assert.Equal("application/pdf", pdfResp.Content.Headers.ContentType?.MediaType);
        
        var pdfBytes = await pdfResp.Content.ReadAsByteArrayAsync();
        Assert.True(pdfBytes.Length > 0, "Generated PDF should not be empty");
    }
}
