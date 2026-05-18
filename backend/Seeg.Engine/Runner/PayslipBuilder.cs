using Dapper;
using Npgsql;
using Seeg.Engine.Dsl;

namespace Seeg.Engine.Runner;

/// <summary>One row in <c>rules.rubrique_binding</c>, expanded for evaluation.</summary>
public sealed record RubriqueBinding(
    string         RubriqueCode,
    string         FormulaCode,
    int            FormulaVersion,
    string         BindingKind,        // 'amount' | 'base' | 'rate' | 'quantity' | 'condition'
    string         DslSource,
    int            DisplayOrder,
    string         Section);

/// <summary>Inputs needed to compute one payslip.</summary>
public sealed record PayslipInputs(
    long       EmployeeId,
    long       PeriodId,
    DateOnly   PayDate,
    DateOnly   PeriodStart,
    DateOnly   PeriodEnd,
    Dictionary<string, Value> Variables);

/// <summary>Result of one payslip calculation.</summary>
public sealed record PayslipResult(
    long EmployeeId,
    long PeriodId,
    decimal NetAPayer,
    IReadOnlyList<PayslipLineOut> Lines,
    IReadOnlyList<string> Warnings);

public sealed record PayslipLineOut(
    string  RubriqueCode,
    string  Section,
    int     DisplayOrder,
    decimal? Base,
    decimal? Rate,
    decimal? Quantity,
    decimal Amount,
    short    Sign);

/// <summary>
/// Builds one payslip by walking the active <c>rules.rubrique_binding</c>
/// rows in <c>display_order</c>, evaluating each formula in a shared
/// <see cref="PayslipScope"/> so later rubriques can <c>prior(...)</c>
/// earlier ones.
/// </summary>
public sealed class PayslipBuilder
{
    readonly NpgsqlDataSource    _db;
    readonly IReferenceLookups   _refs;
    readonly Dictionary<string, CompiledFormula> _cache = new(StringComparer.Ordinal);

    public PayslipBuilder(NpgsqlDataSource db, IReferenceLookups refs)
    {
        _db = db; _refs = refs;
    }

    public async Task<PayslipResult> BuildAsync(PayslipInputs inputs, CancellationToken ct = default)
    {
        var bindings = await LoadBindingsAsync(inputs.PayDate, ct);
        var scope    = new PayslipScope();
        var ctx      = new PayrollContext(inputs.Variables, scope, _refs,
                                          inputs.PayDate, inputs.EmployeeId);

        // pre-set period dates in the var bag so DSL can read them
        ctx.Set("pay_date",     new Value(inputs.PayDate));
        ctx.Set("period_start", new Value(inputs.PeriodStart));
        ctx.Set("period_end",   new Value(inputs.PeriodEnd));
        ctx.Set("employee_id",  Value.Of((decimal)inputs.EmployeeId));

        var conventionAmounts = ConventionIndemnitySeeder.Seed(
            _refs, scope, inputs.EmployeeId, inputs.PayDate);

        var lines    = new List<PayslipLineOut>();
        var warnings = new List<string>();
        decimal net  = 0m;
        var boundCodes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Group bindings by rubrique so we can compute base/rate/quantity then amount.
        foreach (var grp in bindings.GroupBy(b => b.RubriqueCode))
        {
            boundCodes.Add(grp.Key);
            decimal? @base = null, rate = null, qty = null;
            decimal  amount = 0m;
            int order  = grp.First().DisplayOrder;
            string section = grp.First().Section;
            try
            {
                if (conventionAmounts.TryGetValue(grp.Key, out var convAmt))
                {
                    amount = convAmt;
                    goto recordConvention;
                }

                foreach (var b in grp.OrderBy(b => b.BindingKind switch
                {
                    "base" => 0, "rate" => 1, "quantity" => 2,
                    "condition" => 3, "amount" => 4, _ => 5
                }))
                {
                    var f = Compile(b);
                    var v = f.Evaluate(ctx).AsNumber();
                    switch (b.BindingKind)
                    {
                        case "base":     @base = v; ctx.Set("base", Value.Of(v));       break;
                        case "rate":     rate  = v; ctx.Set("rate", Value.Of(v));       break;
                        case "quantity": qty   = v; ctx.Set("quantity", Value.Of(v));   break;
                        case "condition":
                            // truthy condition gates the amount; falsy ⇒ amount = 0 and skip eval
                            if (!v.Equals(0m)) continue;
                            amount = 0m; goto record;
                        case "amount":   amount = v; break;
                    }
                }
                recordConvention:
                record:
                scope.SetOutput(grp.Key, amount, section);
            }
            catch (Exception ex)
            {
                warnings.Add($"{grp.Key}: {ex.Message}");
                continue;
            }
            short sign = (short)(amount >= 0 ? 1 : -1);
            lines.Add(new PayslipLineOut(grp.Key, section, order, @base, rate, qty, amount, sign));
        }

        // Rubriques conventionnelles sans binding (clé = code IND_* canonique).
        foreach (var (code, amt) in conventionAmounts)
        {
            if (!code.StartsWith("IND_", StringComparison.Ordinal)) continue;
            if (boundCodes.Contains(code)) continue;
            scope.SetOutput(code, amt, "GAIN_IMP");
            lines.Add(new PayslipLineOut(code, "GAIN_IMP", 900, null, null, null, amt, 1));
        }

        // NET_A_PAYER convention.  Order matters: NET_MOIS is the bulletin's
        // bottom line (= what the employee actually receives); NET is the
        // taxable base used to drive IRPP/TCS — picking NET as the headline
        // figure would dramatically under-state pay.
        if (scope.TryGetOutput("NET_MOIS", out var nm) && nm != 0m)        net = nm;
        else if (scope.TryGetOutput("NET", out var explicitNet) && explicitNet != 0m) net = explicitNet;
        else net = lines.Sum(l => l.Amount * l.Sign);

        return new PayslipResult(inputs.EmployeeId, inputs.PeriodId, net, lines, warnings);
    }

    CompiledFormula Compile(RubriqueBinding b)
    {
        var key = $"{b.FormulaCode}:{b.FormulaVersion}";
        if (_cache.TryGetValue(key, out var f)) return f;
        f = CompiledFormula.Parse(b.FormulaCode, b.FormulaVersion, b.DslSource);
        _cache[key] = f;
        return f;
    }

    async Task<IReadOnlyList<RubriqueBinding>> LoadBindingsAsync(DateOnly payDate, CancellationToken ct)
    {
        await using var conn = await _db.OpenConnectionAsync(ct);
        var rows = await conn.QueryAsync<RubriqueBinding>(@"
            SELECT  rb.rubrique_code  AS RubriqueCode,
                    rb.formula_code   AS FormulaCode,
                    rb.formula_version AS FormulaVersion,
                    rb.binding_kind   AS BindingKind,
                    f.dsl_source      AS DslSource,
                    r.display_order   AS DisplayOrder,
                    r.section         AS Section
              FROM rules.rubrique_binding rb
              JOIN rules.formula  f ON f.code = rb.formula_code AND f.version = rb.formula_version
              JOIN pay.rubrique   r ON r.code = rb.rubrique_code
             WHERE rb.effective_period @> @d::date
               AND f.effective_period  @> @d::date
             ORDER BY r.display_order", new { d = payDate.ToDateTime(TimeOnly.MinValue) });
        return rows.ToList();
    }
}
