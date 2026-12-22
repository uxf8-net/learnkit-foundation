// The shape of a language's words for `toSpeech`. A new language is a new file that satisfies
// `Lexicon`, registered in index.ts.

export type MathLocale = 'en' | 'de';

/** Cues that close a construct which something else follows: "the square root of x, end root, ...". */
export interface EndCues {
  fraction: string;
  power: string;
  sub: string;
  root: string;
  abs: string;
  sum: string;
  prod: string;
  int: string;
  limit: string;
  binom: string;
  vector: string;
  matrix: string;
  /** Closes a highlighted part, always said, as the part is announced as one. */
  highlighted: string;
}

export interface Lexicon {
  /** The decimal separator, as the speech engine of that language expects to hear it. */
  decimal: string;
  comma: string;
  times: string;
  infinity: string;
  /** Connects a function to its argument: "sine of x". */
  of: string;

  /** Keyed by the canonical operator the tokenizer produces: `+ - ± ∓ · × ÷ mod`. */
  operators: Readonly<Record<string, string>>;
  /** Keyed by the canonical relation: `= ≠ ≤ ≥ < > ≈ → ⇒ ⇔ :=`. */
  relations: Readonly<Record<string, string>>;
  /** Keyed by the function names in `FUNCTIONS`. */
  functions: Readonly<Record<string, string>>;
  /** Keyed by the names in `GREEK_LETTERS`. */
  greek: Readonly<Record<string, string>>;
  brackets: Readonly<Record<'(' | '[' | '{' | ')' | ']' | '}', string>>;

  factorial: string;
  prime: string;
  degrees: string;
  percent: string;

  sub: string;
  power: string;
  squared: string;
  /** Absent where the language has no one-word form, as in German. */
  cubed?: string;
  /** "log base 2": placed between the name and the base. */
  base: string;

  /** The word between numerator and denominator of a short fraction: "x over 2". */
  over: string;
  /** The long form: "fraction with numerator ... and denominator ...". */
  fractionStart: string;
  fractionAnd: string;
  choose: string;
  binomial: string;

  /** Each ends in the word that leads into the radicand: "the square root of". */
  squareRoot: string;
  cubeRoot: string;
  nthRoot: (n: string) => string;
  indexedRoot: (index: string) => string;

  abs: string;
  vector: string;
  differential: string;

  bigop: {
    sum: string;
    prod: string;
    int: string;
    from: string;
    to: string;
    body: string;
  };
  limitAs: string;
  limit: string;

  matrix: (rows: number, cols: number, rowTexts: string[]) => string;

  end: EndCues;

  /** Opens a highlighted part of the formula: "highlighted: b squared minus 4 a c, end highlighted". */
  highlighted: string;
  /** The label of the group of buttons for the parts of the formula, when it is interactive. */
  marksGroup: string;
}
