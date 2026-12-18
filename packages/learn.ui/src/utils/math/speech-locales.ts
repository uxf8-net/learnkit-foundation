// The words `toSpeech` says, per language. The engine (to-speech.ts) holds the rules for what to say
// and when; everything that differs between languages lives here, so adding a language is adding
// one `Lexicon`.

export type MathLocale = 'en' | 'de';

export const MATH_LOCALES: readonly MathLocale[] = ['en', 'de'];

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
}

const ordinalEn = (n: string): string => {
  const last = Number(n.slice(-1));
  const teen = Number(n.slice(-2)) >= 11 && Number(n.slice(-2)) <= 13;
  const suffix = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[last];
  return `${n}${suffix ?? 'th'}`;
};

const en: Lexicon = {
  decimal: '.',
  comma: 'comma',
  times: 'times',
  infinity: 'infinity',
  of: 'of',

  operators: {
    '+': 'plus',
    '-': 'minus',
    '±': 'plus or minus',
    '∓': 'minus or plus',
    '·': 'times',
    '×': 'times',
    '÷': 'divided by',
    mod: 'mod',
  },
  relations: {
    '=': 'equals',
    '≠': 'does not equal',
    '≤': 'is less than or equal to',
    '≥': 'is greater than or equal to',
    '<': 'is less than',
    '>': 'is greater than',
    '≈': 'is approximately equal to',
    '→': 'goes to',
    '⇒': 'implies',
    '⇔': 'if and only if',
    ':=': 'is defined as',
  },
  functions: {
    sin: 'sine',
    cos: 'cosine',
    tan: 'tangent',
    cot: 'cotangent',
    sec: 'secant',
    csc: 'cosecant',
    arcsin: 'arc sine',
    arccos: 'arc cosine',
    arctan: 'arc tangent',
    sinh: 'hyperbolic sine',
    cosh: 'hyperbolic cosine',
    tanh: 'hyperbolic tangent',
    log: 'log',
    ln: 'natural log',
    lg: 'log base 10',
    exp: 'exponential',
    min: 'minimum',
    max: 'maximum',
    gcd: 'greatest common divisor',
    lcm: 'least common multiple',
    det: 'determinant',
    lim: 'limit',
  },
  greek: {
    alpha: 'alpha',
    beta: 'beta',
    gamma: 'gamma',
    delta: 'delta',
    epsilon: 'epsilon',
    zeta: 'zeta',
    eta: 'eta',
    theta: 'theta',
    iota: 'iota',
    kappa: 'kappa',
    lambda: 'lambda',
    mu: 'mu',
    nu: 'nu',
    xi: 'xi',
    pi: 'pi',
    rho: 'rho',
    sigma: 'sigma',
    tau: 'tau',
    upsilon: 'upsilon',
    phi: 'phi',
    chi: 'chi',
    psi: 'psi',
    omega: 'omega',
    Gamma: 'gamma',
    Delta: 'delta',
    Theta: 'theta',
    Lambda: 'lambda',
    Xi: 'xi',
    Pi: 'pi',
    Sigma: 'sigma',
    Upsilon: 'upsilon',
    Phi: 'phi',
    Psi: 'psi',
    Omega: 'omega',
  },
  brackets: {
    '(': 'open parenthesis',
    ')': 'close parenthesis',
    '[': 'open bracket',
    ']': 'close bracket',
    '{': 'open brace',
    '}': 'close brace',
  },

  factorial: 'factorial',
  prime: 'prime',
  degrees: 'degrees',
  percent: 'percent',

  sub: 'sub',
  power: 'to the power of',
  squared: 'squared',
  cubed: 'cubed',
  base: 'base',

  over: 'over',
  fractionStart: 'fraction with numerator',
  fractionAnd: 'and denominator',
  choose: 'choose',
  binomial: 'binomial coefficient',

  squareRoot: 'the square root of',
  cubeRoot: 'the cube root of',
  nthRoot: (n) => `the ${ordinalEn(n)} root of`,
  indexedRoot: (index) => `the root with index ${index} of`,

  abs: 'the absolute value of',
  vector: 'vector',
  differential: 'd',

  bigop: {
    sum: 'the sum',
    prod: 'the product',
    int: 'the integral',
    from: 'from',
    to: 'to',
    body: 'of',
  },
  limitAs: 'the limit as',
  limit: 'the limit',

  matrix: (rows, cols, rowTexts) =>
    `the ${rows} by ${cols} matrix with ${rowTexts.map((text, i) => `row ${i + 1}: ${text}`).join('; ')}`,

  end: {
    fraction: 'end fraction',
    power: 'end power',
    sub: 'end sub',
    root: 'end root',
    abs: 'end absolute value',
    sum: 'end sum',
    prod: 'end product',
    int: 'end integral',
    limit: 'end limit',
    binom: 'end binomial',
    vector: 'end vector',
    matrix: 'end matrix',
  },
};

