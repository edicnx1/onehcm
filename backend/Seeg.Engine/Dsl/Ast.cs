namespace Seeg.Engine.Dsl;

// Immutable AST.  Decimal literals are stored verbatim and parsed at evaluation
// time to keep the parser allocation-free for the hot path.
public abstract record Expr;

public sealed record NumberLit(decimal Value)                              : Expr;
public sealed record StringLit(string Value)                               : Expr;
public sealed record BoolLit(bool Value)                                   : Expr;
public sealed record NullLit()                                             : Expr;
public sealed record VarRef(string Name)                                   : Expr;
public sealed record UnaryOp(string Op, Expr X)                            : Expr;
public sealed record BinOp(string Op, Expr L, Expr R)                      : Expr;
public sealed record IfExpr(Expr Cond, Expr Then, Expr Else)               : Expr;
public sealed record LetExpr(string Name, Expr Value, Expr Body)           : Expr;
public sealed record CallExpr(string Name, IReadOnlyList<Expr> Args)       : Expr;

public sealed record FormulaDecl(string Code, int Version, Expr Body);

public sealed class ParseException(string message, int position)
    : Exception($"Parse error at {position}: {message}");
