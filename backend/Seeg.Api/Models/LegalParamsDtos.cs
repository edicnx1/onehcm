namespace Seeg.Api.Models;

// --- Contribution Rates ---

public record ContributionRateDto(
    long Id,
    string Code,
    string LabelFr,
    decimal RatePct,
    decimal? CapAmount,
    string Party,
    string? BaseFormulaCode,
    DateOnly EffectiveFrom,
    DateOnly? EffectiveTo
);

public record LegalDocumentDto(
    long Id,
    string Titre,
    string? ReferenceCode,
    DateOnly? DateParution,
    string Status,
    long SizeBytes,
    DateTime UploadedAt,
    string FileUrl
);

public record CreateContributionRateRequest(
    string Code,
    string LabelFr,
    decimal RatePct,
    decimal? CapAmount,
    string Party,
    string? BaseFormulaCode,
    DateOnly EffectiveFrom,
    DateOnly? EffectiveTo
);

public record UpdateContributionRateRequest(
    string LabelFr,
    decimal RatePct,
    decimal? CapAmount,
    string? BaseFormulaCode
);

// --- IRPP Tax Brackets ---

public record IrppBracketDto(
    long Id,
    int BracketIndex,
    decimal MinAmount,
    decimal? MaxAmount,
    decimal RatePct,
    decimal Minorant,
    DateOnly EffectiveFrom,
    DateOnly? EffectiveTo
);

public record CreateIrppBracketRequest(
    int BracketIndex,
    decimal MinAmount,
    decimal? MaxAmount,
    decimal RatePct,
    decimal Minorant,
    DateOnly EffectiveFrom,
    DateOnly? EffectiveTo
);

public record UpdateIrppBracketRequest(
    decimal MinAmount,
    decimal? MaxAmount,
    decimal RatePct,
    decimal Minorant
);

// --- Salary Grid ---

public record SalaryGridEntryDto(
    long Id,
    string CspCode,
    int Echelon,
    int? CatConvId,
    decimal BaseSalary,
    DateOnly EffectiveFrom,
    DateOnly? EffectiveTo
);

public record CreateSalaryGridEntryRequest(
    string CspCode,
    int Echelon,
    int? CatConvId,
    decimal BaseSalary,
    DateOnly EffectiveFrom,
    DateOnly? EffectiveTo
);

public record UpdateSalaryGridEntryRequest(
    decimal BaseSalary
);

// --- CatConv Indemnities ---

public record CatConvIndemnityDto(
    long Id,
    short CatConvId,
    string RubriqueCode,
    decimal? BaseAmount,
    decimal? Pct,
    short? RefEchelon,
    DateOnly EffectiveFrom,
    DateOnly? EffectiveTo
);

public record CreateCatConvIndemnityRequest(
    short CatConvId,
    string RubriqueCode,
    decimal? BaseAmount,
    decimal? Pct,
    short? RefEchelon,
    DateOnly EffectiveFrom,
    DateOnly? EffectiveTo
);

public record UpdateCatConvIndemnityRequest(
    decimal? BaseAmount,
    decimal? Pct,
    short? RefEchelon
);

// --- Regulatory Watch (Veille Légale) ---

public record RegulatoryDocumentDetailDto(
    long Id,
    string Titre,
    string? ReferenceCode,
    string? TypeDocument,
    string? OrganismeEmetteur,
    DateOnly? DatePublication,
    DateOnly? DateVigueur,
    DateOnly? DateExpiration,
    long? IdRemplace,
    string? NoteObservation,
    string? NoteConfigurateur,
    string Status,
    long SizeBytes,
    DateTime UploadedAt,
    string? UploadedBy,
    DateTime? DemandeIntegrationAt,
    string? ValidePar1,
    DateTime? ValideAt1,
    string? ValidePar2,
    DateTime? ValideAt2,
    string FileUrl,
    IReadOnlyList<RegulatoryCommentDto> Comments
);

public record RegulatoryCommentDto(
    long Id,
    string AuthorId,
    string AuthorName,
    string Content,
    DateTime CreatedAt
);

public record CreateRegulatoryDocumentRequest(
    string Titre,
    string ReferenceCode,
    string TypeDocument,
    string OrganismeEmetteur,
    DateOnly DatePublication,
    DateOnly DateVigueur,
    DateOnly? DateExpiration,
    long? IdRemplace,
    string? NoteObservation
);

public record UpdateRegulatoryDocumentRequest(
    string? Titre,
    string? ReferenceCode,
    string? TypeDocument,
    string? OrganismeEmetteur,
    DateOnly? DatePublication,
    DateOnly? DateVigueur,
    DateOnly? DateExpiration,
    long? IdRemplace,
    string? NoteObservation,
    string? NoteConfigurateur
);

