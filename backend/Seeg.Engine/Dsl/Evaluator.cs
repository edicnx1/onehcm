namespace Seeg.Engine.Dsl;

/// <summary>Tree-walking evaluator. Allocation-light: visit returns Value (struct).</summary>
public static class Evaluator
{
    public static Value Eval(Expr e, IEvalContext ctx) => e switch
    {
        NumberLit n   => Value.Of(n.Value),
        StringLit s   => Value.Of(s.Value),
        BoolLit   b   => Value.Of(b.Value),
        NullLit       => Value.Null,
        VarRef    v   => ctx.Get(v.Name),
        UnaryOp   u   => EvalUnary(u, ctx),
        BinOp     b   => EvalBin(b, ctx),
        IfExpr    ie  => Eval(ie.Cond, ctx).AsBool() ? Eval(ie.Then, ctx) : Eval(ie.Else, ctx),
        LetExpr   le  => EvalLet(le, ctx),
        CallExpr  c   => EvalCall(c, ctx),
        _ => throw new EvalException($"unhandled node {e.GetType().Name}"),
    };

    static Value EvalUnary(UnaryOp u, IEvalContext ctx)
    {
        var v = Eval(u.X, ctx);
        return u.Op switch
        {
            "-"   => Value.Of(-v.AsNumber()),
            "+"   => Value.Of(+v.AsNumber()),
            "not" => Value.Of(!v.AsBool()),
            _     => throw new EvalException($"unknown unary '{u.Op}'"),
        };
    }

    static Value EvalBin(BinOp b, IEvalContext ctx)
    {
        // Short-circuit logicals
        if (b.Op == "and") return Eval(b.L, ctx).AsBool() ? Value.Of(Eval(b.R, ctx).AsBool()) : Value.Of(false);
        if (b.Op == "or")  return Eval(b.L, ctx).AsBool() ? Value.Of(true) : Value.Of(Eval(b.R, ctx).AsBool());

        var L = Eval(b.L, ctx);
        var R = Eval(b.R, ctx);
        return b.Op switch
        {
            "+"  => Value.Of(L.AsNumber() + R.AsNumber()),
            "-"  => Value.Of(L.AsNumber() - R.AsNumber()),
            "*"  => Value.Of(L.AsNumber() * R.AsNumber()),
            "/"  => Value.Of(SafeDiv(L.AsNumber(), R.AsNumber())),
            "="  => Value.Of(EqualsValue(L, R)),
            "<>" => Value.Of(!EqualsValue(L, R)),
            "<"  => Value.Of(L.AsNumber() <  R.AsNumber()),
            "<=" => Value.Of(L.AsNumber() <= R.AsNumber()),
            ">"  => Value.Of(L.AsNumber() >  R.AsNumber()),
            ">=" => Value.Of(L.AsNumber() >= R.AsNumber()),
            _    => throw new EvalException($"unknown binary '{b.Op}'"),
        };
    }

    static decimal SafeDiv(decimal a, decimal d)
    {
        if (d == 0m) throw new EvalException("division by zero");
        return a / d;
    }

    static bool EqualsValue(Value a, Value b)
    {
        if (a.IsNull || b.IsNull) return a.IsNull && b.IsNull;
        if (a.IsNumber || b.IsNumber) return a.AsNumber() == b.AsNumber();
        if (a.IsBool   || b.IsBool)   return a.AsBool()   == b.AsBool();
        return a.AsString() == b.AsString();
    }

    static Value EvalLet(LetExpr le, IEvalContext outer)
    {
        var v   = Eval(le.Value, outer);
        var ctx = new LetScope(outer, le.Name, v);
        return Eval(le.Body, ctx);
    }

    static Value EvalCall(CallExpr c, IEvalContext ctx)
    {
        var args = new Value[c.Args.Count];
        for (int i = 0; i < c.Args.Count; i++) args[i] = Eval(c.Args[i], ctx);
        return ctx.Call(c.Name, args);
    }

    sealed class LetScope(IEvalContext parent, string name, Value value) : IEvalContext
    {
        public Value Get(string n) => n == name ? value : parent.Get(n);
        public bool TryGet(string n, out Value v)
        {
            if (n == name) { v = value; return true; }
            return parent.TryGet(n, out v);
        }
        public Value Call(string n, IReadOnlyList<Value> args) => parent.Call(n, args);
    }
}
