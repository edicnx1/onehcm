using Seeg.Engine.Builtins;
using Seeg.Engine.Dsl;

namespace Seeg.Engine;

/// <summary>
/// Compiled formula — caches the parsed AST so the per-payslip eval path stays
/// allocation-free for the AST itself.
/// </summary>
public sealed class CompiledFormula
{
    public string Code    { get; }
    public int    Version { get; }
    public Expr   Body    { get; }
    public string Source  { get; }

    CompiledFormula(string code, int version, Expr body, string source)
        { Code = code; Version = version; Body = body; Source = source; }

    public static CompiledFormula Parse(string code, int version, string source)
    {
        var tokens = Lexer.Tokenize(source);
        var parser = new Parser(tokens);
        var body   = parser.ParseExpression();
        return new CompiledFormula(code, version, body, source);
    }

    public Value Evaluate(IEvalContext ctx) => Evaluator.Eval(Body, ctx);
}

/// <summary>
/// Default eval context: a name-keyed dictionary of inputs +
/// <see cref="StandardLibrary"/> dispatch.  Domain-specific look-ups
/// (irpp_bracket, prior, …) are added by deriving from this class.
/// </summary>
public class EvalContext : IEvalContext
{
    readonly Dictionary<string, Value> _vars;
    public EvalContext(IDictionary<string, Value>? vars = null)
        => _vars = vars is null ? new() : new(vars, StringComparer.Ordinal);

    public void Set(string name, Value v) => _vars[name] = v;

    public virtual Value Get(string n)
        => _vars.TryGetValue(n, out var v)
            ? v
            : throw new EvalException($"unknown variable '{n}'");

    public virtual bool TryGet(string n, out Value v) => _vars.TryGetValue(n, out v);

    public virtual Value Call(string n, IReadOnlyList<Value> args)
        => StandardLibrary.Invoke(n, args);
}
