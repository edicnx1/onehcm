namespace Seeg.Api.Models;

public record DfcSummaryKpis(
    decimal TotalGross,
    decimal TotalNetToPay,
    decimal TotalEmployerCharges,
    decimal TotalIrpp,
    long PayslipCount,
    string PeriodName
);

public record PayrollDistributionItem(
    string Name,
    decimal TotalGross,
    decimal TotalNet,
    long Count
);
