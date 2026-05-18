using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Seeg.Api.Tests;

public class TestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
{
    public const string AuthenticationScheme = "Test";

    public TestAuthHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder) // Removed ISystemClock as it's obsolete in .NET 8
        : base(options, logger, encoder)
    {
    }

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        // Check if a specific role is requested via header (for testing 403 vs 200)
        var roleHeader = Request.Headers["X-Test-Role"].ToString();
        
        if (string.IsNullOrEmpty(roleHeader))
        {
            // If no role header is present, simulate no authentication (to test 401)
            return Task.FromResult(AuthenticateResult.NoResult());
        }

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, "test-user-id"),
            new Claim(ClaimTypes.Name, "Test User"),
            new Claim(ClaimTypes.Email, "test@seeg.ga"),
            new Claim(ClaimTypes.Role, roleHeader)
        };

        var empIdHeader = Request.Headers["X-Test-EmployeeId"].ToString();
        if (!string.IsNullOrEmpty(empIdHeader))
        {
            claims.Add(new Claim("employee_id", empIdHeader));
        }

        var identity = new ClaimsIdentity(claims, AuthenticationScheme);
        var principal = new ClaimsPrincipal(identity);
        var ticket = new AuthenticationTicket(principal, AuthenticationScheme);

        return Task.FromResult(AuthenticateResult.Success(ticket));
    }
}
