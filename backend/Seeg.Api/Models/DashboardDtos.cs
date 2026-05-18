namespace Seeg.Api.Models;

public record KpiSummary(
    int EmployeesTotal,
    int EmployeesToActivate,
    int FilesToIntegrate,
    int ExternalFilesPending
);

public record AlertDto(
    string Id,
    string Title,
    string Severity,
    string Message,
    DateTime CreatedAt
);

public record ActivityLogDto(
    long Id,
    ActorDto Actor,
    string Module,
    string Action,
    string Status,
    string Details,
    DateTime CreatedAt
);

public record ActorDto(
    string Id,
    string Nom,
    string Role
);

public record ActivityLogResponse(
    List<ActivityLogDto> Data,
    PaginationData Pagination
);

public record PaginationData(
    int Page,
    int Limit,
    long Total,
    int Pages
);
