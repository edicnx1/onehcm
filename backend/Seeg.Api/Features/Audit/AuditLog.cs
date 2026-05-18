using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Seeg.Api.Features.Audit;

/// <summary>
/// Représente un enregistrement d'audit standard SIRH pour toute mutation de données.
/// </summary>
public class AuditLog
{
    /// <summary>
    /// Identifiant unique de l'entrée d'audit (GUID).
    /// </summary>
    [Key]
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>
    /// Date et heure exactes de la mutation en UTC.
    /// </summary>
    public DateTimeOffset Timestamp { get; set; } = DateTimeOffset.UtcNow;

    /// <summary>
    /// Identifiant de l'utilisateur ayant effectué l'action (extrait du JWT).
    /// </summary>
    public string? UserId { get; set; }

    /// <summary>
    /// Type d'action effectuée (ex: Create, Update, Delete, Login).
    /// </summary>
    public string Action { get; set; } = string.Empty;

    /// <summary>
    /// Nom de l'entité ou de la table concernée (ex: Employee, PayrollConfig).
    /// </summary>
    public string EntityName { get; set; } = string.Empty;

    /// <summary>
    /// Identifiant de l'enregistrement modifié.
    /// </summary>
    public string? EntityId { get; set; }

    /// <summary>
    /// Valeurs avant modification (Format JSON). Null si création.
    /// </summary>
    public string? OldValues { get; set; }

    /// <summary>
    /// Valeurs après modification (Format JSON). Null si suppression.
    /// </summary>
    public string? NewValues { get; set; }

    /// <summary>
    /// Adresse IP de l'origine de la requête.
    /// </summary>
    public string? IpAddress { get; set; }

    /// <summary>
    /// Client/Navigateur utilisé pour la requête.
    /// </summary>
    public string? UserAgent { get; set; }

    /// <summary>
    /// Identifiant de corrélation unique pour l'appel API.
    /// </summary>
    public string? RequestId { get; set; }
}

/// <summary>
/// Paramètres de filtrage pour la recherche dans les logs d'audit.
/// </summary>
public record AuditLogFilter(
    DateTimeOffset? From = null,
    DateTimeOffset? To = null,
    string? UserId = null,
    string? Action = null,
    string? EntityName = null,
    string? EntityId = null,
    int Page = 1,
    int PageSize = 50
);
