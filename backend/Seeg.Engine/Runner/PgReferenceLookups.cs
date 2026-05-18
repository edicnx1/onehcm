using Dapper;
using Npgsql;

namespace Seeg.Engine.Runner;

/// <summary>
/// Postgres-backed reference look-ups.  Caches everything in memory: the
/// tables are tiny (≤ 50 rows each) and only change at fiscal-year
/// boundaries.  Concurrent reads are safe; writes (i.e. cache reload)
/// happen via <see cref="ReloadAsync"/>.
/// </summary>
public sealed class PgReferenceLookups : IReferenceLookups
{
    readonly NpgsqlDataSource _ds;
    volatile Snapshot _snap = new(Array.Empty<IrppRow>(), Array.Empty<RateRow>(),
                                  Array.Empty<GridRow>(), Array.Empty<IndemnityRow>(),
                                  Array.Empty<AsgRow>(), new Dictionary<long, decimal>());

    public PgReferenceLookups(NpgsqlDataSource ds) { _ds = ds; }

    record IrppRow(int Bracket, decimal Min, decimal? Max, decimal Pct, decimal Minorant,
                   DateOnly From, DateOnly? To);
    record RateRow(string Code, decimal Pct, DateOnly From, DateOnly? To);
    record GridRow(int Cat, int Echelon, decimal Base, DateOnly From, DateOnly? To);
    record IndemnityRow(int Cat, string Rubrique, decimal? BaseAmount, decimal? Pct, short? RefEchelon,
                        DateOnly From, DateOnly? To);
    /// <summary>One row in <c>hr.assignment</c>, expanded for fast lookup.</summary>
    record AsgRow(long EmployeeId, decimal? BaseSalary, int CatConvId, int Echelon,
                  DateOnly From, DateOnly? To);
    record Snapshot(IReadOnlyList<IrppRow> Irpp,
                    IReadOnlyList<RateRow> Rates,
                    IReadOnlyList<GridRow> Grid,
                    IReadOnlyList<IndemnityRow> Indemnities,
                    IReadOnlyList<AsgRow>  Asg,
                    IReadOnlyDictionary<long, decimal> FiscalParts);

