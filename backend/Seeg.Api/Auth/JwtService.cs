using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.IdentityModel.Tokens;

namespace Seeg.Api.Auth;

public sealed class JwtOptions
{
    public string Issuer { get; set; } = "https://api.seeg.local";
    public string Audience { get; set; } = "seeg-frontend";
    public string PrivateKeyPem { get; set; } = "";   // PKCS8 PEM, RSA
    public string PublicKeyPem  { get; set; } = "";   // SPKI PEM
    public int    AccessTtlMinutes  { get; set; } = 60;
    public int    RefreshTtlHours   { get; set; } = 8;
}

public sealed class JwtService(JwtOptions opts)
{
    private static RSA? _fallbackRsa;
    private static RSA GetFallbackRsa() => _fallbackRsa ??= RSA.Create(2048);

    public string IssueAccessToken(string sub, string email, string fullName,
                                   IEnumerable<string> roles, long? employeeId)
    {
        var now = DateTime.UtcNow;
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub,   sub),
            new(JwtRegisteredClaimNames.Email, email),
            new("name",                        fullName),
            new(JwtRegisteredClaimNames.Jti,   Guid.NewGuid().ToString("N")),
        };
        if (employeeId.HasValue) claims.Add(new("employee_id", employeeId.Value.ToString()));
        foreach (var r in roles) claims.Add(new(ClaimTypes.Role, r));

        SecurityKey key;
        if (!string.IsNullOrWhiteSpace(opts.PrivateKeyPem))
        {
            var rsa = RSA.Create();
            rsa.ImportFromPem(opts.PrivateKeyPem);
            key = new RsaSecurityKey(rsa);
        }
        else
        {
            key = new RsaSecurityKey(GetFallbackRsa());
        }

        var creds = new SigningCredentials(key, SecurityAlgorithms.RsaSha256);
        var jwt = new JwtSecurityToken(
            issuer:   opts.Issuer,
            audience: opts.Audience,
            claims:   claims,
            notBefore: now,
            expires:   now.AddMinutes(opts.AccessTtlMinutes),
            signingCredentials: creds);
        return new JwtSecurityTokenHandler().WriteToken(jwt);
    }

    public string GenerateRefreshToken()
    {
        var randomNumber = new byte[32];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(randomNumber);
        return Convert.ToBase64String(randomNumber);
    }

    public static SecurityKey LoadPublicKey(JwtOptions opts)
    {
        if (string.IsNullOrWhiteSpace(opts.PublicKeyPem))
        {
            return new RsaSecurityKey(GetFallbackRsa());
        }

        var rsa = RSA.Create();
        rsa.ImportFromPem(opts.PublicKeyPem);
        return new RsaSecurityKey(rsa);
    }
}
