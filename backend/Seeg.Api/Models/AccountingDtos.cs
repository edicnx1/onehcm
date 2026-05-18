namespace Seeg.Api.Models;

public record GlAccountDto(
    long Id,
    string Code,
    string LabelFr,
    string Type
);

public record CreateGlAccountRequest(
    string Code,
    string LabelFr,
    string Type
);

public record UpdateGlAccountRequest(
    string LabelFr,
    string Type
);

public record GlPostingDto(
    long Id,
    long PeriodId,
    long? PayslipId,
    long AccountId,
    decimal DebitAmount,
    decimal CreditAmount,
    string? CostCenter,
    string? WorkUnitCode,
    DateTime PostedAt
);
