using System.Security.Claims;
using System.Text.Json;

namespace Seeg.Api.Features.Audit;

/// <summary>
/// Intercepte absolument toutes les requêtes pour générer des logs d'audit (traçabilité totale).
/// </summary>
public class AuditLoggingMiddleware(RequestDelegate next)
{
    private static readonly string[] ExcludedPaths = { "/swagger", "/health", "/favicon.ico", "/_framework" };

    public async Task InvokeAsync(HttpContext context, IAuditService auditService)
    {
        var path = context.Request.Path.Value ?? "";
        
        // Exclure les chemins techniques pour éviter de polluer les logs business
        if (ExcludedPaths.Any(p => path.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
        {
            await next(context);
            return;
        }

        // On laisse la requête s'exécuter
        await next(context);

        // Récupération des métadonnées de l'endpoint (pour capturer le Summary/Nom de l'action)
        var endpoint = context.GetEndpoint();
        var summary = endpoint?.Metadata.GetMetadata<Microsoft.AspNetCore.Http.Metadata.IEndpointSummaryMetadata>()?.Summary;

        // Identification de l'utilisateur
        var userId = context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value 
                    ?? context.User.FindFirst("sub")?.Value 
                    ?? "anonymous";

        // Construction du log
        var log = new AuditLog
        {
            Id = Guid.NewGuid(),
            Timestamp = DateTimeOffset.UtcNow,
            UserId = userId,
            Action = context.Request.Method,
            EntityName = ExtractEntityName(context.Request.Path),
            EntityId = ExtractEntityId(context.Request.Path),
            IpAddress = context.Connection.RemoteIpAddress?.ToString(),
            UserAgent = context.Request.Headers["User-Agent"],
            RequestId = context.TraceIdentifier
        };

        // Sérialisation des valeurs en JSON pour compatibilité avec PostgreSQL JSONB
        var metadata = new Dictionary<string, object?>();
        if (!string.IsNullOrEmpty(summary)) metadata["action_name"] = summary;
        if (context.Request.QueryString.HasValue) metadata["query_string"] = context.Request.QueryString.Value;
        
        if (metadata.Count > 0)
        {
            log.NewValues = JsonSerializer.Serialize(metadata);
        }

        // On attend que le log soit écrit pour garantir la traçabilité (Total Visibility)
        try 
        {
            await auditService.LogAsync(log);
        }
        catch (Exception ex)
        {
            // On ne bloque pas l'application si l'audit échoue, mais on logue l'erreur technique
            Console.WriteLine($"[AUDIT ERROR] {ex.Message}");
        }
    }

    private string ExtractEntityName(PathString path)
    {
        var segments = path.Value?.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (segments == null || segments.Length < 2) return "Root";
        return segments[1];
    }

    private string? ExtractEntityId(PathString path)
    {
        var segments = path.Value?.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (segments == null || segments.Length < 3) return null;
        return segments[2];
    }
}
