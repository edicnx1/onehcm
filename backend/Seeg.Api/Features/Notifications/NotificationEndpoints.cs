using Microsoft.AspNetCore.Mvc;
using Seeg.Api.Auth;
using Seeg.Api.Models;

namespace Seeg.Api.Features.Notifications;

public static class NotificationEndpoints
{
    public static void MapNotificationEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/v1/notifications")
            .WithTags("Notifications")
            .WithGroupName("system")
            .RequireAuthorization();

        // Lister les notifications de l'utilisateur connecté
        group.MapGet("/", async (
            [FromQuery] bool unreadOnly = false,
            [FromServices] INotificationService notificationService = null!,
            HttpContext http = null!) =>
        {
            var userId = http.User.Sub(); // Email ou UUID
            var notifications = await notificationService.GetUserNotificationsAsync(userId, unreadOnly);
            return Results.Ok(notifications);
        })
        .WithName("GetMyNotifications")
        .Produces<IEnumerable<AppNotification>>(StatusCodes.Status200OK)
        .WithOpenApi(operation => {
            operation.Summary = "Consulter mes notifications (Alertes UI)";
            operation.Description = @"
### Usage C# (Développeur) - Système uniquement
Pour enregistrer une alerte dans le tableau de bord de l'utilisateur :
```csharp
await _notificationService.CreateSystemNotificationAsync(userId, ""Titre"", ""Message"", NotificationType.Info);
```

### Usage C# (Développeur) - Canal Double (Email + Système)
Pour notifier l'utilisateur sur les deux canaux avec des contenus spécifiques :
```csharp
await _notificationService.NotifyUserAsync(
    userId, 
    ""Notif Système"", 
    ""Message court"", 
    sendEmail: true, 
    emailAddress: ""user@seeg.loc"",
    emailSubject: ""Titre long pour l'Email"",
    emailBody: ""<h1>Contenu riche</h1><p>Détails...</p>"",
    attachments: piecesJointes
);
```
";
            return operation;
        });

        // Marquer une notification comme lue
        group.MapPatch("/{id}/read", async (
            long id,
            [FromServices] INotificationService notificationService = null!) =>
        {
            await notificationService.MarkAsReadAsync(id);
            return Results.NoContent();
        })
        .WithName("MarkNotificationAsRead")
        .Produces(StatusCodes.Status204NoContent)
        .WithOpenApi(operation => {
            operation.Summary = "Marquer une notification comme lue";
            operation.Description = "Met à jour le statut de la notification et enregistre la date de lecture (ReadAt).";
            return operation;
        });

        // Marquer toutes les notifications comme lues
        group.MapPost("/read-all", async (
            HttpContext http,
            [FromServices] INotificationService notificationService = null!) =>
        {
            var userId = http.User.Sub();
            await notificationService.MarkAllAsReadAsync(userId);
            return Results.NoContent();
        })
        .WithName("MarkAllNotificationsAsRead")
        .Produces(StatusCodes.Status204NoContent)
        .WithOpenApi(operation => {
            operation.Summary = "Marquer toutes mes notifications comme lues";
            operation.Description = "Passe toutes les notifications non lues de l'utilisateur connecté au statut 'lu'.";
            return operation;
        });

        // TEST : Envoyer un email de test (Admin uniquement ou Dev)
        group.MapPost("/test-email", async (
            [FromBody] EmailTestRequest req,
            [FromServices] INotificationService notificationService = null!) =>
        {
            try 
            {
                await notificationService.SendEmailAsync(req.To, req.Subject ?? "Test ONE HCM|PAIE", req.Body ?? "Ceci est un email de test.");
                return Results.Ok(new { message = "Email envoyé avec succès à " + req.To });
            }
            catch (Exception ex)
            {
                return Results.BadRequest(new { 
                    error = "Échec de l'envoi SMTP", 
                    details = ex.Message,
                    tip = "Vérifiez vos identifiants SMTP dans appsettings.json. Pour Gmail, utilisez un 'Mot de passe d'application'."
                });
            }
        })
        .WithName("SendTestEmail")
        .WithSummary("Envoyer un email de test")
        .WithOpenApi(operation => {
            operation.Description = @"
### Usage C# (Développeur) - Email uniquement
Pour envoyer un email simple ou avec pièces jointes :
```csharp
var attachments = new List<AttachmentRequest> { 
    new AttachmentRequest(""bulletin.pdf"", fileBytes, ""application/pdf"") 
};
await _notificationService.SendEmailAsync(""dest@email.com"", ""Sujet"", ""Corps HTML"", attachments);
```
";
            return operation;
        })
        .RequireAuthorization(); // Autorisé pour tout utilisateur connecté pour le test
    }
}

public record EmailTestRequest(string To, string? Subject = null, string? Body = null);
