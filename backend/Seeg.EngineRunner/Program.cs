// Stand-alone replay tool: pulls every payslip for a given period from
// pay.payslip / pay.payslip_line, runs the new engine on each one, and prints
// per-rubrique mismatch stats + a net-pay accuracy summary.
//
//   dotnet run --project backend/Seeg.EngineRunner -- 291 [--limit 200]

using Dapper;
using Npgsql;
using Seeg.Engine.Dsl;
using Seeg.Engine.Runner;

if (args.Length < 1 || !long.TryParse(args[0], out var periodId))
{
    Console.Error.WriteLine("usage: Seeg.EngineRunner <periodId> [--limit N]");
    return 2;
}
int limit = 0;
long? debugEmp = null;
bool noInputs = false;
for (int i = 1; i < args.Length; i++)
{
    if (args[i] == "--limit" && i + 1 < args.Length) int.TryParse(args[i + 1], out limit);
    if (args[i] == "--employee" && i + 1 < args.Length) debugEmp = long.Parse(args[i + 1]);
    if (args[i] == "--no-inputs") noInputs = true;
}

var cs = Environment.GetEnvironmentVariable("PG_CS")
       ?? "Host=localhost;Port=5432;Database=seeg;Username=seeg;Password=ChangeMe_2026;Pooling=true";
await using var ds = new NpgsqlDataSourceBuilder(cs).Build();

var refs = new PgReferenceLookups(ds);
await refs.ReloadAsync();
var builder = new PayslipBuilder(ds, refs);

