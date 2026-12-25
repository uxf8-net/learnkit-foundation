// Splits a normalized math string such as "f(x) = 0.5x^2 + 2x - 1/2" into tokens.
//
// The tokenizer only classifies; it doesn't decide what a token means in context. That is the
// parser's job: whether `-` is unary or binary, whether `|` opens or closes, what `_` binds to.
//
// Token values are canonical, so the parser doesn't care how an author spelled something:
// `<=`, `≤` all give the relation `≤`, and `*`, `cdot` and `·` all give the operator `·`.

import { MathSyntaxError } from './errors.ts';

export type TokenType =
  /** `12`, `0.5`, `.5`. The decimal separator is always a dot; a comma separates arguments. */
  | 'number'
  /** A single letter: `x`, `n`, `A`, `ω`. */
  | 'variable'
  /** A greek letter written out (`alpha`, `Omega`) or as a glyph. `value` is the name. */
  | 'greek'
  /** A function name that renders upright: `sin`, `log`, `lim`, ... */
  | 'function'
  /** A structural keyword the parser gives syntax to: `sqrt`, `sum`, `int`, `mat`, ... */
  | 'command'
  /** `inf` or `∞`. `value` is `inf`. */
  | 'constant'
  /** Prefix or infix: `+ - · × ÷ ± ∓ / ^ _ mod`. */
  | 'operator'
  /** Postfix: `! ' ° %`. */
  | 'postfix'
  /** `= ≠ ≤ ≥ < > ≈ → ⇒ ⇔ :=` */
  | 'relation'
  /** `( [ {` */
  | 'open'
  /** `) ] }` */
  | 'close'
  /** `|`, which is an opening or closing bar depending on position. */
  | 'bar'
  | 'comma'
  | 'semicolon'
  /** `..`, as in `sum(i=1..n)`. */
  | 'range'
  /** `@disc`: the start of a mark, `@id(...)`. `value` is the id, without the `@`. */
  | 'mark'
  /** Always the last token, so the parser never has to check for the end of the array. */
  | 'eof';

export interface Token {
  type: TokenType;
  /** Canonical value; see the header comment. */
  value: string;
  /** Index of the first character in the input. */
  start: number;
  /** Index after the last character in the input. */
  end: number;
}

/** Greek letters by name. Names are case sensitive: `Gamma` is Γ, `gamma` is γ. */
export const GREEK_LETTERS: Readonly<Record<string, string>> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  upsilon: 'υ',
  phi: 'φ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',
  Gamma: 'Γ',
  Delta: 'Δ',
  Theta: 'Θ',
  Lambda: 'Λ',
  Xi: 'Ξ',
  Pi: 'Π',
  Sigma: 'Σ',
  Upsilon: 'Υ',
  Phi: 'Φ',
  Psi: 'Ψ',
  Omega: 'Ω',
};

const GREEK_BY_GLYPH = new Map(Object.entries(GREEK_LETTERS).map(([name, glyph]) => [glyph, name]));

/** Function names, set upright rather than italic. */
export const FUNCTIONS: ReadonlySet<string> = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'arcsin',
  'arccos',
  'arctan',
  'sinh',
  'cosh',
  'tanh',
  'log',
  'ln',
  'lg',
  'exp',
  'min',
  'max',
  'gcd',
  'lcm',
  'det',
  'lim',
]);

/** Keywords with their own syntax. The parser decides how many arguments each one takes. */
export const COMMANDS: ReadonlySet<string> = new Set([
  'sqrt',
  'root',
  'abs',
  'frac',
  'binom',
  'sum',
  'prod',
  'int',
  'vec',
  'mat',
]);

/** Words that stand for an operator, for authors who'd rather not type a symbol. */
const OPERATOR_WORDS: ReadonlyMap<string, string> = new Map([
  ['cdot', '·'],
  ['times', '×'],
  ['div', '÷'],
  ['mod', 'mod'],
]);

type Lexeme = readonly [text: string, type: TokenType, value: string];

// Longest first (sorted below), so `<=>` wins over `<=` and `!=` over `!`.
const SYMBOLS: readonly Lexeme[] = (
  [
    ['<=>', 'relation', '⇔'],
    ['+-', 'operator', '±'],
    ['-+', 'operator', '∓'],
    ['<=', 'relation', '≤'],
    ['>=', 'relation', '≥'],
    ['!=', 'relation', '≠'],
    ['~=', 'relation', '≈'],
    ['->', 'relation', '→'],
    ['=>', 'relation', '⇒'],
    [':=', 'relation', ':='],
    ['..', 'range', '..'],
    ['+', 'operator', '+'],
    ['-', 'operator', '-'],
    ['*', 'operator', '·'],
    ['/', 'operator', '/'],
    ['^', 'operator', '^'],
    ['_', 'operator', '_'],
    ['=', 'relation', '='],
    ['<', 'relation', '<'],
    ['>', 'relation', '>'],
    ['!', 'postfix', '!'],
    ["'", 'postfix', "'"],
    ['(', 'open', '('],
    ['[', 'open', '['],
    ['{', 'open', '{'],
    [')', 'close', ')'],
    [']', 'close', ']'],
    ['}', 'close', '}'],
    ['|', 'bar', '|'],
    [',', 'comma', ','],
    [';', 'semicolon', ';'],
    // The same symbols as glyphs, so text pasted from a textbook works too.
    ['−', 'operator', '-'],
    ['·', 'operator', '·'],
    ['×', 'operator', '×'],
    ['÷', 'operator', '÷'],
    ['±', 'operator', '±'],
    ['∓', 'operator', '∓'],
    ['≤', 'relation', '≤'],
    ['≥', 'relation', '≥'],
    ['≠', 'relation', '≠'],
    ['≈', 'relation', '≈'],
    ['→', 'relation', '→'],
    ['⇒', 'relation', '⇒'],
    ['⇔', 'relation', '⇔'],
    ['°', 'postfix', '°'],
    ['%', 'postfix', '%'],
    ['′', 'postfix', "'"],
    ['∞', 'constant', 'inf'],
  ] satisfies Lexeme[]
).sort((a, b) => b[0].length - a[0].length);

