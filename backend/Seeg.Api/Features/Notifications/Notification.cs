using System.ComponentModel.DataAnnotations;

namespace Seeg.Api.Features.Notifications;

/// <summary>
/// Types de notifications supportés par le système.
/// </summary>
public enum NotificationType
{
    Info,
    Success,
    Warning,
    Error
}

/// <summary>
/// Représente une notification système destinée à l'interface utilisateur.
/// </summary>
public class AppNotification
{
    /// <summary>
    /// Identifiant unique de la notification.
    /// </summary>
    [Key]
    public long Id { get; set; }

    /// <summary>
    /// Identifiant de l'utilisateur destinataire (Email ou UUID).
    /// </summary>
    public string UserId { get; set; } = string.Empty;

    /// <summary>
    /// Titre court de la notification.
    /// </summary>
    public string Title { get; set; } = string.Empty;

    /// <summary>
    /// Message détaillé (peut contenir du texte brut ou HTML simple).
    /// </summary>
    public string Message { get; set; } = string.Empty;

    /// <summary>
    /// Sévérité de la notification.
    /// </summary>
    public NotificationType Type { get; set; } = NotificationType.Info;

    /// <summary>
    /// Indique si la notification a été lue par l'utilisateur.
    /// </summary>
    public bool IsRead { get; set; }

    /// <summary>
    /// Date de création (UTC).
    /// </summary>
    public DateTimeOffset CreatedAt { get; set; }

    /// <summary>
    /// Date de lecture (UTC), null si non lu.
    /// </summary>
    public DateTimeOffset? ReadAt { get; set; }

    /// <summary>
    /// URL optionnelle vers laquelle rediriger l'utilisateur au clic.
    /// </summary>
    public string? LinkUrl { get; set; }

    /// <summary>
    /// Nom de l'entité liée (optionnel, ex: Employee).
    /// </summary>
    public string? EntityName { get; set; }

    /// <summary>
    /// Identifiant de l'entité liée (optionnel).
    /// </summary>
    public string? EntityId { get; set; }
}