await using var conn = await ds.OpenConnectionAsync();
var period = await conn.QueryFirstAsync<(long Id, string Label, DateTime PayDate, DateTime PeriodStart, DateTime PeriodEnd)>(@"
    SELECT id           AS ""Id"",
           label        AS ""Label"",
           pay_date     AS ""PayDate"",
           period_start AS ""PeriodStart"",
           period_end   AS ""PeriodEnd""
      FROM pay.period WHERE id=@p", new { p = periodId });

Console.WriteLine($"Period {period.Id} '{period.Label}'  pay_date={period.PayDate:yyyy-MM-dd}");

string lim = limit > 0 ? $"LIMIT {limit}" : "";
var employees = (debugEmp is { } de
    ? new List<long> { de }
    : (await conn.QueryAsync<long>($@"
        SELECT employee_id FROM pay.payslip WHERE period_id=@p
         ORDER BY employee_id {lim}", new { p = periodId })).ToList());
Console.WriteLine($"Employees: {employees.Count}");

var payDate     = DateOnly.FromDateTime(period.PayDate);
var periodStart = DateOnly.FromDateTime(period.PeriodStart);
var periodEnd   = DateOnly.FromDateTime(period.PeriodEnd);

int ok = 0, warn = 0, err = 0;
decimal sumAbsDelta = 0m;
decimal sumAbsRef   = 0m;
int withinFcfa1     = 0;     // |delta| <= 1 FCFA
int withinFcfa100   = 0;
var perRubMismatch  = new Dictionary<string, (int Mismatches, decimal SumAbsDelta, int Total)>(StringComparer.Ordinal);
var topDeltas       = new List<(long Emp, decimal Engine, decimal Ref, decimal Delta)>();

foreach (var empId in employees)
{
    try
    {
        // Reference META4 figures.  We deliberately prefer the NET_MOIS
        // rubrique line over pay.payslip.net_a_payer because the latter is
        // sometimes populated with CPTA_REGLE (allocation congés / lump
        // payouts) instead of the recurring monthly net — which is what the
        // engine actually computes.  Falls back to net_a_payer when NET_MOIS
        // is missing.
        var refLines = (await conn.QueryAsync<(string Code, decimal Amount)>(@"
            SELECT pl.rubrique_code AS ""Code"", pl.amount AS ""Amount""
              FROM pay.payslip_line pl
              JOIN pay.payslip ps ON ps.id = pl.payslip_id
             WHERE ps.employee_id=@e AND ps.period_id=@p", new { e = empId, p = periodId }))
            .ToDictionary(x => x.Code, x => x.Amount, StringComparer.Ordinal);
        var refNet = refLines.TryGetValue("NET_MOIS", out var nm) && nm > 0
                   ? nm
                   : (await conn.ExecuteScalarAsync<decimal?>(@"
                       SELECT net_a_payer FROM pay.payslip
                        WHERE employee_id=@e AND period_id=@p",
                       new { e = empId, p = periodId }) ?? 0m);

        // Feed META4 amounts as inputs (pass-through formulas read them by name).
        // With --no-inputs we strip the cross-derived rubriques so the engine
        // must compute them: this surfaces the real downstream accuracy.
        var vars = refLines.ToDictionary(kv => kv.Key, kv => Value.Of(kv.Value), StringComparer.Ordinal);
        if (noInputs)
        {
            foreach (var c in new[] { "BRUT", "BASE_CNSS", "NET", "NET_MOIS",
                                      "CNSS_EMP", "CNAMGS_EMP", "TCS", "ISR",
                                      "CNSS_COMP", "CNAMGS_COM", "COTIS_FNH", "CFP_COMP" })
                vars.Remove(c);
        }

        var inputs = new PayslipInputs(empId, periodId, payDate,
                                       periodStart, periodEnd, vars);
        var result = await builder.BuildAsync(inputs);

        if (debugEmp is not null)
        {
            Console.WriteLine($"-- inputs ({vars.Count}) --");
            foreach (var kv in vars.OrderBy(k => k.Key))
                Console.WriteLine($"   {kv.Key,-14} = {kv.Value.AsNumber(),15:N2}");
            Console.WriteLine($"-- engine lines ({result.Lines.Count}) --");
            foreach (var l in result.Lines.OrderBy(l => l.DisplayOrder))
            {
                var rf = refLines.TryGetValue(l.RubriqueCode, out var r) ? r : 0m;
                Console.WriteLine($"   {l.RubriqueCode,-14} eng={l.Amount,15:N2}  ref={rf,15:N2}  Δ={l.Amount - rf,15:N2}");
            }
            Console.WriteLine($"   NET_A_PAYER    eng={result.NetAPayer,15:N2}  ref={refNet,15:N2}");
            if (result.Warnings.Count > 0)
                foreach (var w in result.Warnings) Console.WriteLine("   WARN: " + w);
        }

        // Per-line delta accounting
        foreach (var l in result.Lines)
        {
            var refAmt = refLines.TryGetValue(l.RubriqueCode, out var r) ? r : 0m;
            var d = Math.Abs(l.Amount - refAmt);
            var t = perRubMismatch.GetValueOrDefault(l.RubriqueCode);
            t.Total++;
            if (d > 0.5m) t.Mismatches++;
            t.SumAbsDelta += d;
            perRubMismatch[l.RubriqueCode] = t;
        }

        var delta = result.NetAPayer - refNet;
        sumAbsDelta += Math.Abs(delta);
        sumAbsRef   += Math.Abs(refNet);
        if (Math.Abs(delta) <= 1m)   withinFcfa1++;
        if (Math.Abs(delta) <= 100m) withinFcfa100++;

        topDeltas.Add((empId, result.NetAPayer, refNet, delta));
        if (result.Warnings.Count > 0) warn++;
        else ok++;
    }
    catch (Exception ex)
    {
        err++;
        if (err <= 3) Console.Error.WriteLine($"  err employee={empId}: {ex.Message}");
    }
}

Console.WriteLine();
Console.WriteLine($"=== Net à payer accuracy ===");
Console.WriteLine($"  ok={ok}  warn={warn}  err={err}");
Console.WriteLine($"  within ±1 FCFA   : {withinFcfa1,6} / {employees.Count}  ({100.0 * withinFcfa1 / employees.Count:F2}%)");
Console.WriteLine($"  within ±100 FCFA : {withinFcfa100,6} / {employees.Count}  ({100.0 * withinFcfa100 / employees.Count:F2}%)");
Console.WriteLine($"  Σ|delta|         : {sumAbsDelta:N0} FCFA");
Console.WriteLine($"  Σ|ref|           : {sumAbsRef:N0} FCFA");
Console.WriteLine($"  rel error        : {(sumAbsRef > 0 ? 100.0 * (double)sumAbsDelta / (double)sumAbsRef : 0):F4}%");

Console.WriteLine();
Console.WriteLine($"=== Per-rubrique mismatch (sorted by Σ|Δ|) ===");
foreach (var kv in perRubMismatch.OrderByDescending(x => x.Value.SumAbsDelta).Take(20))
    Console.WriteLine($"  {kv.Key,-14}  mismatches {kv.Value.Mismatches,5}/{kv.Value.Total,-5}  Σ|Δ|={kv.Value.SumAbsDelta,15:N0}");

Console.WriteLine();
Console.WriteLine($"=== Worst 10 employees by |Δ net| ===");
foreach (var t in topDeltas.OrderByDescending(t => Math.Abs(t.Delta)).Take(10))
    Console.WriteLine($"  emp={t.Emp,7}  engine={t.Engine,15:N0}  ref={t.Ref,15:N0}  Δ={t.Delta,15:N0}");

return err == 0 ? 0 : 1;
