namespace Seeg.Api.Models;

public record OvertimeTypeDto(string Code, string Label, decimal RatePercent);

public record OvertimeDto(
    long Id,
    long EmployeeId,
    DateOnly WorkDate,
    string RateCode,
    decimal Hours,
    string Status,
    string? Motif = null,
    string? CommentaireChef = null,
    string? CommentaireEmploye = null,
    int? CasConfirmation = null,
    decimal? HeuresConfirmees = null,
    string? DeclaredBy = null,
    DateTime? CreatedAt = null,
    DateTime? UpdatedAt = null
);

public record CreateOvertimeRequest(
    long EmployeeId,
    DateOnly WorkDate,
    string RateCode,
    string StartTime,   // "HH:mm" — Heure de début (ex: "08:00")
    string EndTime,     // "HH:mm" — Heure de fin   (ex: "10:30") → 2.5h calculées auto
    string? Motif,
    long? ChefSecteurId = null
);

public record ConfirmOvertimeRequest(
    int Cas, // 1, 2, 3
    decimal? HeuresConfirmees,
    string? Commentaire
);

public record ValidateOverflowRequest(
    string Decision, // VALIDER, REJETER
    string? Commentaire
);

public record DecideExcessRequest(
    string Decision, // APPROUVE, REJETE
    string? Commentaire
);

public record CommentOvertimeRequest(
    string Commentaire
);

public record ValidateOvertimeRequest(
    string Decision, // APPROUVEE, REJETEE
    string? Commentaire
);

public record WorkHoursDto(
    long Id,
    long EmployeeId,
    DateOnly WorkDate,
    decimal HoursPlanned,
    decimal HoursWorked
);

public record CreateWorkHoursRequest(
    long EmployeeId,
    DateOnly WorkDate,
    decimal HoursPlanned,
    decimal HoursWorked
);

public record RecentActivityDto(string Type, string Description, DateTime Date, string Status);

// DTO intermédiaire utilisé par Dapper (pas de type complexe)
public record DashboardKpiRawDto(
    long TeamSize,
    long AbsencesToday,
    decimal OvertimeMonthHours,
    decimal OvertimePrevMonthHours,
    long TotalRequestsCount
);

public record DashboardKpiDto(
    long TeamSize,
    long AbsencesToday,
    decimal OvertimeMonthHours,
    decimal OvertimePrevMonthHours,
    long TotalRequestsCount,
    List<RecentActivityDto> RecentActivities
);

public record TimeCommentDto(
    long Id,
    long AuthorId,
    string AuthorName,
    string Content,
    DateTime CreatedAt
);

public record CreateCommentRequest(
    string Content
);
