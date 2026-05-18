using Seeg.Engine.Builtins;
using Seeg.Engine.Dsl;

namespace Seeg.Engine.Runner;

/// <summary>
/// Eval context for one payslip — adds payroll-aware look-ups
/// (<c>prior</c>, <c>cumul_ytd</c>, <c>irpp_bracket</c>, <c>cnss_rate</c>,
/// <c>salary_grid</c>) on top of the standard library.
/// </summary>
public sealed class PayrollContext : EvalContext
{
    readonly IReferenceLookups _refs;
    readonly PayslipScope      _scope;
    readonly DateOnly          _payDate;
    readonly long              _employeeId;

    public PayrollContext(
        IDictionary<string, Value> inputs,
        PayslipScope scope,
        IReferenceLookups refs,
        DateOnly payDate,
        long employeeId = 0)
        : base(inputs)
    {
        _scope      = scope;
        _refs       = refs;
        _payDate    = payDate;
        _employeeId = employeeId;
    }

    /// <summary>
    /// Payroll variant: unknown variables resolve to 0 instead of throwing.
    /// Rubriques are sparse on real payslips (an employee rarely has every
    /// possible gain/retenue) and a missing capture should not crash the
    /// engine — the META4 baseline historically treated absent rubriques as 0.
    /// </summary>
    public override Value Get(string n)
        => TryGet(n, out var v) ? v : Value.Of(0m);

    public override Value Call(string n, IReadOnlyList<Value> args) => n switch
    {
        "prior"            => Prior(args),
        "sum_section"      => SumSection(args),
        "cumul_ytd"        => CumulYtd(args),
        "irpp_bracket"     => Irpp(args),
        "cnss_rate"        => CnssRate(args),
        "cnamgs_rate"      => CnssRate(args),       // identical lookup table, different fund_code arg
        "salary_grid"         => SalaryGrid(args),
        "cat_conv_indemnity"  => CatConvIndemnity(args),
        "contractual_base" => ContractualBase(args),
        "cat_conv_id"      => CatConvId(args),
        "echelon"          => Echelon(args),
        "fiscal_parts"     => FiscalParts(args),
        _                  => StandardLibrary.Knows(n)
                                ? StandardLibrary.Invoke(n, args)
                                : throw new UnknownFunctionException(n),
    };

    Value Prior(IReadOnlyList<Value> args)
    {
        if (args.Count != 1) throw new EvalException("prior requires (rubrique_code)");
        var code = args[0].AsString();
        return _scope.TryGetOutput(code, out var v) ? Value.Of(v) : Value.Of(0m);
    }

    /// <summary><c>sum_section("GAIN_NIMP")</c> → sum of every prior rubrique
    /// whose <c>pay.rubrique.section</c> equals the given code.  Used by the
    /// NET_MOIS / BRUT aggregates to avoid hard-coding the full rubrique list.</summary>
    Value SumSection(IReadOnlyList<Value> args)
    {
        if (args.Count != 1) throw new EvalException("sum_section requires (section_code)");
        return Value.Of(_scope.SumSection(args[0].AsString()));
    }

    Value CumulYtd(IReadOnlyList<Value> args)
    {
        if (args.Count != 1) throw new EvalException("cumul_ytd requires (rubrique_code)");
        var code = args[0].AsString();
        return _scope.TryGetYtdCumul(code, out var v) ? Value.Of(v) : Value.Of(0m);
    }

    Value Irpp(IReadOnlyList<Value> args)
    {
        if (args.Count is < 1 or > 2) throw new EvalException("irpp_bracket requires (income[, date])");
        var income = args[0].AsNumber();
        var date   = args.Count == 2 ? AsDate(args[1]) : _payDate;
        return Value.Of(_refs.IrppBracket(income, date));
    }

    Value CnssRate(IReadOnlyList<Value> args)
    {
        if (args.Count is < 1 or > 2) throw new EvalException("cnss_rate requires (fund_code[, date])");
        var code = args[0].AsString();
        var date = args.Count == 2 ? AsDate(args[1]) : _payDate;
        return Value.Of(_refs.ContributionRate(code, date));
    }

    Value SalaryGrid(IReadOnlyList<Value> args)
    {
        if (args.Count is < 2 or > 3) throw new EvalException("salary_grid requires (cat, ech[, date])");
        var cat = (int)args[0].AsNumber();
        var ech = (int)args[1].AsNumber();
        var dt  = args.Count == 3 ? AsDate(args[2]) : _payDate;
        return Value.Of(_refs.SalaryGrid(cat, ech, dt));
    }

    /// <summary><c>cat_conv_indemnity("IND_LOGEMENT")</c> — montant conventionnel pour l'agent courant.</summary>
    Value CatConvIndemnity(IReadOnlyList<Value> args)
    {
        if (args.Count is < 1 or > 2) throw new EvalException("cat_conv_indemnity requires (rubrique_code[, date])");
        var code = args[0].AsString();
        var dt   = args.Count == 2 ? AsDate(args[1]) : _payDate;
        var cat  = _refs.CatConvId(_employeeId, dt);
        var ech  = _refs.Echelon(_employeeId, dt);
        return Value.Of(_refs.CatConvIndemnity(cat, code, ech, dt));
    }

    /// <summary>
    /// <c>contractual_base()</c>            → current employee's base
    /// <c>contractual_base(employee_id)</c> → arbitrary employee's base
    /// </summary>
    Value ContractualBase(IReadOnlyList<Value> args)
    {
        var emp = args.Count == 0 ? _employeeId : (long)args[0].AsNumber();
        if (emp == 0) throw new EvalException("contractual_base needs an employee_id (no implicit one set)");
        return Value.Of(_refs.ContractualBase(emp, _payDate));
    }

    Value CatConvId(IReadOnlyList<Value> args)
    {
        var emp = args.Count == 0 ? _employeeId : (long)args[0].AsNumber();
        return Value.Of((decimal)_refs.CatConvId(emp, _payDate));
    }

    Value Echelon(IReadOnlyList<Value> args)
    {
        var emp = args.Count == 0 ? _employeeId : (long)args[0].AsNumber();
        return Value.Of((decimal)_refs.Echelon(emp, _payDate));
    }

    /// <summary>
    /// <c>fiscal_parts()</c>            → current employee's quotient familial
    /// <c>fiscal_parts(employee_id)</c> → arbitrary employee
    /// </summary>
    Value FiscalParts(IReadOnlyList<Value> args)
    {
        var emp = args.Count == 0 ? _employeeId : (long)args[0].AsNumber();
        if (emp == 0) throw new EvalException("fiscal_parts needs an employee_id (no implicit one set)");
        return Value.Of(_refs.FiscalParts(emp));
    }

    static DateOnly AsDate(Value v) => v.Raw switch
    {
        DateOnly d => d,
        DateTime t => DateOnly.FromDateTime(t),
        string s when DateOnly.TryParse(s,
            System.Globalization.CultureInfo.InvariantCulture,
            System.Globalization.DateTimeStyles.None, out var p) => p,
        _ => throw new EvalException($"cannot convert '{v}' to date"),
    };
}
