namespace Seeg.Engine.Runner;

/// <summary>
/// Alimente le <see cref="PayslipScope"/> avec les montants de
/// <c>core.cat_conv_indemnity</c> pour l'affectation active de l'agent.
/// Mappe aussi vers les codes rubriques historiques META4 (INDEM_TRAN, …).
/// </summary>
public static class ConventionIndemnitySeeder
{
    /// <summary>Codes rubriques alimentés dans le scope (évite le double comptage BRUT / BRUT_ELARGI).</summary>
    static readonly (string ConvCode, string[] ScopeRubriqueCodes)[] ScopeMap =
    [
        ("IND_LOGEMENT",    ["LOG_T_NIMP"]),
        ("IND_TRANSPORT",   ["INDEM_TRAN"]),
        ("IND_VEHICULE",    ["VEH_T_NIMP"]),
        ("IND_EAU_ELEC",    ["IND_EAU_ELEC"]),
        ("IND_FONCTION",    ["IND_FONCTION"]),
        ("IND_REPRESENT",   ["IND_REPRESENT"]),
        ("IND_DOMESTICITE", ["IND_DOMESTICITE"]),
        ("IND_RESPONSABIL", ["IND_RESPONSABIL"]),
        ("IND_CONTRAINTE",  ["IND_CONTRAINTE"]),
        ("IND_SALISSURE",   ["IND_SALISSURE"]),
        ("IND_RELEVE",      ["IND_RELEVE"]),
    ];

    /// <summary>Montants par code rubrique (clé insensible à la casse).</summary>
    public static IReadOnlyDictionary<string, decimal> Seed(
        IReferenceLookups refs,
        PayslipScope scope,
        long employeeId,
        DateOnly payDate)
    {
        var cat = refs.CatConvId(employeeId, payDate);
        var ech = refs.Echelon(employeeId, payDate);
        var amounts = new Dictionary<string, decimal>(StringComparer.OrdinalIgnoreCase);
        if (cat == 0) return amounts;

        foreach (var (conv, rubriques) in ScopeMap)
        {
            var amt = refs.CatConvIndemnity(cat, conv, ech, payDate);
            if (amt == 0m) continue;

            amounts[conv] = amt;
            foreach (var code in rubriques)
            {
                amounts[code] = amt;
                scope.SetOutput(code, amt, "GAIN_IMP");
            }
        }

        return amounts;
    }
}
