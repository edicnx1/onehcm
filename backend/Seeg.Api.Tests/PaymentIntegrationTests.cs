using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Seeg.Api.Models;

namespace Seeg.Api.Tests;

public class PaymentIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public PaymentIntegrationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientWithAuth(string role = "GESTIONNAIRE_PAIE")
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
    public async Task GetPaymentBatches_ReturnsOk()
    {
        var client = CreateClientWithAuth();
        var response = await client.GetAsync("/v1/payments/batches");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task CreateBatch_WithoutValidatedPayslips_ReturnsBadRequest()
    {
        var client = CreateClientWithAuth();
        
        var req = new CreatePaymentBatchRequest(
            PeriodId: 1,
            BankCode: "NO_BANK_TEST",
            FileFormat: "XML"
        );

        var response = await client.PostAsJsonAsync("/v1/payments/batches", req);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
