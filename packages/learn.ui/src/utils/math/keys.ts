// The keys of the math keyboard: what each key is called, what it does, and which keys make up the
// pages of the presets.
//
// A layout is data. A key's `action` is one of the small set in `KeyAction`, and `edit.ts` knows how to
// apply each of them to a text and a selection, so a page that needs its own layout writes keys, not code.

import type { KeyPageId, KeyWord, Lexicon } from './locales/types';

export type { KeyPageId, KeyWord } from './locales/types';

/** What a key does to the text. `edit.ts` applies it. */
export type KeyAction =
  /** Replaces the selection with the text. */
  | { type: 'insert'; text: string }
  /** Like `insert`, with `$1` marking the caret. With a selection, `$1` is replaced by it. */
  | { type: 'snippet'; template: string }
  /** The open key of a bracket pair: inserts both, caret inside; with a selection, wraps it. */
  | { type: 'pair'; open: string; close: string }
  /** The close key: moves over a `)` that is already there, else inserts one. */
  | { type: 'close'; text: string }
  /** A power, a subscript or a postfix sign: only after something it can apply to. */
  | { type: 'operator'; text: string }
  /** Makes a fraction out of the selection, the operand before the caret, or an empty `frac(...)`. */
  | { type: 'fraction' }
  | { type: 'backspace' }
  | { type: 'delete' }
  | { type: 'left' }
  | { type: 'right' }
  | { type: 'start' }
  | { type: 'end' }
  | { type: 'clear' }
  /** Changes nothing in the text; the field submits its form. */
  | { type: 'enter' };

/** Where the accessible name of a key comes from, so that a key and the spoken form of what it inserts agree. */
export type KeyName =
  /** Spoken as it is: a digit or a letter. */
  | { text: string }
  | { operator: string }
  | { relation: string }
  | { fn: string }
  | { greek: string; capital?: true }
  | { bracket: '(' | ')' }
  | { word: KeyWord }
  | { lex: 'infinity' | 'factorial' | 'prime' | 'degrees' | 'percent' };

export interface Key {
  /** Stable, used by `disabled-keys`, by tests and by the suggestions. */
  id: string;
  /** What is drawn: a glyph or a short word. Never the accessible name, see `keyName`. */
  label: string;
  name: KeyName;
  action: KeyAction;
  /** Width in grid cells. */
  span?: number;
  /** For styling only. */
  kind: 'digit' | 'operator' | 'function' | 'letter' | 'control';
}

export interface KeyPage {
  /** One of the preset pages, or any id for a page of your own (then give it a `label`). */
  id: string;
  label?: string;
  /** Rows of keys. */
  keys: Key[][];
}

