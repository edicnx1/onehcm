namespace Seeg.Api.Auth;

/// <summary>Codes et alias de rôles stockés dans core.user_account.role.</summary>
public static class RoleCodes
{
    public const string ChefSecteur = "CHEF_SECTEUR";

    private static readonly HashSet<string> ChefSecteurAliases = new(StringComparer.OrdinalIgnoreCase)
    {
        ChefSecteur,
        "CHEF_DE_SECTEUR",
        "MANAGER",
        "chef_secteur",
        "manager",
        "cds",
        "Chef de Secteur",
    };

    /// <summary>Libellés Swagger / référentiel → code canonique.</summary>
    private static readonly Dictionary<string, string> DisplayToCode = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Chef de Secteur"] = ChefSecteur,
        ["Admin SIRH"] = "ADMIN_SIRH",
        ["Chef Service Paie"] = "CHEF_SERVICE_PAIE",
        ["Correspondant RH"] = "CORR_RH",
        ["Gestionnaire Paie"] = "GESTIONNAIRE_PAIE",
        ["Employé"] = "EMPLOYE",
    };

    public static bool IsChefSecteur(string? role)
        => !string.IsNullOrWhiteSpace(role) && ChefSecteurAliases.Contains(role.Trim());

    public static string Normalize(string role)
    {
        if (string.IsNullOrWhiteSpace(role)) return role;
        var trimmed = role.Trim();
        return DisplayToCode.TryGetValue(trimmed, out var code) ? code : trimmed;
    }
}
