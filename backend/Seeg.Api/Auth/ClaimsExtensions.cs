using System.Security.Claims;

namespace Seeg.Api.Auth;

public static class ClaimsExtensions
{
    public static long? EmployeeId(this ClaimsPrincipal u)
        => long.TryParse(u.FindFirstValue("employee_id"), out var id) ? id : null;

    public static string Sub(this ClaimsPrincipal u) 
        => u.FindFirstValue(ClaimTypes.NameIdentifier) ?? u.FindFirstValue("sub") ?? "";

    public static IEnumerable<string> Roles(this ClaimsPrincipal u)
        => u.FindAll(ClaimTypes.Role).Select(c => c.Value);

    public static bool HasAny(this ClaimsPrincipal u, params string[] roles)
        => u.Roles().Any(roles.Contains);
}