/** The text of a field and its selection, as `lk-math-keyboard` is given it and hands it back. */
export interface FieldState {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

/** What `lk-math-keyboard` tells its listeners about a key press. */
export interface KeyPressDetail {
  /** The id of the key, for example `digit-7` or `sqrt`. */
  id: string;
  action: KeyAction;
  /** The accessible name of the key, in the language of the keyboard. */
  name: string;
  /** What the text and selection become when the key is applied to the state the keyboard was given. */
  result: { value: string; selectionStart: number; selectionEnd: number; removed: string };
}

export type LayoutPreset = 'numpad' | 'basic' | 'algebra' | 'full';

export const LAYOUT_PRESETS: readonly LayoutPreset[] = ['numpad', 'basic', 'algebra', 'full'];

const key = (
  id: string,
  label: string,
  name: KeyName,
  action: KeyAction,
  kind: Key['kind'],
  span?: number,
): Key =>
  span === undefined ? { id, label, name, action, kind } : { id, label, name, action, kind, span };

const insert = (text: string): KeyAction => ({ type: 'insert', text });
const snippet = (template: string): KeyAction => ({ type: 'snippet', template });

const DIGITS = '0123456789'.split('');
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');

const keyList: Key[] = [
  ...DIGITS.map((d) => key(`digit-${d}`, d, { text: d }, insert(d), 'digit')),
  key('point', '.', { word: 'point' }, insert('.'), 'digit'),

  key('plus', '+', { operator: '+' }, insert('+'), 'operator'),
  key('minus', '−', { operator: '-' }, insert('-'), 'operator'),
  key('times', '×', { operator: '×' }, insert('×'), 'operator'),
  key('divide', '÷', { operator: '÷' }, insert('÷'), 'operator'),
  key('plusminus', '±', { operator: '±' }, insert('±'), 'operator'),

  key('equals', '=', { relation: '=' }, insert('='), 'operator'),
  key('less', '<', { relation: '<' }, insert('<'), 'operator'),
  key('greater', '>', { relation: '>' }, insert('>'), 'operator'),
  key('leq', '≤', { relation: '≤' }, insert('≤'), 'operator'),
  key('geq', '≥', { relation: '≥' }, insert('≥'), 'operator'),
  key('neq', '≠', { relation: '≠' }, insert('≠'), 'operator'),
  key('approx', '≈', { relation: '≈' }, insert('≈'), 'operator'),
  key('arrow', '→', { relation: '→' }, insert('→'), 'operator'),
  key('implies', '⇒', { relation: '⇒' }, insert('⇒'), 'operator'),
  key('iff', '⇔', { relation: '⇔' }, insert('⇔'), 'operator'),
  key('defined', ':=', { relation: ':=' }, insert(':='), 'operator'),

  key('power', 'xⁿ', { word: 'power' }, { type: 'operator', text: '^' }, 'operator'),
  key('power2', 'x²', { word: 'power2' }, { type: 'operator', text: '^2' }, 'operator'),
  key('power3', 'x³', { word: 'power3' }, { type: 'operator', text: '^3' }, 'operator'),
  key('subscript', 'xₙ', { word: 'subscript' }, { type: 'operator', text: '_' }, 'operator'),
  key('fraction', 'a/b', { word: 'fraction' }, { type: 'fraction' }, 'operator'),
  key('sqrt', '√', { word: 'sqrt' }, snippet('sqrt($1)'), 'function'),
  key('root', 'ⁿ√', { word: 'root' }, snippet('root($1, )'), 'function'),
  key('abs', '|x|', { word: 'abs' }, snippet('abs($1)'), 'function'),
  key('parens', '( )', { word: 'parens' }, { type: 'pair', open: '(', close: ')' }, 'operator'),
  key('close-paren', ')', { bracket: ')' }, { type: 'close', text: ')' }, 'operator'),
  key('factorial', 'n!', { lex: 'factorial' }, { type: 'operator', text: '!' }, 'operator'),
  key('prime', '′', { lex: 'prime' }, { type: 'operator', text: "'" }, 'operator'),
  key('degrees', '°', { lex: 'degrees' }, { type: 'operator', text: '°' }, 'operator'),
  key('percent', '%', { lex: 'percent' }, { type: 'operator', text: '%' }, 'operator'),
  key('inf', '∞', { lex: 'infinity' }, insert('inf'), 'operator'),

  key('sum', 'Σ', { word: 'sum' }, snippet('sum(i=1..n) $1'), 'function'),
  key('prod', 'Π', { word: 'prod' }, snippet('prod(i=1..n) $1'), 'function'),
  key('int', '∫', { word: 'int' }, snippet('int(0..1) $1 dx'), 'function'),
  key('lim', 'lim', { word: 'lim' }, snippet('lim(x->0) $1'), 'function'),
  key('binom', 'C(n,k)', { word: 'binom' }, snippet('binom($1, )'), 'function'),

  ...[
    'sin',
    'cos',
    'tan',
    'arcsin',
    'arccos',
    'arctan',
    'ln',
    'log',
    'lg',
    'exp',
    'min',
    'max',
  ].map((fn) => key(`fn-${fn}`, fn, { fn }, snippet(`${fn}($1)`), 'function')),

  ...LETTERS.map((l) => key(`letter-${l}`, l, { text: l }, insert(l), 'letter')),

  ...(
    [
      ['alpha', 'α'],
      ['beta', 'β'],
      ['gamma', 'γ'],
      ['delta', 'δ'],
      ['epsilon', 'ε'],
      ['theta', 'θ'],
      ['lambda', 'λ'],
      ['mu', 'μ'],
      ['pi', 'π'],
      ['rho', 'ρ'],
      ['sigma', 'σ'],
      ['tau', 'τ'],
      ['phi', 'φ'],
      ['omega', 'ω'],
    ] as const
  ).map(([name, glyph]) => key(`greek-${name}`, glyph, { greek: name }, insert(name), 'letter')),
  ...(
    [
      ['Delta', 'Δ'],
      ['Theta', 'Θ'],
      ['Lambda', 'Λ'],
      ['Pi', 'Π'],
      ['Sigma', 'Σ'],
      ['Phi', 'Φ'],
      ['Omega', 'Ω'],
    ] as const
  ).map(([name, glyph]) =>
    key(`greek-${name}`, glyph, { greek: name, capital: true }, insert(name), 'letter'),
  ),

  key('space', '␣', { word: 'space' }, insert(' '), 'control'),
  key('left', '←', { word: 'left' }, { type: 'left' }, 'control'),
  key('right', '→', { word: 'right' }, { type: 'right' }, 'control'),
  key('backspace', '⌫', { word: 'backspace' }, { type: 'backspace' }, 'control'),
  key('clear', 'C', { word: 'clear' }, { type: 'clear' }, 'control'),
  key('enter', '↵', { word: 'enter' }, { type: 'enter' }, 'control'),
];

/** Every key by id. */
export const KEYS: Readonly<Record<string, Key>> = Object.fromEntries(
  keyList.map((k) => [k.id, k]),
);

/** A key of the table, by id. The presets are checked against the table by a spec. */
const pick = (id: string): Key => KEYS[id] as Key;

const rows = (...ids: string[][]): Key[][] => ids.map((row) => row.map((id) => pick(id)));

/** The row every page ends with. */
const CONTROLS = ['left', 'right', 'space', 'backspace', 'enter'];

/** Letters in rows of seven, which is as wide as the widest row of the other pages and fits a phone. */
const letterRows = (letters: string[]): string[][] => {
  const ids = letters.map((l) => `letter-${l}`);
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 7) chunks.push(ids.slice(i, i + 7));
  return chunks;
};

