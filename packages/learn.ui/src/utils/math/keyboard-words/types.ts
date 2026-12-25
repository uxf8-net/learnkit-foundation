// The words of the math keyboard, per language. The speech words are in @uxf8/learn.expr.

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
