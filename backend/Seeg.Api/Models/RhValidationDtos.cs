namespace Seeg.Api.Models;

// ─── Requêtes ───────────────────────────────────────────────────────────────

public record RhRejectRequest(
    string Motif
);

public record RhDerogationRequest(
    string Motif,           // Justification de la dérogation
    decimal? MaxHoursOverride  // Plafond autorisé en dérogation
);

// ─── Réponses ────────────────────────────────────────────────────────────────

public record RhValidationResponse(
    long Id,
    string Status,
    Guid? DocumentId,
    string? DocumentUrl
);

public record RhOvertimeValidationResponse(
    long Id,
    string Status,       // "TRANSMISE_GP"
    string? RiaUrl,
    DateTime ValidatedAt
);

// ─── Contrôle de conformité HS ───────────────────────────────────────────────

/// <summary>Résultat d'un contrôle de conformité automatique sur une déclaration HS.</summary>
public enum ConformityStatus
{
    OK,
    ECART_HEURES,       // Cas 1: L'employé a confirmé des heures différentes → absorbé auto
    DOUBLON,            // Cas 2: Une autre déclaration couvre la même date → blocage total
    PLAFOND_DEPASSE     // Cas 3: Cumul mensuel > 40h → blocage avec option dérogation
}

public record ConformityCheck(
    ConformityStatus Status,
    string? Detail,              // Message explicatif
    decimal? MonthlyTotalHours,  // Cumul HS du mois pour l'agent
    decimal? DailyHours,         // Heures déclarées ce jour
    long? DuplicateOvertimeId    // Si DOUBLON: ID de la déclaration en conflit
);

public record OvertimePendingRhDto(
    long Id,
    long EmployeeId,
    string EmployeeName,
    string Matricule,
    string? Service,
    DateOnly WorkDate,
    string RateCode,
    decimal Hours,
    decimal? HeuresConfirmees,
    string Status,
    string? Motif,
    string? CommentaireChef,
    string? CommentaireEmploye,
    ConformityCheck Conformity
);

// ─── Intégration employé (SIRH) ───────────────────────────────────────────────

public record IntegrateEmployeeRequest(
    string Matricule,       // Matricule généré (max 4 chiffres, ex: "0042")
    string Role,            // Rôle système (ex: "EMPLOYE", "CHEF_SECTEUR", etc.)
    string Status,          // "active" ou "inactive"
    string? Email = null    // Email SEEG (ex: prenom.nom@seeg-gabon.com) — attribué à l'intégration
);

public record PendingIntegrationDto(
    long Id,
    string Nom,
    string Prenom,
    string? Email,
    string Status,
    string? ContractType,
    DateOnly HireDate,
    string? TempMatricule
);


// ─── Correction Heures Supplémentaires ───────────────────────────────────────

public record CorrectOvertimeRequest(
    decimal HeuresSignalees,   // Heures indiquées par l'employé
    decimal HeuresCorrigees,   // Heures finales après correction RH
    string? Motif              // Optionnel
);
