namespace Seeg.Api.Models;

public record PaymentBatchDto(
    long Id,
    long PeriodId,
    string BankCode,
    string FileFormat,
    decimal TotalAmount,
    int ItemCount,
    string Status,
    Guid? FileBlobId,
    DateTime? TransmittedAt
);

public record CreatePaymentBatchRequest(
    long PeriodId,
    string BankCode,
    string FileFormat // "XML" or "CSV"
);