const PAGES: Readonly<Record<KeyPageId, (compact: boolean) => KeyPage>> = {
  numbers: () => ({
    id: 'numbers',
    keys: rows(
      ['digit-7', 'digit-8', 'digit-9', 'divide', 'sqrt', 'backspace'],
      ['digit-4', 'digit-5', 'digit-6', 'times', 'fraction', 'left'],
      ['digit-1', 'digit-2', 'digit-3', 'minus', 'power2', 'right'],
      ['digit-0', 'point', 'equals', 'plus', 'power', 'enter'],
      ['parens', 'close-paren', 'space', 'letter-x', 'letter-y', 'clear'],
    ),
  }),
  letters: (compact) => ({
    id: 'letters',
    keys: rows(...letterRows(compact ? 'xyznabcmkt'.split('') : LETTERS), [
      'subscript',
      ...CONTROLS,
    ]),
  }),
  functions: () => ({
    id: 'functions',
    keys: rows(
      ['fn-sin', 'fn-cos', 'fn-tan', 'abs', 'sqrt'],
      ['fn-arcsin', 'fn-arccos', 'fn-arctan', 'root', 'inf'],
      ['fn-ln', 'fn-log', 'fn-lg', 'fn-exp', 'factorial'],
      ['fn-min', 'fn-max', 'prime', 'degrees', 'percent'],
      CONTROLS,
    ),
  }),
  greek: () => ({
    id: 'greek',
    keys: rows(
      [
        'greek-alpha',
        'greek-beta',
        'greek-gamma',
        'greek-delta',
        'greek-epsilon',
        'greek-theta',
        'greek-lambda',
      ],
      ['greek-mu', 'greek-pi', 'greek-rho', 'greek-sigma', 'greek-tau', 'greek-phi', 'greek-omega'],
      [
        'greek-Delta',
        'greek-Theta',
        'greek-Lambda',
        'greek-Pi',
        'greek-Sigma',
        'greek-Phi',
        'greek-Omega',
      ],
      CONTROLS,
    ),
  }),
  relations: () => ({
    id: 'relations',
    keys: rows(
      ['equals', 'neq', 'less', 'greater', 'leq', 'geq'],
      ['approx', 'arrow', 'implies', 'iff', 'defined', 'plusminus'],
      CONTROLS,
    ),
  }),
  calculus: () => ({
    id: 'calculus',
    keys: rows(['sum', 'prod', 'int', 'lim', 'fraction', 'binom'], CONTROLS),
  }),
};

