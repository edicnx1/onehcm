namespace Seeg.Api.Models;

public record PageMeta(int Page, int PageSize, long Total);
public record Page<T>(int PageNumber, int PageSize, long Total, IReadOnlyList<T> Items);

public record EmployeeSummary(
    long Id, string Matricule, string FamilyName, string? FirstName,
    string? ContractType, string? DirectionCode, string? WorkUnitCode, string? College);

public record Assignment(
    int? CatConvId, int? Echelon, decimal? BaseSalary, decimal FteRatio,
    DateOnly EffectiveFrom, DateOnly? EffectiveTo);

public record BankAccount(string? BankCode, string? Iban, bool IsDefault);

public record EmployeeDetail(
    long Id, string Matricule, string FamilyName, string? FirstName,
    string? ContractType, string? DirectionCode, string? WorkUnitCode, string? College,
    DateOnly? BirthDate, string? Cnss,
    Assignment? Assignment, IReadOnlyList<BankAccount> BankAccounts);

public record Period(
    long Id, string Label, DateOnly PeriodStart, DateOnly PeriodEnd,
    DateOnly PayDate, string Frequency, string Status);

public record CreatePeriodRequest(
    string Label, DateOnly PeriodStart, DateOnly PeriodEnd,
    DateOnly PayDate, string Frequency = "mensuel");

public record PayslipSummary(
    long PayslipId, long EmployeeId, string Matricule, string FullName,
    long PeriodId, string PeriodLabel, DateOnly PayDate,
    decimal TotalBrut, decimal NetImposable, decimal NetAPayer,
    string Status, bool HasDocument);

public record PayslipLine(
    string RubriqueCode, string RubriqueLabel,
    decimal? Base, decimal? Rate, decimal? Quantity,
    decimal Amount, int Sign, string SliceKind, int DisplayOrder);

public record PayslipSection(string Section, decimal Subtotal, IReadOnlyList<PayslipLine> Lines);

public record PayslipDetail(PayslipSummary Header, IReadOnlyList<PayslipSection> Sections);

public record PayslipDocument(
    long Id, long PayslipId, string Kind, long SizeBytes, int? PageCount,
    string Sha256Hex, DateTime GeneratedAt, string DownloadUrl);

public record DocumentHit(
    long DocumentId, long PayslipId, long EmployeeId, string FullName,
    string PeriodLabel, string Kind, string Snippet, double Rank, string DownloadUrl);

public record Me(
    string UserId, string Email, string? FullName,
    IReadOnlyList<string> Roles, long? EmployeeId);

public record TokenResponse(
    string AccessToken, string TokenType, int ExpiresIn,
    string? RefreshToken = null, string? Scope = null);

public record TokenRequest(string Grant_type, string? Code, string? Redirect_uri, string? Refresh_token);

public record ApiError(string Code, string Message, string? RequestId = null);
