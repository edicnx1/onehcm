using Microsoft.AspNetCore.Http;

namespace Seeg.Api.Models;

public record CreateLeaveFormRequest(
    string AbsenceType,
    DateOnly StartDate,
    DateOnly EndDate,
    string? Motif,
    IFormFile? File
);

public record AbsenceDto(
    long Id,
    long EmployeeId,
    string AbsenceType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal DaysCount,
    bool IsPaid,
    string Status,
    string? Motif,
    string? MotifRejet,
    Guid? PieceJointeId,
    DateTime? ValidatedAt,
    string? ValidatedBy,
    DateTime? CreatedAt = null,
    DateTime? UpdatedAt = null
);

public record CreateAbsenceRequest(
    long EmployeeId,
    string AbsenceType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal DaysCount,
    bool IsPaid,
    string? Motif,
    Guid? PieceJointeId
);

public record CreateLeaveRequest(
    string AbsenceType,
    DateOnly StartDate,
    DateOnly EndDate,
    string? Motif,
    Guid? PieceJointeId
);

public record ValidateLeaveRequest(
    string Decision, // APPROUVE, REJETE
    string? MotifRejet
);

public record UpdateAbsenceRequest(
    string AbsenceType,
    DateOnly StartDate,
    DateOnly EndDate,
    decimal DaysCount,
    bool IsPaid
);

public record LeaveBalanceDto(
    long Id,
    long EmployeeId,
    int Year,
    string LeaveType,
    decimal AccruedDays,
    decimal UsedDays,
    decimal BalanceDays
);

public record AdjustLeaveBalanceRequest(
    string LeaveType,
    decimal AdjustmentAmount, // Positive for accrual, negative for use
    string Note
);

public record SetLeaveBalanceRequest(
    int Year,
    decimal AccruedDays,
    string LeaveType = "CP"
);
