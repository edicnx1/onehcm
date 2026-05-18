using Seeg.Engine.Dsl;

namespace Seeg.Engine.Builtins;

/// <summary>
/// Whitelisted built-in functions.  See docs/DSL_GRAMMAR.md §"Built-in
/// functions" for the catalog.  Anything not in the dispatch table here
/// fails with <see cref="UnknownFunctionException"/>.
/// </summary>
public static class StandardLibrary
{
    public static Value Invoke(string name, IReadOnlyList<Value> args) => name switch
    {
        "min"          => MinMax(args, true),
        "max"          => MinMax(args, false),
        "abs"          => Value.Of(Math.Abs(One(args, "abs").AsNumber())),
        "round"        => Value.Of(Round(args)),
        "floor"        => Value.Of(Math.Floor(One(args, "floor").AsNumber())),
        "ceil"         => Value.Of(Math.Ceiling(One(args, "ceil").AsNumber())),
        "sign"         => Value.Of((decimal)Math.Sign(One(args, "sign").AsNumber())),
        "pow"          => Value.Of((decimal)Math.Pow((double)Two(args, "pow").Item1.AsNumber(),
                                                     (double)Two(args, "pow").Item2.AsNumber())),
        "coalesce"     => Coalesce(args),
        "if_null"      => IfNull(args),
        "days_in_month"   => DateLib.DaysInMonth(args),
        "prorata_days"    => DateLib.ProrataDays(args),
        "months_between"  => DateLib.MonthsBetween(args),
        "years_between"   => DateLib.YearsBetween(args),
        "year"            => DateLib.Year(args),
        "month"           => DateLib.Month(args),
        "day"             => DateLib.Day(args),
        _ => throw new UnknownFunctionException(name),
    };

    public static bool Knows(string name) => name is
        "min" or "max" or "abs" or "round" or "floor" or "ceil" or "sign" or
        "pow" or "coalesce" or "if_null" or
        "days_in_month" or "prorata_days" or "months_between" or "years_between" or
        "year" or "month" or "day";

    static Value MinMax(IReadOnlyList<Value> args, bool isMin)
    {
        if (args.Count == 0) throw new EvalException("min/max requires at least one argument");
        decimal acc = args[0].AsNumber();
        for (int i = 1; i < args.Count; i++)
        {
            var x = args[i].AsNumber();
            if (isMin ? x < acc : x > acc) acc = x;
        }
        return Value.Of(acc);
    }

    static Value Coalesce(IReadOnlyList<Value> args)
    {
        foreach (var a in args) if (!a.IsNull) return a;
        return Value.Null;
    }

    static Value IfNull(IReadOnlyList<Value> args)
    {
        if (args.Count != 2) throw new EvalException("if_null requires (value, default)");
        return args[0].IsNull ? args[1] : args[0];
    }

    static decimal Round(IReadOnlyList<Value> args)
    {
        if (args.Count == 0 || args.Count > 2) throw new EvalException("round requires 1 or 2 arguments");
        var x  = args[0].AsNumber();
        var dp = args.Count == 2 ? (int)args[1].AsNumber() : 0;
        return Math.Round(x, dp, MidpointRounding.ToEven);  // bankers'
    }

    static Value One(IReadOnlyList<Value> args, string name)
    {
        if (args.Count != 1) throw new EvalException($"{name} requires 1 argument");
        return args[0];
    }
    static (Value, Value) Two(IReadOnlyList<Value> args, string name)
    {
        if (args.Count != 2) throw new EvalException($"{name} requires 2 arguments");
        return (args[0], args[1]);
    }
}

public sealed class UnknownFunctionException(string name)
    : EvalException($"unknown function '{name}'");
