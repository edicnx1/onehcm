using Seeg.Engine;
using Seeg.Engine.Builtins;
using Seeg.Engine.Dsl;

namespace Seeg.Engine.Tests;

public class DslTests
{
    static decimal Run(string expr, IDictionary<string, Value>? vars = null)
    {
        var f = CompiledFormula.Parse("test", 1, expr);
        var ctx = new EvalContext(vars);
        return f.Evaluate(ctx).AsNumber();
    }

    [Theory]
    [InlineData("1 + 2", 3)]
    [InlineData("2 * 3 + 4", 10)]
    [InlineData("2 + 3 * 4", 14)]
    [InlineData("(2 + 3) * 4", 20)]
    [InlineData("10 / 4", 2.5)]
    [InlineData("-5 + 3", -2)]
    [InlineData("1_000_000 * 0.025", 25000)]
    public void Arithmetic(string expr, double expected)
        => Assert.Equal((decimal)expected, Run(expr));

    [Theory]
    [InlineData("min(3, 5, 1, 4)", 1)]
    [InlineData("max(3, 5, 1, 4)", 5)]
    [InlineData("abs(-7)", 7)]
    [InlineData("round(2.5, 0)", 2)]            // bankers'
    [InlineData("round(3.5, 0)", 4)]
    [InlineData("round(1.2345, 2)", 1.23)]
    [InlineData("floor(3.7)", 3)]
    [InlineData("ceil(3.2)", 4)]
    [InlineData("coalesce(null, null, 7)", 7)]
    public void Builtins(string expr, double expected)
        => Assert.Equal((decimal)expected, Run(expr));

    [Theory]
    [InlineData("if 1 < 2 then 10 else 20", 10)]
    [InlineData("if not (1 = 2) then 10 else 20", 10)]
    [InlineData("if (1 = 2) or (3 < 4) then 1 else 0", 1)]
    [InlineData("if (1 = 1) and (3 < 4) then 1 else 0", 1)]
    [InlineData("if (1 = 2) and (3 < 4) then 1 else 0", 0)]
    public void Conditionals(string expr, double expected)
        => Assert.Equal((decimal)expected, Run(expr));

    [Fact]
    public void LetBindingsAreLexicallyScoped()
    {
        var expr = "let x = 10 in let y = x * 2 in x + y";
        Assert.Equal(30m, Run(expr));
    }

    [Fact]
    public void VariableLookupFromContext()
    {
        var vars = new Dictionary<string, Value>
        {
            ["base"]      = Value.Of(1_000_000m),
            ["fte_ratio"] = Value.Of(0.5m),
        };
        Assert.Equal(500_000m, Run("base * fte_ratio", vars));
    }

    [Fact]
    public void RealisticPercentRubrique()
    {
        // CNSS salarié 2.5% capped at 1 500 000 XAF
        var src = "round(min(brut_imposable, 1_500_000) * 0.025, 0)";
        var v = new Dictionary<string, Value> { ["brut_imposable"] = Value.Of(2_000_000m) };
        Assert.Equal(37500m, Run(src, v));   // 1.5M × 0.025 = 37500
    }

    [Fact]
    public void UnknownFunctionThrows()
    {
        Assert.Throws<UnknownFunctionException>(() => Run("foo(1)"));
    }

    [Fact]
    public void UnknownVariableThrows()
    {
        var ex = Assert.Throws<EvalException>(() => Run("missing_var + 1"));
        Assert.Contains("missing_var", ex.Message);
    }

    [Fact]
    public void DivisionByZeroThrows()
    {
        Assert.Throws<EvalException>(() => Run("1 / 0"));
    }

    [Fact]
    public void StringComparisonWorks()
    {
        var src = "if csp_code = \"CADRE\" then 1 else 0";
        var v   = new Dictionary<string, Value> { ["csp_code"] = Value.Of("CADRE") };
        Assert.Equal(1m, Run(src, v));
    }

    [Fact]
    public void FormulaProgramParses()
    {
        var src = """
            formula salaire_base v1 :
                salaire_grille * fte_ratio
            """;
        var tokens = Lexer.Tokenize(src);
        var decls  = new Parser(tokens).ParseProgram();
        Assert.Single(decls);
        Assert.Equal("salaire_base", decls[0].Code);
        Assert.Equal(1, decls[0].Version);
    }
}
