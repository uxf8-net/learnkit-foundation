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

/** The pages of the math keyboard that the presets use. A custom page can have its own `label` instead. */
export type KeyPageId = 'numbers' | 'letters' | 'functions' | 'greek' | 'relations' | 'calculus';

/** The keys whose names are not a character, an operator, a relation, a function or a Greek letter. */
export type KeyWord =
  | 'point'
  | 'space'
  | 'power'
  | 'power2'
  | 'power3'
  | 'subscript'
  | 'fraction'
  | 'sqrt'
  | 'root'
  | 'abs'
  | 'parens'
  | 'sum'
  | 'prod'
  | 'int'
  | 'lim'
  | 'binom'
  | 'backspace'
  | 'clear'
  | 'left'
  | 'right'
  | 'enter';

/** The words of the math keyboard (`lk-math-keyboard`): what its keys, pages and messages are called. */
export interface KeyboardWords {
  /** The label of the whole keyboard. */
  group: string;
  /** The label of the tabs that switch between the pages of keys. */
  pagesGroup: string;
  /** The label of the row of suggested keys. */
  suggestions: string;
  pages: Readonly<Record<KeyPageId, string>>;
  keys: Readonly<Record<KeyWord, string>>;
  /** "capital delta": a capital Greek letter, given the name of the letter. */
  capital: (name: string) => string;
  /** Said after a key removed something: "deleted square root". */
  deleted: (what: string) => string;
  cleared: string;
  /** Said after the bracket key put in a pair. */
  bracketsInside: string;
  /** The hint for a decimal comma. `example` is the value with a point, such as `0.5`. */
  decimalCommaHint: (example: string) => string;
  /** The name of the button that opens and closes the keyboard of an input field. */
  toggle: string;
  /** The name of the button that gives the field back to the device's own keyboard. */
  deviceKeyboard: string;
  /** The description of an input field: what its value is read as. */
  spoken: (text: string) => string;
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

  keyboard: KeyboardWords;
}