    public async Task ReloadAsync(CancellationToken ct = default)
    {
        await using var conn = await _ds.OpenConnectionAsync(ct);
        var irpp = (await conn.QueryAsync<(int, decimal, decimal?, decimal, decimal, DateOnly, DateOnly?)>(@"
            SELECT bracket_index, min_amount, max_amount, rate_pct, minorant,
                   lower(effective_period)::date, upper(effective_period)::date
              FROM core.tax_irpp_bracket
             ORDER BY bracket_index"))
            .Select(t => new IrppRow(t.Item1, t.Item2, t.Item3, t.Item4, t.Item5, t.Item6, t.Item7))
            .ToList();
        var rates = (await conn.QueryAsync<(string, decimal, DateOnly, DateOnly?)>(@"
            SELECT code, rate_pct,
                   lower(effective_period)::date, upper(effective_period)::date
              FROM core.contribution_rate"))
            .Select(t => new RateRow(t.Item1, t.Item2, t.Item3, t.Item4))
            .ToList();
        var grid = new List<GridRow>();   // salary_grid table is optional
        try
        {
            grid = (await conn.QueryAsync<(int, int, decimal, DateOnly, DateOnly?)>(@"
                SELECT cat_conv_id, echelon, base_salary,
                       lower(effective_period)::date, upper(effective_period)::date
                  FROM core.salary_grid"))
                .Select(t => new GridRow(t.Item1, t.Item2, t.Item3, t.Item4, t.Item5))
                .ToList();
        }
        catch (Npgsql.PostgresException) { /* table may not exist yet */ }

        var indemnities = new List<IndemnityRow>();
        try
        {
            indemnities = (await conn.QueryAsync<(int, string, decimal?, decimal?, short?, DateOnly, DateOnly?)>(@"
                SELECT cat_conv_id, rubrique_code, base_amount, pct, ref_echelon,
                       lower(effective_period)::date, upper(effective_period)::date
                  FROM core.cat_conv_indemnity"))
                .Select(t => new IndemnityRow(t.Item1, t.Item2, t.Item3, t.Item4, t.Item5, t.Item6, t.Item7))
                .ToList();
        }
        catch (Npgsql.PostgresException) { /* table may not exist yet */ }

        // hr.assignment is large (one row per (employee, period of validity)).
        // We pull only the columns we need and order so binary search is cheap.
        var asg = (await conn.QueryAsync<(long, decimal?, short?, short?, DateOnly, DateOnly?)>(@"
            SELECT employee_id,
                   base_salary,
                   cat_conv_id,
                   echelon,
                   lower(effective_period)::date,
                   upper(effective_period)::date
              FROM hr.assignment"))
            .Select(t => new AsgRow(t.Item1, t.Item2, t.Item3 ?? 0, t.Item4 ?? 0, t.Item5, t.Item6))
            .ToList();

        // hr.employee.fiscal_parts is a per-employee static value (no period
        // versioning in the schema).  Cache it as a dictionary for O(1) lookup.
        var fp = (await conn.QueryAsync<(long, decimal?)>(@"
            SELECT id, fiscal_parts FROM hr.employee"))
            .ToDictionary(t => t.Item1, t => t.Item2 ?? 1m);

        _snap = new Snapshot(irpp, rates, grid, indemnities, asg, fp);
    }

    public decimal FiscalParts(long employeeId)
        => _snap.FiscalParts.TryGetValue(employeeId, out var v) && v > 0 ? v : 1m;

    public decimal IrppBracket(decimal income, DateOnly d)
    {
        if (income <= 0) return 0m;
        foreach (var b in _snap.Irpp)
        {
            if (b.From > d || (b.To is { } to && to <= d)) continue;
            var max = b.Max ?? decimal.MaxValue;
            if (income >= b.Min && income < max)
                return decimal.Round(income * b.Pct / 100m - b.Minorant, 0, MidpointRounding.ToEven);
        }
        return 0m;
    }

    public decimal ContributionRate(string code, DateOnly d)
    {
        foreach (var r in _snap.Rates)
            if (string.Equals(r.Code, code, StringComparison.OrdinalIgnoreCase)
                && r.From <= d && (r.To is null || r.To > d))
                return r.Pct;
        return 0m;
    }

    public decimal SalaryGrid(int cat, int ech, DateOnly d)
    {
        foreach (var g in _snap.Grid)
            if (g.Cat == cat && g.Echelon == ech
                && g.From <= d && (g.To is null || g.To > d))
                return g.Base;
        return 0m;
    }

    AsgRow? FindAsg(long employeeId, DateOnly d)
    {
        // The snapshot is unsorted so we linear-scan; with ~4k rows and the
        // exclusion constraint guaranteeing no overlap we can return as soon
        // as the date matches.
        foreach (var a in _snap.Asg)
            if (a.EmployeeId == employeeId
                && a.From <= d && (a.To is null || a.To > d))
                return a;
        return null;
    }

    public decimal ContractualBase(long employeeId, DateOnly d)
        => FindAsg(employeeId, d)?.BaseSalary ?? 0m;

    public int CatConvId(long employeeId, DateOnly d)
        => FindAsg(employeeId, d)?.CatConvId ?? 0;

    public int Echelon(long employeeId, DateOnly d)
        => FindAsg(employeeId, d)?.Echelon ?? 0;

    public decimal CatConvIndemnity(int catConvId, string rubriqueCode, int echelon, DateOnly d)
    {
        if (catConvId == 0 || string.IsNullOrWhiteSpace(rubriqueCode)) return 0m;

        foreach (var row in _snap.Indemnities)
        {
            if (row.Cat != catConvId
                || !string.Equals(row.Rubrique, rubriqueCode, StringComparison.OrdinalIgnoreCase)
                || row.From > d || (row.To is { } to && to <= d))
                continue;

            if (row.BaseAmount is { } fixedAmt)
                return fixedAmt;

            if (row.Pct is { } pct && row.RefEchelon is { } refEch)
            {
                var gridBase = SalaryGrid(catConvId, refEch, d);
                if (gridBase == 0m && refEch != echelon)
                    gridBase = SalaryGrid(catConvId, echelon, d);
                if (gridBase == 0m)
                    gridBase = MinGridBaseForCat(catConvId, d);
                return decimal.Round(gridBase * pct / 100m, 0, MidpointRounding.ToEven);
            }
        }

        return 0m;
    }

    decimal MinGridBaseForCat(int catConvId, DateOnly d)
    {
        decimal? min = null;
        foreach (var g in _snap.Grid)
            if (g.Cat == catConvId && g.From <= d && (g.To is null || g.To > d))
                min = min is null ? g.Base : Math.Min(min.Value, g.Base);
        return min ?? 0m;
    }
}
