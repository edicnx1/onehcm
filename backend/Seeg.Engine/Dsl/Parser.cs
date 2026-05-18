using System.Globalization;

namespace Seeg.Engine.Dsl;

/// <summary>
/// Recursive-descent parser for the SEEG payroll DSL.  See
/// docs/DSL_GRAMMAR.md for the EBNF.
/// </summary>
public sealed class Parser
{
    readonly List<Token> _tokens;
    int _i;

    public Parser(List<Token> tokens) { _tokens = tokens; _i = 0; }

    Token Peek(int n = 0) => _tokens[_i + n];
    Token Eat() => _tokens[_i++];
    bool  Match(TokenKind k) { if (Peek().Kind != k) return false; _i++; return true; }
    Token Expect(TokenKind k, string what)
    {
        var t = Peek();
        if (t.Kind != k) throw new ParseException($"expected {what} but got {t.Kind}", t.Position);
        _i++;
        return t;
    }

    /// <summary>Parse one or more `formula NAME vN : EXPR` declarations.</summary>
    public List<FormulaDecl> ParseProgram()
    {
        var decls = new List<FormulaDecl>();
        while (Peek().Kind != TokenKind.Eof)
            decls.Add(ParseDecl());
        return decls;
    }

    /// <summary>Parse a bare expression (no `formula` header).</summary>
    public Expr ParseExpression()
    {
        var e = ParseExpr();
        Expect(TokenKind.Eof, "end of input");
        return e;
    }

    FormulaDecl ParseDecl()
    {
        Expect(TokenKind.KwFormula, "'formula'");
        var name = Expect(TokenKind.Ident, "formula name").Lexeme;
        Expect(TokenKind.KwV, "'vN' version marker");
        var versionTok = Expect(TokenKind.Number, "version number");
        if (!int.TryParse(versionTok.Lexeme, out var ver))
            throw new ParseException("integer version expected", versionTok.Position);
        Expect(TokenKind.Colon, "':'");
        var body = ParseExpr();
        return new FormulaDecl(name, ver, body);
    }

    // --- Pratt / recursive-descent -----------------------------------------

    Expr ParseExpr() => ParseLetOrIfOrOr();

    Expr ParseLetOrIfOrOr() => Peek().Kind switch
    {
        TokenKind.KwLet => ParseLet(),
        TokenKind.KwIf  => ParseIf(),
        _               => ParseOr(),
    };

    Expr ParseLet()
    {
        Expect(TokenKind.KwLet, "'let'");
        var name = Expect(TokenKind.Ident, "binding name").Lexeme;
        Expect(TokenKind.Eq, "'='");
        var val = ParseExpr();
        Expect(TokenKind.KwIn, "'in'");
        var body = ParseExpr();
        return new LetExpr(name, val, body);
    }

    Expr ParseIf()
    {
        Expect(TokenKind.KwIf, "'if'");
        var c = ParseExpr();
        Expect(TokenKind.KwThen, "'then'");
        var t = ParseExpr();
        Expect(TokenKind.KwElse, "'else'");
        var e = ParseExpr();
        return new IfExpr(c, t, e);
    }

    Expr ParseOr()
    {
        var l = ParseAnd();
        while (Match(TokenKind.KwOr)) l = new BinOp("or", l, ParseAnd());
        return l;
    }

    Expr ParseAnd()
    {
        var l = ParseNot();
        while (Match(TokenKind.KwAnd)) l = new BinOp("and", l, ParseNot());
        return l;
    }

    Expr ParseNot() => Match(TokenKind.KwNot) ? new UnaryOp("not", ParseNot()) : ParseCmp();

    Expr ParseCmp()
    {
        var l = ParseAdd();
        var op = Peek().Kind;
        if (op is TokenKind.Eq or TokenKind.NotEq or TokenKind.Lt or
                  TokenKind.LtEq or TokenKind.Gt or TokenKind.GtEq)
        {
            var sym = Eat().Lexeme;
            return new BinOp(sym, l, ParseAdd());
        }
        return l;
    }

    Expr ParseAdd()
    {
        var l = ParseMul();
        while (Peek().Kind is TokenKind.Plus or TokenKind.Minus)
            l = new BinOp(Eat().Lexeme, l, ParseMul());
        return l;
    }

    Expr ParseMul()
    {
        var l = ParseUnary();
        while (Peek().Kind is TokenKind.Star or TokenKind.Slash)
            l = new BinOp(Eat().Lexeme, l, ParseUnary());
        return l;
    }

    Expr ParseUnary()
    {
        if (Peek().Kind is TokenKind.Plus or TokenKind.Minus)
        {
            var op = Eat().Lexeme;
            return new UnaryOp(op, ParseUnary());
        }
        return ParsePrimary();
    }

    Expr ParsePrimary()
    {
        var t = Peek();
        switch (t.Kind)
        {
            case TokenKind.Number:
                _i++;
                return new NumberLit(decimal.Parse(t.Lexeme, NumberStyles.Number, CultureInfo.InvariantCulture));
            case TokenKind.String:
                _i++; return new StringLit(t.Lexeme);
            case TokenKind.KwTrue:  _i++; return new BoolLit(true);
            case TokenKind.KwFalse: _i++; return new BoolLit(false);
            case TokenKind.KwNull:  _i++; return new NullLit();
            case TokenKind.LParen:
                _i++;
                var inner = ParseExpr();
                Expect(TokenKind.RParen, "')'");
                return inner;
            case TokenKind.Ident:
                _i++;
                if (Peek().Kind == TokenKind.LParen) return ParseCall(t.Lexeme);
                return new VarRef(t.Lexeme);
            default:
                throw new ParseException($"unexpected {t.Kind} '{t.Lexeme}'", t.Position);
        }
    }

    Expr ParseCall(string name)
    {
        Expect(TokenKind.LParen, "'('");
        var args = new List<Expr>();
        if (Peek().Kind != TokenKind.RParen)
        {
            args.Add(ParseExpr());
            while (Match(TokenKind.Comma)) args.Add(ParseExpr());
        }
        Expect(TokenKind.RParen, "')'");
        return new CallExpr(name, args);
    }
}
