namespace Seeg.Api.Models;

public record CompanyProfile(
    string Id,
    string RaisonSociale,
    string Rccm,
    string Nif,
    string SiegeSocial,
    string SecteurActivite,
    string RepresentantLegal,
    string Telephone,
    string Email,
    bool IsActive,
    DateTime CreatedAt,
    string CreatedBy
);

public record CreateCompanyProfileRequest(
    string RaisonSociale,
    string Rccm,
    string Nif,
    string SiegeSocial,
    string SecteurActivite,
    string RepresentantLegal,
    string Telephone,
    string Email
);

public record UpdateCompanyProfileRequest(
    string RaisonSociale,
    string Rccm,
    string Nif,
    string SiegeSocial,
    string SecteurActivite,
    string RepresentantLegal,
    string Telephone,
    string Email
);
