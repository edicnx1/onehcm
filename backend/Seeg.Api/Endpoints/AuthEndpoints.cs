using Microsoft.AspNetCore.Mvc;
using Seeg.Api.Auth;
using Npgsql;
using Dapper;

namespace Seeg.Api.Endpoints;

public record LoginRequest(string Matricule, string Password);
public record LoginResponse(string AccessToken, string TokenType, int ExpiresIn, UserDto User);
public record UserDto(string Id, string Nom, string Prenom, string Email, string Role, string? Avatar);
public record ForgotPasswordRequest(string Matricule);
public record ResetPasswordRequest(string Token, string NewPassword);
public record DebugLoginRequest(string Matricule, string Role, long? EmployeeId = null);

// Record interne pour le mapping typé de la requête d'auth (Meilleure pratique que dynamic)
internal record AuthUserRecord(long id, string password_hash, string role, string family_name, string first_name, string email, string matricule);

public static class AuthEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        var auth = g.MapGroup("/auth")
                    .WithTags("Authentification")
                    .WithGroupName("auth");

        auth.MapPost("/login-debug", (
            [FromServices] JwtService jwt,
            [FromBody] DebugLoginRequest req) =>
        {
            var roles = new List<string> { req.Role };
            if (req.Role == "admin") roles.AddRange(new[] { "hr", "paie", "CORR_RH", "CHEF_SECTEUR" });

            var token = jwt.IssueAccessToken(
                sub: req.Matricule,
                email: $"{req.Matricule}@seeg.ga",
                fullName: $"Test User ({req.Matricule})",
                roles: roles,
                employeeId: req.EmployeeId ?? 1001
            );

            return Results.Ok(new { access_token = token, token_type = "Bearer", expires_in = 3600 });
        })
        .WithSummary("Générer un token de test (Debug)")
        .WithDescription("Permet de générer un jeton JWT valide pour tester les routes dans Swagger. Indiquez le rôle souhaité (admin, paie, hr, etc.).")
        .AllowAnonymous();

        // US-0.1: Connexion à la plateforme (Réelle par Matricule)
        auth.MapPost("/login", async (
            HttpContext http,
            [FromServices] JwtService jwt,
            [FromServices] JwtOptions jwtOpts,
            [FromServices] NpgsqlDataSource db,
            [FromBody] LoginRequest req) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            // On cherche l'utilisateur par son matricule (username)
            var user = await conn.QueryFirstOrDefaultAsync<AuthUserRecord>(@"
                SELECT 
                    u.id, u.password_hash, u.role, 
                    p.family_name, p.first_name, p.email,
                    e.matricule
                FROM core.user_account u
                JOIN hr.person p ON u.id = p.id
                JOIN hr.employee e ON u.id = e.id
                WHERE u.username = @Matricule AND u.is_active = true",
                new { req.Matricule });

            if (user == null || !BCrypt.Net.BCrypt.Verify(req.Password, user.password_hash))
            {
                return Results.Unauthorized();
            }

            // Mise à jour de la date de dernière connexion
            await conn.ExecuteAsync("UPDATE core.user_account SET last_login = now() WHERE id = @Id", new { Id = user.id });

            var accessToken = jwt.IssueAccessToken(
                sub: user.id.ToString(),
                email: user.email,
                fullName: $"{user.first_name} {user.family_name}",
                roles: new List<string> { user.role },
                employeeId: user.id
            );

            // Génération du Refresh Token
            var refreshToken = jwt.GenerateRefreshToken();
            await conn.ExecuteAsync(@"
                INSERT INTO core.refresh_tokens (user_id, token, expires_at)
                VALUES (@Id, @Token, now() + interval '8 hours')",
                new { Id = (long)user.id, Token = refreshToken });

            SetRefreshTokenCookie(http, refreshToken, jwtOpts);

            var response = new LoginResponse(
                AccessToken: accessToken,
                TokenType: "Bearer",
                ExpiresIn: jwtOpts.AccessTtlMinutes * 60,
                User: new UserDto(user.id.ToString(), user.family_name, user.first_name, user.email, user.role, null)
            );

            return Results.Ok(response);
        })
        .WithSummary("Authentifier un utilisateur")
        .WithDescription("Connecte un utilisateur avec son matricule et mot de passe. Retourne le JWT et place un Refresh Token en cookie HttpOnly.");

        auth.MapPost("/refresh", async (
            HttpContext http,
            [FromServices] JwtService jwt,
            [FromServices] JwtOptions jwtOpts,
            [FromServices] NpgsqlDataSource db) =>
        {
            var refreshToken = http.Request.Cookies["refresh_token"];
            if (string.IsNullOrEmpty(refreshToken)) return Results.Unauthorized();

            await using var conn = await db.OpenConnectionAsync();
            var tokenData = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT 
                    rt.user_id, u.role, p.email, p.family_name, p.first_name
                FROM core.refresh_tokens rt
                JOIN core.user_account u ON rt.user_id = u.id
                JOIN hr.person p ON u.id = p.id
                WHERE rt.token = @Token AND rt.is_revoked = false AND rt.expires_at > now()",
                new { Token = refreshToken });

            if (tokenData == null) return Results.Unauthorized();

            var newAccessToken = jwt.IssueAccessToken(
                sub: tokenData.user_id.ToString(),
                email: tokenData.email,
                fullName: $"{tokenData.first_name} {tokenData.family_name}",
                roles: new List<string> { tokenData.role },
                employeeId: (long)tokenData.user_id
            );

            return Results.Ok(new { accessToken = newAccessToken, expires_in = jwtOpts.AccessTtlMinutes * 60 });
        })
        .WithSummary("Rafraîchir le token JWT")
        .WithDescription("Génère un nouveau token d'accès en utilisant le Refresh Token stocké dans le cookie HttpOnly.");

        auth.MapPost("/logout", async (
            HttpContext http,
            [FromServices] NpgsqlDataSource db) =>
        {
            var refreshToken = http.Request.Cookies["refresh_token"];
            if (!string.IsNullOrEmpty(refreshToken))
            {
                await using var conn = await db.OpenConnectionAsync();
                await conn.ExecuteAsync("UPDATE core.refresh_tokens SET is_revoked = true WHERE token = @Token", new { Token = refreshToken });
            }

            http.Response.Cookies.Delete("refresh_token");
            return Results.Ok(new { message = "Déconnexion réussie" });
        })
        .WithSummary("Se déconnecter")
        .WithDescription("Invalide le refresh token en base et supprime le cookie.");

        auth.MapGet("/me", (HttpContext http) => 
        {
            var u = http.User;
            if (!(u.Identity?.IsAuthenticated ?? false)) return Results.Unauthorized();
            return Results.Ok(new Me(
                UserId: u.Sub(),
                Email: u.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value ?? "",
                FullName: u.FindFirst("name")?.Value,
                Roles: u.Roles().ToList(),
                EmployeeId: u.EmployeeId()));
        })
        .RequireAuthorization()
        .WithSummary("Profil utilisateur connecté")
        .WithDescription("Retourne les informations du profil de l'utilisateur actuellement connecté décodées du token.");

        // US-0.2: Réinitialisation du mot de passe (Réelle)
        auth.MapPost("/forgot-password", async (
            [FromServices] NpgsqlDataSource db,
            [FromServices] Seeg.Api.Features.Notifications.INotificationService notifications,
            [FromBody] ForgotPasswordRequest req) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            var user = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT u.id, p.email, p.first_name 
                FROM core.user_account u
                JOIN hr.person p ON u.id = p.id
                WHERE u.username = @Matricule", new { req.Matricule });

            if (user != null)
            {
                var token = Guid.NewGuid().ToString("N");
                await conn.ExecuteAsync(@"
                    INSERT INTO core.password_reset_tokens (user_id, token, expires_at)
                    VALUES (@Id, @Token, now() + interval '1 hour')",
                    new { Id = (long)user.id, Token = token });

                await notifications.SendEmailAsync(
                    to: user.email,
                    subject: "Réinitialisation de votre mot de passe SEEG",
                    body: $"<p>Bonjour {user.first_name},</p><p>Utilisez ce code pour réinitialiser votre mot de passe : <strong>{token}</strong></p>"
                );
            }

            return Results.Ok(new { message = "Si le matricule existe, un email a été envoyé." });
        })
        .WithSummary("Demande de réinitialisation")
        .WithDescription("Génère un token de réinitialisation et l'envoie par email.");

        auth.MapPost("/reset-password", async (
            [FromServices] NpgsqlDataSource db,
            [FromBody] ResetPasswordRequest req) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            
            var tokenId = await conn.QueryFirstOrDefaultAsync<long?>(@"
                SELECT id FROM core.password_reset_tokens 
                WHERE token = @Token AND is_used = false AND expires_at > now()", 
                new { req.Token });

            if (tokenId == null) return Results.BadRequest(new { message = "Token invalide ou expiré." });

            var userId = await conn.ExecuteScalarAsync<long>(@"
                UPDATE core.password_reset_tokens SET is_used = true WHERE id = @Id RETURNING user_id",
                new { Id = tokenId.Value });

            var hash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
            await conn.ExecuteAsync("UPDATE core.user_account SET password_hash = @Hash, must_change_password = false WHERE id = @Id",
                new { Hash = hash, Id = userId });

            return Results.Ok(new { message = "Mot de passe mis à jour avec succès." });
        })
        .WithSummary("Réinitialiser le mot de passe")
        .WithDescription("Valide le token et met à jour le mot de passe de l'utilisateur.");

        auth.MapGet("/reset-password/validate", async (
            [FromServices] NpgsqlDataSource db,
            [FromQuery] string token) =>
        {
            await using var conn = await db.OpenConnectionAsync();
            var isValid = await conn.ExecuteScalarAsync<bool>(@"
                SELECT EXISTS(SELECT 1 FROM core.password_reset_tokens WHERE token = @Token AND is_used = false AND expires_at > now())",
                new { token });
            
            return Results.Ok(new { isValid });
        })
        .WithSummary("Vérifier le token de réinitialisation");
    }

    private static void SetRefreshTokenCookie(HttpContext http, string token, JwtOptions opts)
    {
        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = http.Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Expires = DateTime.UtcNow.AddHours(opts.RefreshTtlHours)
        };
        http.Response.Cookies.Append("refresh_token", token, cookieOptions);
    }
}

public record Me(string UserId, string Email, string? FullName, List<string> Roles, long? EmployeeId);
