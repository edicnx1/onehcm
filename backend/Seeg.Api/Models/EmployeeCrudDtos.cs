namespace Seeg.Api.Models;

public record CreateEmployeeRequest(
    string Matricule,
    string FamilyName,
    string? FirstName,
    DateOnly? BirthDate,
    string? Cnss,
    string ContractType,
    long WorkUnitId,
    string? College,
    int? CatConvId,
    int? Echelon,
    decimal BaseSalary,
    decimal FteRatio,
    DateOnly EffectiveFrom,
    List<BankAccountRequest>? BankAccounts
);

public record UpdateEmployeeRequest(
    string FamilyName,
    string? FirstName,
    DateOnly? BirthDate,
    string? Cnss,
    string ContractType
);

public record UpdateAssignmentRequest(
    long WorkUnitId,
    string? College,
    int? CatConvId,
    int? Echelon,
    decimal BaseSalary,
    decimal FteRatio,
    DateOnly EffectiveFrom
);

public record BankAccountRequest(
    string BankCode,
    string Iban,
    bool IsDefault
);
