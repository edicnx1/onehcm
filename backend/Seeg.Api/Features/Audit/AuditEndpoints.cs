using Microsoft.AspNetCore.Mvc;
using Seeg.Api.Models;

namespace Seeg.Api.Features.Audit;

public static class AuditEndpoints
{
    public static void MapAuditEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/v1/audit")
            .WithTags("Système | Piste d'Audit")
            .WithGroupName("system")
            .RequireAuthorization();

        // Récupère la liste des logs d'audit avec filtres avancés.
        // @param from Date de début (ISO 8601)
        // @param to Date de fin (ISO 8601)
        // @param userId Filtrer par identifiant utilisateur
        // @param action Filtrer par type d'action (Create, Update, Delete...)
        // @param entityName Filtrer par entité concernée (Employee...)
        // @param entityId Filtrer par identifiant de l'entité
        // @param page Numéro de page (défaut: 1)
        // @param pageSize Taille de la page (défaut: 50)
        group.MapGet("/", async (
            [FromQuery] DateTimeOffset? from,
            [FromQuery] DateTimeOffset? to,
            [FromQuery] string? userId,
            [FromQuery] string? action,
            [FromQuery] string? entityName,
            [FromQuery] string? entityId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50,
            [FromServices] IAuditService auditService = null!) =>
        {
            var filter = new AuditLogFilter(from, to, userId, action, entityName, entityId, page, pageSize);
            var (data, total) = await auditService.GetLogsAsync(filter);
            
            return Results.Ok(new { 
                data, 
                meta = new { total, page, pageSize } 
            });
        })
        .WithName("GetAuditLogs")
        .Produces<IEnumerable<AuditLog>>(StatusCodes.Status200OK)
        .Produces<ApiError>(StatusCodes.Status401Unauthorized)
        .WithOpenApi(operation => {
            operation.Summary = "Consulter les logs d'audit (Dictionnaire de données)";
            operation.Description = @"
### Comment ça marche ?
Le système d'audit est **automatique**. Grâce au `AuditLoggingMiddleware`, toute requête de mutation (POST, PUT, PATCH, DELETE) réussie est interceptée et enregistrée.

### Dictionnaire de données des logs :
- **Id (Guid)** : Identifiant unique de l'entrée.
- **Timestamp (DateTimeOffset)** : Date/heure UTC de l'événement.
- **UserId (String)** : Acteur de la mutation (Email ou UUID du JWT).
- **Action (String)** : Type de mutation (ex: POST, PUT, DELETE).
- **EntityName (String)** : Nom de la ressource impactée (ex: employees).
- **EntityId (String)** : Clé primaire de la ressource.
- **OldValues / NewValues (JSON)** : États avant/après pour le tracking des diffs.
- **IpAddress / UserAgent** : Métadonnées de connectivité.

*Pour un usage manuel en code C#, injectez `IAuditService` et appelez `LogAsync(log)`.*
";
            return operation;
        });
    }
}