/** Every word the tokenizer knows, longest first so `arcsin` wins over `sin` and `sinh` over `sin`. */
const WORDS: readonly Lexeme[] = (
  [
    ...Object.keys(GREEK_LETTERS).map((w): Lexeme => [w, 'greek', w]),
    ...[...FUNCTIONS].map((w): Lexeme => [w, 'function', w]),
    ...[...COMMANDS].map((w): Lexeme => [w, 'command', w]),
    ...[...OPERATOR_WORDS].map(([w, v]): Lexeme => [w, 'operator', v]),
    ['inf', 'constant', 'inf'] satisfies Lexeme,
  ] satisfies Lexeme[]
).sort((a, b) => b[0].length - a[0].length);

const isDigit = (ch: string | undefined): boolean => ch !== undefined && ch >= '0' && ch <= '9';
const isAsciiLetter = (ch: string): boolean => (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');
/** Letters, digits, `_` and `-` after the first letter of a mark id. */
const isIdChar = (ch: string | undefined): boolean =>
  ch !== undefined && (isAsciiLetter(ch) || isDigit(ch) || ch === '_' || ch === '-');
const isWhitespace = (ch: string): boolean => /\s/.test(ch);
const isLetter = (ch: string): boolean => /\p{L}/u.test(ch);

/**
 * Reads a run of letters as known words where it can, and single-letter variables otherwise.
 *
 * Words are matched greedily from the left, so `2sinx` is `2 sin x` and `ab` is `a b`. The price
 * is that a product of letters spelling a known word reads as that word: `xi` is ξ and `pi` is π.
 * Authors separate the letters (`x i`, `x*i`) or use a subscript (`x_i`).
 */
function readWord(input: string, at: number): Lexeme | undefined {
  return WORDS.find(([word]) => input.startsWith(word, at));
}

/**
 * Tokenizes `input`. The result always ends with an `eof` token.
 * @throws {MathSyntaxError} for a character that isn't part of the syntax.
 */
export function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  const push = (type: TokenType, value: string, start: number, end: number) => {
    tokens.push({ type, value, start, end });
    i = end;
  };

  while (i < input.length) {
    const ch = input.charAt(i);

    if (isWhitespace(ch)) {
      i += 1;
      continue;
    }

    // A mark: `@id`, an ASCII letter followed by letters, digits, `_` or `-`, not ending in `_` or `-`.
    if (ch === '@') {
      const first = input[i + 1];
      if (first === undefined || !isAsciiLetter(first)) {
        throw new MathSyntaxError(`Expected a name after "@" at position ${i}`, i);
      }
      let end = i + 2;
      while (isIdChar(input[end])) end += 1;
      while (input[end - 1] === '_' || input[end - 1] === '-') end -= 1;
      push('mark', input.slice(i + 1, end), i, end);
      continue;
    }

    if (isDigit(ch) || (ch === '.' && isDigit(input[i + 1]))) {
      let end = i;
      while (isDigit(input[end])) end += 1;
      if (input[end] === '.' && isDigit(input[end + 1])) {
        end += 1;
        while (isDigit(input[end])) end += 1;
      }
      // "1.2.3" is a typo, not 1.2 times 0.3.
      if (input[end] === '.' && isDigit(input[end + 1])) {
        throw new MathSyntaxError(`Unexpected "." in number at position ${end}`, end);
      }
      push('number', input.slice(i, end), i, end);
      continue;
    }

    // Before letters: `inf` is a word, but `∞` and `+-` are symbols, and none starts with a letter.
    const symbol = SYMBOLS.find(([text]) => input.startsWith(text, i));
    if (symbol) {
      push(symbol[1], symbol[2], i, i + symbol[0].length);
      continue;
    }

    if (isAsciiLetter(ch)) {
      const word = readWord(input, i);
      if (word) push(word[1], word[2], i, i + word[0].length);
      else push('variable', ch, i, i + 1);
      continue;
    }

    if (isLetter(ch)) {
      const greek = GREEK_BY_GLYPH.get(ch);
      if (greek) push('greek', greek, i, i + 1);
      else push('variable', ch, i, i + 1);
      continue;
    }

    throw new MathSyntaxError(`Unexpected character "${ch}" at position ${i}`, i);
  }

  tokens.push({ type: 'eof', value: '', start: input.length, end: input.length });
  return tokens;
}