const de: Lexicon = {
  decimal: ',',
  comma: 'Komma',
  times: 'mal',
  infinity: 'unendlich',
  of: 'von',

  operators: {
    '+': 'plus',
    '-': 'minus',
    '±': 'plus minus',
    '∓': 'minus plus',
    '·': 'mal',
    '×': 'mal',
    '÷': 'geteilt durch',
    mod: 'modulo',
  },
  relations: {
    '=': 'gleich',
    '≠': 'ungleich',
    '≤': 'kleiner gleich',
    '≥': 'größer gleich',
    '<': 'kleiner',
    '>': 'größer',
    '≈': 'ungefähr gleich',
    '→': 'geht gegen',
    '⇒': 'impliziert',
    '⇔': 'genau dann wenn',
    ':=': 'ist definiert als',
  },
  functions: {
    sin: 'Sinus',
    cos: 'Kosinus',
    tan: 'Tangens',
    cot: 'Kotangens',
    sec: 'Sekans',
    csc: 'Kosekans',
    arcsin: 'Arkussinus',
    arccos: 'Arkuskosinus',
    arctan: 'Arkustangens',
    sinh: 'Sinus hyperbolicus',
    cosh: 'Kosinus hyperbolicus',
    tanh: 'Tangens hyperbolicus',
    log: 'Logarithmus',
    ln: 'natürlicher Logarithmus',
    lg: 'Zehnerlogarithmus',
    exp: 'Exponentialfunktion',
    min: 'Minimum',
    max: 'Maximum',
    gcd: 'größter gemeinsamer Teiler',
    lcm: 'kleinstes gemeinsames Vielfaches',
    det: 'Determinante',
    lim: 'Limes',
  },
  greek: {
    alpha: 'Alpha',
    beta: 'Beta',
    gamma: 'Gamma',
    delta: 'Delta',
    epsilon: 'Epsilon',
    zeta: 'Zeta',
    eta: 'Eta',
    theta: 'Theta',
    iota: 'Iota',
    kappa: 'Kappa',
    lambda: 'Lambda',
    mu: 'My',
    nu: 'Ny',
    xi: 'Xi',
    pi: 'Pi',
    rho: 'Rho',
    sigma: 'Sigma',
    tau: 'Tau',
    upsilon: 'Ypsilon',
    phi: 'Phi',
    chi: 'Chi',
    psi: 'Psi',
    omega: 'Omega',
    Gamma: 'Gamma',
    Delta: 'Delta',
    Theta: 'Theta',
    Lambda: 'Lambda',
    Xi: 'Xi',
    Pi: 'Pi',
    Sigma: 'Sigma',
    Upsilon: 'Ypsilon',
    Phi: 'Phi',
    Psi: 'Psi',
    Omega: 'Omega',
  },
  brackets: {
    '(': 'Klammer auf',
    ')': 'Klammer zu',
    '[': 'eckige Klammer auf',
    ']': 'eckige Klammer zu',
    '{': 'geschweifte Klammer auf',
    '}': 'geschweifte Klammer zu',
  },

  factorial: 'Fakultät',
  prime: 'Strich',
  degrees: 'Grad',
  percent: 'Prozent',

  sub: 'Index',
  power: 'hoch',
  squared: 'zum Quadrat',
  base: 'zur Basis',

  over: 'durch',
  fractionStart: 'Bruch mit Zähler',
  fractionAnd: 'und Nenner',
  choose: 'über',
  binomial: 'Binomialkoeffizient',

  squareRoot: 'Quadratwurzel aus',
  cubeRoot: 'dritte Wurzel aus',
  nthRoot: (n) => `${n}-te Wurzel aus`,
  indexedRoot: (index) => `Wurzel mit Index ${index} aus`,

  abs: 'Betrag von',
  vector: 'Vektor',
  differential: 'd',

  bigop: {
    sum: 'Summe',
    prod: 'Produkt',
    int: 'Integral',
    from: 'von',
    to: 'bis',
    body: 'über',
  },
  limitAs: 'Limes für',
  limit: 'Limes',

  matrix: (rows, cols, rowTexts) =>
    `${rows} mal ${cols} Matrix mit ${rowTexts.map((text, i) => `Zeile ${i + 1}: ${text}`).join('; ')}`,

  end: {
    fraction: 'Ende Bruch',
    power: 'Ende Hochzahl',
    sub: 'Ende Index',
    root: 'Ende Wurzel',
    abs: 'Ende Betrag',
    sum: 'Ende Summe',
    prod: 'Ende Produkt',
    int: 'Ende Integral',
    limit: 'Ende Limes',
    binom: 'Ende Binomialkoeffizient',
    vector: 'Ende Vektor',
    matrix: 'Ende Matrix',
  },
};

export const LEXICONS: Readonly<Record<MathLocale, Lexicon>> = { en, de };
