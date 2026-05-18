using Seeg.Engine.Dsl;

namespace Seeg.Engine.Builtins;

/// <summary>
/// Date / pro-rata helpers used by month-partial rubriques (CP, ticket resto,
/// hires/leavers, etc.).
/// </summary>
public static class DateLib
{
    /// <summary>days_in_month(date) — calendar days in the month of the given date.</summary>
    public static Value DaysInMonth(IReadOnlyList<Value> args)
    {
        if (args.Count != 1) throw new EvalException("days_in_month requires 1 argument");
        var d = AsDate(args[0]);
        return Value.Of((decimal)DateTime.DaysInMonth(d.Year, d.Month));
    }

    /// <summary>
    /// prorata_days(start, end, period_start, period_end) — number of paid
    /// days inside [period_start, period_end] given the employment window
    /// [start, end].  Used for hires, departures and partial months.
    /// Returns days_in_month(period_start) by default for full months.
    /// </summary>
    public static Value ProrataDays(IReadOnlyList<Value> args)
    {
        if (args.Count != 4) throw new EvalException("prorata_days requires (start, end, period_start, period_end)");
        var s  = AsDate(args[0]);
        var e  = args[1].IsNull ? DateOnly.MaxValue : AsDate(args[1]);
        var ps = AsDate(args[2]);
        var pe = AsDate(args[3]);
        var lo = s  > ps ? s  : ps;
        var hi = e  < pe ? e  : pe;
        if (hi < lo) return Value.Of(0m);
        return Value.Of((decimal)(hi.DayNumber - lo.DayNumber + 1));
    }

    /// <summary>months_between(a, b) — calendar-month difference (b - a).</summary>
    public static Value MonthsBetween(IReadOnlyList<Value> args)
    {
        if (args.Count != 2) throw new EvalException("months_between requires (a, b)");
        var a = AsDate(args[0]); var b = AsDate(args[1]);
        return Value.Of((decimal)((b.Year - a.Year) * 12 + (b.Month - a.Month)));
    }

    /// <summary>years_between(a, b) — full years between (b - a).</summary>
    public static Value YearsBetween(IReadOnlyList<Value> args)
    {
        if (args.Count != 2) throw new EvalException("years_between requires (a, b)");
        var a = AsDate(args[0]); var b = AsDate(args[1]);
        var years = b.Year - a.Year;
        if (b.Month < a.Month || (b.Month == a.Month && b.Day < a.Day)) years--;
        return Value.Of((decimal)Math.Max(0, years));
    }

    /// <summary>year(date) → integer year.</summary>
    public static Value Year(IReadOnlyList<Value> args)
        => Value.Of((decimal)AsDate(One(args, "year")).Year);

    /// <summary>month(date) → integer month (1..12).</summary>
    public static Value Month(IReadOnlyList<Value> args)
        => Value.Of((decimal)AsDate(One(args, "month")).Month);

    /// <summary>day(date) → integer day-of-month.</summary>
    public static Value Day(IReadOnlyList<Value> args)
        => Value.Of((decimal)AsDate(One(args, "day")).Day);

    static DateOnly AsDate(Value v)
    {
        if (v.Raw is DateOnly d) return d;
        if (v.Raw is DateTime t) return DateOnly.FromDateTime(t);
        if (v.Raw is string s &&
            DateOnly.TryParse(s, System.Globalization.CultureInfo.InvariantCulture,
                              System.Globalization.DateTimeStyles.None, out var p)) return p;
        throw new EvalException($"cannot convert '{v}' to date");
    }
    static Value One(IReadOnlyList<Value> args, string name)
    {
        if (args.Count != 1) throw new EvalException($"{name} requires 1 argument");
        return args[0];
    }
}
