using System.Net;
using System.Net.Http.Json;
using Seeg.Api.Endpoints;
using Xunit;

namespace Seeg.Api.Tests;

public class AuthIntegrationTests : IClassFixture<IntegrationTestFactory>
{
    private readonly IntegrationTestFactory _factory;

    public AuthIntegrationTests(IntegrationTestFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Login_WithValidCredentials_ReturnsTokensAndUser()
    {
        var client = _factory.CreateClient();
        var request = new LoginRequest("ADMIN", "admin123");

        var response = await client.PostAsJsonAsync("/v1/auth/login", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<LoginResponse>();
        Assert.NotNull(result);
        Assert.NotNull(result.AccessToken);
        Assert.Equal("ADMIN_SIRH", result.User.Role);
        
        // Vérifier la présence du cookie de rafraîchissement
        Assert.True(response.Headers.Contains("Set-Cookie"));
        var cookies = response.Headers.GetValues("Set-Cookie");
        Assert.Contains(cookies, c => c.Contains("refresh_token="));
    }

    [Fact]
    public async Task Refresh_WithValidCookie_ReturnsNewAccessToken()
    {
        var client = _factory.CreateClient();
        
        // 1. Login pour obtenir le cookie
        var loginRequest = new LoginRequest("ADMIN", "admin123");
        var loginResponse = await client.PostAsJsonAsync("/v1/auth/login", loginRequest);
        
        // Extraire le cookie pour la requête suivante
        var setCookie = loginResponse.Headers.GetValues("Set-Cookie").First();
        client.DefaultRequestHeaders.Add("Cookie", setCookie);

        // 2. Refresh
        var refreshResponse = await client.PostAsJsonAsync("/v1/auth/refresh", new { });

        Assert.Equal(HttpStatusCode.OK, refreshResponse.StatusCode);
        var result = await refreshResponse.Content.ReadFromJsonAsync<dynamic>();
        Assert.NotNull(result);
        // Utilisation de GetProperty car dynamic avec System.Text.Json retourne un JsonElement
        Assert.NotEmpty(result?.GetProperty("accessToken").GetString() ?? "");
    }

    [Fact]
    public async Task Logout_RevokesTokenAndClearsCookie()
    {
        var client = _factory.CreateClient();
        
        // 1. Login
        var loginRequest = new LoginRequest("ADMIN", "admin123");
        var loginResponse = await client.PostAsJsonAsync("/v1/auth/login", loginRequest);
        var setCookie = loginResponse.Headers.GetValues("Set-Cookie").First();
        client.DefaultRequestHeaders.Add("Cookie", setCookie);

        // 2. Logout
        var logoutResponse = await client.PostAsJsonAsync("/v1/auth/logout", new { });
        Assert.Equal(HttpStatusCode.OK, logoutResponse.StatusCode);

        // 3. Essayer de refresh à nouveau (doit échouer car révoqué en base)
        var refreshResponse = await client.PostAsJsonAsync("/v1/auth/refresh", new { });
        Assert.Equal(HttpStatusCode.Unauthorized, refreshResponse.StatusCode);
    }
}
