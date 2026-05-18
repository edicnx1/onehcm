using Npgsql;
using Seeg.Api.Models;

namespace Seeg.Api.Infrastructure;

/// <summary>Traduit les erreurs PostgreSQL courantes en messages API lisibles (422).</summary>
public static class DatabaseExceptionMapper
{
    public static ApiError? ToApiError(PostgresException ex)
    {
        return ex.SqlState switch
        {
            PostgresErrorCodes.StringDataRightTruncation => MapTruncation(ex),
            PostgresErrorCodes.UniqueViolation => new ApiError(
                "conflict",
                "Une valeur envoyée existe déjà en base (doublon sur une contrainte d'unicité)."),
            PostgresErrorCodes.ForeignKeyViolation => new ApiError(
                "invalid_reference",
                "Une référence (ID catégorie, agence, manager, etc.) n'existe pas en base."),
            PostgresErrorCodes.CheckViolation => new ApiError(
                "constraint_violation",
                "Une valeur ne respecte pas les règles métier de la base de données."),
            _ => null
        };
    }

    private static ApiError MapTruncation(PostgresException ex)
    {
        var detail = ex.MessageText;

        if (detail.Contains("character(2)", StringComparison.OrdinalIgnoreCase))
        {
            return new ApiError(
                "invalid_nationality",
                "Le champ « nationalite » doit être un code pays ISO à 2 lettres (ex: GA, FR, CM). " +
                "Les libellés longs (ex: « gabonaise ») ne rentrent pas en base : utilisez le code du référentiel GET /v1/referentiels/nationalities.");
        }

        if (detail.Contains("character(1)", StringComparison.OrdinalIgnoreCase))
        {
            return new ApiError(
                "invalid_gender",
                "Le champ « genre » est stocké sur un seul caractère en base. Utilisez Homme, Femme ou Autre.");
        }

        return new ApiError(
            "value_too_long",
            "Une valeur envoyée est trop longue pour le type de colonne en base de données. Vérifiez les champs texte courts (nationalite, genre, etc.).");
    }
}
