namespace Seeg.Api.Models;

public record ExternalFileDto(
    long Id,
    string Filename,
    string FileType,
    string Status,
    long SizeBytes,
    DateTime UploadedAt,
    string? TransferredAt,
    string? ArchivedAt
);
