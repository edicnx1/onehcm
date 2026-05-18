namespace Seeg.Api.Features.Notifications;

public record AttachmentRequest(string FileName, byte[] Content, string ContentType);

public interface INotificationService
{
    /// <summary>
    /// Envoie un email avec support optionnel de pièces jointes.
    /// </summary>
    /// <param name="to">Destinataire</param>
    /// <param name="subject">Sujet du mail</param>
    /// <param name="body">Contenu (HTML supporté)</param>
    /// <param name="attachments">Liste de pièces jointes (optionnel)</param>
    Task SendEmailAsync(string to, string subject, string body, IEnumerable<AttachmentRequest>? attachments = null);

    /// <summary>
    /// Crée une notification dans le système (UI).
    /// </summary>
    Task CreateSystemNotificationAsync(string userId, string title, string message, NotificationType type = NotificationType.Info, string? linkUrl = null);

    /// <summary>
    /// Notifie un utilisateur via tous les canaux activés (Email et/ou Système).
    /// </summary>
    /// <param name="userId">Identifiant utilisateur</param>
    /// <param name="title">Titre de la notification système</param>
    /// <param name="message">Message de la notification système</param>
    /// <param name="sendEmail">Déclenche l'envoi d'un email</param>
    /// <param name="emailAddress">Adresse email (requis si sendEmail=true)</param>
    /// <param name="attachments">Pièces jointes optionnelles</param>
    /// <param name="emailSubject">Sujet de l'email (si différent du titre)</param>
    /// <param name="emailBody">Corps de l'email (si différent du message)</param>
    Task NotifyUserAsync(string userId, string title, string message, bool sendEmail = false, string? emailAddress = null, IEnumerable<AttachmentRequest>? attachments = null, string? emailSubject = null, string? emailBody = null);

    /// <summary>
    /// Récupère les notifications d'un utilisateur.
    /// </summary>
    Task<IEnumerable<AppNotification>> GetUserNotificationsAsync(string userId, bool unreadOnly = false);

    /// <summary>
    /// Marque une notification comme lue.
    /// </summary>
    Task MarkAsReadAsync(long notificationId);

    /// <summary>
    /// Marque toutes les notifications d'un utilisateur comme lues.
    /// </summary>
    Task MarkAllAsReadAsync(string userId);
}
