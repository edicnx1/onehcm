namespace Seeg.Api.Auth;

/// <summary>RBAC matrix — see contracts/auth-design.md §2.</summary>
public static class RbacPolicies
{
    public const string CanReadAllEmployees = "CanReadAllEmployees";
    public const string CanEditEmployee     = "CanEditEmployee";
    public const string CanCreateEmployee   = "CanCreateEmployee";
    public const string CanReadAllPayslips  = "CanReadAllPayslips";
    public const string CanRunPayroll       = "CanRunPayroll";
    public const string CanManageDocuments  = "CanManageDocuments";
    public const string CanValidateLeaves   = "CanValidateLeaves";
    public const string CanValidateOvertime = "CanValidateOvertime";
    public const string CanValidatePayroll  = "CanValidatePayroll";
    public const string IsAdmin             = "IsAdmin";
    public const string IsDfc               = "IsDfc";
    public const string IsRh                = "IsRh";
    public const string CanValidateRegulatory = "CanValidateRegulatory";

    public static readonly Dictionary<string, string[]> Map = new()
    {
        [CanReadAllEmployees] = new[] { "ADMIN_SIRH", "RH", "PAIE", "GESTIONNAIRE_PAIE", "Gestionnaire Paie", "DFC", "Chef Service Paie", "CHEF_SERVICE_PAIE", "CORR_RH" },
        [CanEditEmployee]     = new[] { "ADMIN_SIRH", "RH", "CORR_RH" },
        [CanCreateEmployee]   = new[] { "ADMIN_SIRH", "RH", "CORR_RH" },
        [CanReadAllPayslips]  = new[] { "ADMIN_SIRH", "RH", "PAIE", "DFC", "GESTIONNAIRE_PAIE", "Gestionnaire Paie", "CHEF_SERVICE_PAIE", "Chef Service Paie" },
        [CanRunPayroll]       = new[] { "ADMIN_SIRH", "PAIE", "GESTIONNAIRE_PAIE", "Gestionnaire Paie", "CHEF_SERVICE_PAIE", "Chef Service Paie" },
        [CanValidatePayroll]  = new[] { "ADMIN_SIRH", "CHEF_SERVICE_PAIE", "Chef Service Paie", "GESTIONNAIRE_PAIE", "Gestionnaire Paie" },
        [CanManageDocuments]  = new[] { "ADMIN_SIRH", "RH", "PAIE", "DFC", "GESTIONNAIRE_PAIE", "Gestionnaire Paie" },
        [CanValidateLeaves]   = new[] { "ADMIN_SIRH", "RH", "CORR_RH", "CHEF_SECTEUR", "CHEF_DE_SECTEUR", "MANAGER", "chef_secteur", "manager", "cds", "Chef de Secteur" },
        [CanValidateOvertime] = new[] { "ADMIN_SIRH", "CHEF_SECTEUR", "CHEF_DE_SECTEUR", "MANAGER", "CORR_RH", "chef_secteur", "manager", "cds", "Chef de Secteur" },
        [IsAdmin]             = new[] { "ADMIN_SIRH" },
        [IsDfc]               = new[] { "ADMIN_SIRH", "DFC" },
        [IsRh]                = new[] { "ADMIN_SIRH", "RH", "CORR_RH", "GESTIONNAIRE_RH" },
        [CanValidateRegulatory] = new[] { "GESTIONNAIRE_PAIE", "Gestionnaire Paie", "RH", "CORR_RH" },
    };
}
