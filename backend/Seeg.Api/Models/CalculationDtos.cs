namespace Seeg.Api.Models;

public sealed record CalculateRequest(long PeriodId, List<long>? Employees, bool? DryRun);

public sealed record CalculationRunSummary(
    long RunId, 
    long PeriodId, 
    int EmployeesCount, 
    int OkCount, 
    int ErrorCount,
    string Status, 
    bool DryRun);

public record PayrollCalculateRequest(int Year, int Month, bool? DryRun = false);
public record PayrollTargetedCalculateRequest(int Year, int Month, List<string> Matricules, bool? DryRun = false);
public record PayrollPeriodActionRequest(long PeriodId);
