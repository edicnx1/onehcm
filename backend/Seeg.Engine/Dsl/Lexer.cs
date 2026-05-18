namespace Seeg.Engine.Dsl;

public enum TokenKind
{
    Number, String, Ident,
    LParen, RParen, Comma,
    Plus, Minus, Star, Slash,
    Eq, NotEq, Lt, LtEq, Gt, GtEq,
    KwFormula, KwLet, KwIn, KwIf, KwThen, KwElse,
    KwAnd, KwOr, KwNot, KwTrue, KwFalse, KwNull, KwV,
    Colon,
    Eof,
}

public readonly record struct Token(TokenKind Kind, string Lexeme, int Position);

public sealed class LexException(string message, int position)
    : Exception($"Lex error at {position}: {message}");

public static class Lexer
{
    static readonly Dictionary<string, TokenKind> Kw = new(StringComparer.Ordinal)
    {
        ["formula"] = TokenKind.KwFormula,
        ["let"]     = TokenKind.KwLet,
        ["in"]      = TokenKind.KwIn,
        ["if"]      = TokenKind.KwIf,
        ["then"]    = TokenKind.KwThen,
        ["else"]    = TokenKind.KwElse,
        ["and"]     = TokenKind.KwAnd,
        ["or"]      = TokenKind.KwOr,
        ["not"]     = TokenKind.KwNot,
        ["true"]    = TokenKind.KwTrue,
        ["false"]   = TokenKind.KwFalse,
        ["null"]    = TokenKind.KwNull,
    };

    public static List<Token> Tokenize(string src)
    {
        var toks = new List<Token>();
        int i = 0, n = src.Length;
        while (i < n)
        {
            char c = src[i];
            if (char.IsWhiteSpace(c)) { i++; continue; }
            if (c == '#')                                  // line comment
            {
                while (i < n && src[i] != '\n') i++;
                continue;
            }

            int start = i;
            if (char.IsDigit(c))
            {
                while (i < n && (char.IsDigit(src[i]) || src[i] == '_')) i++;
                if (i < n && src[i] == '.')
                {
                    i++;
                    while (i < n && (char.IsDigit(src[i]) || src[i] == '_')) i++;
                }
                toks.Add(new Token(TokenKind.Number, src[start..i].Replace("_", ""), start));
                continue;
            }
            if (c == '"')
            {
                i++;                                       // skip opening quote
                var sb = new System.Text.StringBuilder();
                while (i < n && src[i] != '"')
                {
                    if (src[i] == '\\' && i + 1 < n)
                    {
                        sb.Append(src[i + 1] switch
                        {
                            'n' => '\n', 't' => '\t', 'r' => '\r',
                            '"' => '"',  '\\' => '\\',
                            _   => src[i + 1]
                        });
                        i += 2;
                    }
                    else sb.Append(src[i++]);
                }
                if (i >= n) throw new LexException("unterminated string", start);
                i++;                                       // skip closing quote
                toks.Add(new Token(TokenKind.String, sb.ToString(), start));
                continue;
            }
            if (char.IsLetter(c) || c == '_')
            {
                // Special case: bare 'v' followed by a digit is the version
                // marker `vN` used in formula declarations.  Emit just 'v'
                // here and let the next loop iteration pick up the number.
                if (c == 'v' && i + 1 < n && char.IsDigit(src[i + 1]))
                {
                    i++;
                    toks.Add(new Token(TokenKind.KwV, "v", start));
                    continue;
                }
                while (i < n && (char.IsLetterOrDigit(src[i]) || src[i] == '_')) i++;
                var lex = src[start..i];
                if (Kw.TryGetValue(lex, out var kw))
                    toks.Add(new Token(kw, lex, start));
                else
                    toks.Add(new Token(TokenKind.Ident, lex, start));
                continue;
            }

            // Two-char operators
            if (i + 1 < n)
            {
                var two = src.Substring(i, 2);
                TokenKind? k = two switch
                {
                    "<=" => TokenKind.LtEq,
                    ">=" => TokenKind.GtEq,
                    "<>" => TokenKind.NotEq,
                    _ => null,
                };
                if (k is not null) { toks.Add(new Token(k.Value, two, i)); i += 2; continue; }
            }

            TokenKind tk = c switch
            {
                '(' => TokenKind.LParen,
                ')' => TokenKind.RParen,
                ',' => TokenKind.Comma,
                '+' => TokenKind.Plus,
                '-' => TokenKind.Minus,
                '*' => TokenKind.Star,
                '/' => TokenKind.Slash,
                '=' => TokenKind.Eq,
                '<' => TokenKind.Lt,
                '>' => TokenKind.Gt,
                ':' => TokenKind.Colon,
                _ => throw new LexException($"unexpected char '{c}'", i),
            };
            toks.Add(new Token(tk, c.ToString(), i));
            i++;
        }
        toks.Add(new Token(TokenKind.Eof, "", n));
        return toks;
    }
}
