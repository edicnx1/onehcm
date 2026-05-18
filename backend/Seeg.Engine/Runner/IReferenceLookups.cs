using Seeg.Engine.Dsl;

namespace Seeg.Engine.Runner;

/// <summary>
/// Read-only payroll reference look-ups exposed to the DSL via the
/// <see cref="PayrollContext"/>.  Implementations are typically backed by
/// <c>core.tax_irpp_bracket</c>, <c>core.contribution_rate</c> and
/// <c>core.salary_grid</c>.  They are pure: same input ⇒ same output.
/// </summary>
public interface IReferenceLookups
{
    /// <summary>
    /// Compute the IRPP (income tax) for a given monthly net taxable income
    /// and pay date.  Implementations walk the bracket table in
    /// <c>core.tax_irpp_bracket</c>.
    /// </summary>
    decimal IrppBracket(decimal income, DateOnly payDate);

    /// <summary>
    /// Look up the contribution rate (CNSS, CNAMGS, …) for a given fund code
    /// and pay date, returning a percent (e.g. 2.5 for 2.5%).
    /// </summary>
    decimal ContributionRate(string fundCode, DateOnly payDate);

    /// <summary>
    /// Look up the gridded base salary for a (category, échelon, date).
    /// </summary>
    decimal SalaryGrid(int catConvId, int echelon, DateOnly payDate);

    /// <summary>
    /// Per-employee contractual base salary as recorded in
    /// <c>hr.assignment.base_salary</c> for the assignment that covers
    /// the given pay date.  Returns 0 when no assignment is active.
    /// </summary>
    decimal ContractualBase(long employeeId, DateOnly payDate);

    /// <summary>
    /// Convention category id for the active assignment on <paramref name="payDate"/>.
    /// 0 when unavailable.
    /// </summary>
    int CatConvId(long employeeId, DateOnly payDate);

    /// <summary>
    /// Échelon for the active assignment on <paramref name="payDate"/>.
    /// 0 when unavailable.
    /// </summary>
    int Echelon(long employeeId, DateOnly payDate);

    /// <summary>
    /// Quotient familial — number of fiscal parts for IRPP.  Read from
    /// <c>hr.employee.fiscal_parts</c>.  Returns 1 when unavailable so the
    /// IRPP formula degrades gracefully (single-share quotient).
    /// </summary>
    decimal FiscalParts(long employeeId);

    /// <summary>
    /// Montant d'indemnité conventionnelle pour une CatConv et une rubrique
    /// (<c>core.cat_conv_indemnity</c>).  Utilise <paramref name="echelon"/>
    /// pour les montants en % du salaire de grille (ex. IND_FONCTION).
    /// </summary>
    decimal CatConvIndemnity(int catConvId, string rubriqueCode, int echelon, DateOnly payDate);
}

/// <summary>
/// Per-payslip context: scoped to one (employee, period).  Holds the
/// current rubrique outputs so <c>prior(code)</c> works, plus year-to-date
/// cumuls for <c>cumul_ytd(code)</c>.
/// </summary>
public sealed class PayslipScope
{
    readonly Dictionary<string, decimal> _outputs    = new(StringComparer.Ordinal);
    readonly Dictionary<string, string>  _sections   = new(StringComparer.Ordinal);
    readonly Dictionary<string, decimal> _ytdCumuls  = new(StringComparer.Ordinal);

    public void SetOutput(string rubriqueCode, decimal amount, string? section = null)
    {
        _outputs[rubriqueCode] = amount;
        if (section is not null) _sections[rubriqueCode] = section;
    }
    public bool TryGetOutput(string rubriqueCode, out decimal amount) => _outputs.TryGetValue(rubriqueCode, out amount);

    public void SetYtdCumul(string rubriqueCode, decimal amount) => _ytdCumuls[rubriqueCode] = amount;
    public bool TryGetYtdCumul(string rubriqueCode, out decimal amount) => _ytdCumuls.TryGetValue(rubriqueCode, out amount);

    public IReadOnlyDictionary<string, decimal> Outputs => _outputs;

    /// <summary>Sum of all rubrique amounts whose section equals <paramref name="section"/>.</summary>
    public decimal SumSection(string section)
    {
        decimal acc = 0m;
        foreach (var (code, sec) in _sections)
            if (string.Equals(sec, section, StringComparison.OrdinalIgnoreCase)
                && _outputs.TryGetValue(code, out var v))
                acc += v;
        return acc;
    }
}
