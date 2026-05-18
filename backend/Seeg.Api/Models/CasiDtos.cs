namespace Seeg.Api.Models;

public record CasiLoanRequestDto(
    long Id,
    long EmployeeId,
    decimal MontantDevis,
    DateOnly DateDemande,
    string Status,
    string? MotifRefus,
    DateTime? DecidedAt,
    string? Unite = null,
    int? NbMois = null,
    string? Justification = null,
    DateTime? CreatedAt = null,
    DateTime? UpdatedAt = null
);

public record CreateCasiLoanRequest(
    decimal MontantDevis,
    DateOnly Date,
    int? NbMois = null,
    string? Justification = null
);

public record DecideCasiLoanRequest(
    string Decision, // VALIDE, REFUSE
    string? MotifRefus
);
