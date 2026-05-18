namespace Seeg.Api.Models;

/// <summary>Normalise les champs hr.person pour respecter le schéma PostgreSQL (CHAR(1), CHAR(2)).</summary>
public static class PersonFieldNormalizer
{
    private static readonly Dictionary<string, string> NationalityLabels = new(StringComparer.OrdinalIgnoreCase)
    {
        ["gabonaise"] = "GA",
        ["gabon"] = "GA",
        ["française"] = "FR",
        ["francaise"] = "FR",
        ["france"] = "FR",
        ["congolaise"] = "CG",
        ["congo"] = "CG",
        ["camerounaise"] = "CM",
        ["cameroun"] = "CM",
        ["sénégalaise"] = "SN",
        ["senegalaise"] = "SN",
        ["ivoirienne"] = "CI",
        ["côte d'ivoire"] = "CI",
        ["béninoise"] = "BJ",
        ["beninoise"] = "BJ",
        ["angolaise"] = "AO",
        ["allemande"] = "DE",
        ["rwandaise"] = "RW",
        ["autre"] = "XX",
    };

    /// <summary>Convertit un libellé ou code ISO en code pays CHAR(2).</summary>
    public static bool TryNormalizeNationality(string? input, out string iso2)
    {
        iso2 = "";
        if (string.IsNullOrWhiteSpace(input)) return false;

        var trimmed = input.Trim();
        if (trimmed.Length == 2)
        {
            iso2 = trimmed.ToUpperInvariant();
            return true;
        }

        bool found = NationalityLabels.TryGetValue(trimmed, out var tempIso2);
        iso2 = tempIso2 ?? "";
        return found && !string.IsNullOrEmpty(iso2);
    }

    /// <summary>Convertit le genre API en libellé normalisé Homme, Femme, Autre.</summary>
    public static string? NormalizeGender(string? genre)
    {
        if (string.IsNullOrWhiteSpace(genre)) return null;

        return genre.Trim().ToLowerInvariant() switch
        {
            "homme" or "m" or "masculin" or "1" => "Homme",
            "femme" or "f" or "féminin" or "feminin" or "2" => "Femme",
            "autre" => "Autre",
            _ => "Autre"
        };
    }
}