const PRESET_PAGES: Readonly<Record<LayoutPreset, readonly [KeyPageId, boolean][]>> = {
  numpad: [],
  basic: [
    ['numbers', true],
    ['letters', true],
  ],
  algebra: [
    ['numbers', true],
    ['letters', false],
    ['functions', true],
    ['relations', true],
  ],
  full: [
    ['numbers', true],
    ['letters', false],
    ['functions', true],
    ['greek', true],
    ['relations', true],
    ['calculus', true],
  ],
};

const NUMPAD: KeyPage = {
  id: 'numbers',
  keys: rows(
    ['digit-7', 'digit-8', 'digit-9', 'backspace'],
    ['digit-4', 'digit-5', 'digit-6', 'minus'],
    ['digit-1', 'digit-2', 'digit-3', 'plus'],
    ['digit-0', 'point', 'left', 'right'],
  ).concat([
    [
      { ...pick('clear'), span: 2 },
      { ...pick('enter'), span: 2 },
    ],
  ]),
};

/**
 * The pages of a layout, without the keys named in `disabledKeys` (hidden, not disabled: a key that is
 * visibly out of reach tells the learner that something exists). A page that ends up with no key is
 * dropped, and so is a row.
 */
export function resolveLayout(
  layout: LayoutPreset | readonly KeyPage[] | undefined,
  disabledKeys: readonly string[] = [],
): KeyPage[] {
  // A preset name from an attribute can be anything: an unknown one is the full layout.
  const preset = LAYOUT_PRESETS.find((name) => name === layout) ?? 'full';
  const chosen: readonly KeyPage[] =
    typeof layout === 'object'
      ? layout
      : preset === 'numpad'
        ? [NUMPAD]
        : PRESET_PAGES[preset].map(([id, compact]) => PAGES[id](compact));
  const hidden = new Set(disabledKeys);
  return chosen
    .map((page) => ({
      ...page,
      keys: page.keys
        .map((row) => row.filter((k) => !hidden.has(k.id)))
        .filter((row) => row.length > 0),
    }))
    .filter((page) => page.keys.length > 0);
}

const PAGE_GLYPHS: Readonly<Record<KeyPageId, string>> = {
  numbers: '123',
  letters: 'abc',
  functions: 'f(x)',
  greek: 'αβγ',
  relations: '≤≥',
  calculus: 'Σ∫',
};

/**
 * The name a button is read by, given the text it shows. A glyph made of symbols (`√`, `+`) is not
 * part of the name; a glyph with letters or digits in it (`x²`, `123`, `a/b`) is, put in front of the
 * word, so that what a person sees is also what they can say to a voice control (WCAG 2.5.3).
 */
export function nameWithGlyph(glyph: string, name: string): string {
  if (!/[\p{L}\p{N}]/u.test(glyph)) return name;
  const plain = (text: string) => text.toLowerCase().replace(/\s+/g, '');
  return plain(name).includes(plain(glyph)) ? name : `${glyph} ${name}`;
}

/** What a page's tab shows: a short glyph for a preset page, the label for one of your own. */
export function pageGlyph(page: KeyPage): string {
  return PAGE_GLYPHS[page.id as KeyPageId] ?? page.label ?? page.id;
}

/** The label of a page: its own, else the word for a preset page, else its id. */
export function pageLabel(page: KeyPage, lexicon: Lexicon): string {
  return page.label ?? lexicon.keyboard.pages[page.id as KeyPageId] ?? page.id;
}

/** The accessible name of a key in a language: a button is read by this, never by its glyph. */
export function keyName(k: Key, lexicon: Lexicon): string {
  const { name } = k;
  if ('text' in name) return name.text;
  if ('operator' in name) return lexicon.operators[name.operator] ?? name.operator;
  if ('relation' in name) return lexicon.relations[name.relation] ?? name.relation;
  if ('fn' in name) return lexicon.functions[name.fn] ?? name.fn;
  if ('greek' in name) {
    const spoken = lexicon.greek[name.greek] ?? name.greek;
    return name.capital ? lexicon.keyboard.capital(spoken) : spoken;
  }
  if ('bracket' in name) return lexicon.brackets[name.bracket];
  if ('word' in name) return lexicon.keyboard.keys[name.word];
  return lexicon[name.lex];
}
