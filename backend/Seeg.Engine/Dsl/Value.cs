namespace Seeg.Engine.Dsl;

/// <summary>
/// Boxed value the evaluator passes around.  Decimal for numbers, string for
/// text, bool for booleans, null for NULL.  We keep it a plain object to avoid
/// the boxing-of-decimal headache while keeping the surface tiny.
/// </summary>
public readonly record struct Value(object? Raw)
{
    public static readonly Value Null = new(null);
    public static Value Of(decimal d) => new(d);
    public static Value Of(string  s) => new(s);
    public static Value Of(bool    b) => new(b);

    public bool   IsNull   => Raw is null;
    public bool   IsBool   => Raw is bool;
    public bool   IsNumber => Raw is decimal;
    public bool   IsString => Raw is string;

    public decimal AsNumber()
    {
        if (Raw is decimal d) return d;
        if (Raw is bool b)    return b ? 1m : 0m;
        if (Raw is null)      return 0m;
        if (Raw is string s && decimal.TryParse(s,
                System.Globalization.NumberStyles.Number,
                System.Globalization.CultureInfo.InvariantCulture,
                out var dv))  return dv;
        throw new EvalException($"cannot convert {Raw?.GetType().Name ?? "null"} to number");
    }
    public bool AsBool() => Raw switch
    {
        bool b    => b,
        decimal d => d != 0,
        null      => false,
        string s  => !string.IsNullOrEmpty(s),
        _         => true,
    };
    public string AsString() => Raw switch
    {
        null      => "",
        string s  => s,
        decimal d => d.ToString(System.Globalization.CultureInfo.InvariantCulture),
        bool b    => b ? "true" : "false",
        _         => Raw.ToString() ?? "",
    };
    public override string ToString() => AsString();
}

public class EvalException(string message) : Exception(message);
