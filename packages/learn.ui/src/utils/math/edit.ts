// The editing engine of the math keyboard: a text, a selection and a key in, a text and a selection out.
//
// Pure functions, no DOM. What makes it more than inserting characters is that it knows the syntax
// (it reads the text with the same tokenizer the parser uses): backspace removes a whole token, a bracket
// key makes a pair, the fraction key takes the operand before the caret, and a power key is not offered
// where a power would be a syntax error.
//
// The text can be anything a person has typed so far, and that is often not valid yet (`x^`, `2.`, `(`),
// so nothing here throws: where the tokenizer can't read a piece, it is read one character at a time.

import { type Token, tokenize } from '@uxf8/learn.expr';
import type { KeyAction } from './keys';

/** The text of a field and its selection (`start === end`: a caret). */
export interface EditState {
  value: string;
  start: number;
  end: number;
}

/** The result of a key: the new state, and the text it removed (for "deleted square root"). */
export interface EditResult extends EditState {
  removed: string;
}

interface Piece {
  type: Token['type'] | 'unknown';
  value: string;
  start: number;
  end: number;
}

const isSpace = (ch: string | undefined): boolean => ch !== undefined && /\s/.test(ch);

/** The tokens of a piece of text, each with its position in that text; a piece that can't be read, one character at a time. */
function pieces(text: string, offset = 0): Piece[] {
  try {
    return tokenize(text)
      .filter((t) => t.type !== 'eof')
      .map((t) => ({ ...t, start: t.start + offset, end: t.end + offset }));
  } catch {
    return [...text].flatMap((ch, i): Piece[] =>
      isSpace(ch) ? [] : [{ type: 'unknown', value: ch, start: offset + i, end: offset + i + 1 }],
    );
  }
}

const WORDS: ReadonlySet<Piece['type']> = new Set(['function', 'command', 'mark']);
const ATOMS: ReadonlySet<Piece['type']> = new Set([
  'number',
  'variable',
  'greek',
  'constant',
  'postfix',
  'function',
  'command',
  'mark',
]);
/** What a power, a subscript or a postfix sign can apply to. */
const OPERANDS: ReadonlySet<Piece['type']> = new Set([
  'number',
  'variable',
  'greek',
  'constant',
  'close',
  'postfix',
]);

const PAIRS: Readonly<Record<string, string>> = { '(': ')', '[': ']', '{': '}' };

/** The index of the opening bracket that goes with the closing one at `at`, or -1. */
function matchingOpen(list: readonly Piece[], at: number): number {
  let depth = 0;
  for (let i = at; i >= 0; i -= 1) {
    const p = list[i] as Piece;
    if (p.type === 'close') depth += 1;
    else if (p.type === 'open') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** How many brackets are open at the end of the pieces. */
function openDepth(list: readonly Piece[]): number {
  return list.reduce((n, p) => n + (p.type === 'open' ? 1 : p.type === 'close' ? -1 : 0), 0);
}

const normalize = (s: EditState): EditState => {
  const length = s.value.length;
  const start = Math.min(Math.max(Math.min(s.start, s.end), 0), length);
  const end = Math.min(Math.max(Math.max(s.start, s.end), 0), length);
  return { value: s.value, start, end };
};

const caretAt = (value: string, at: number): EditResult => ({
  value,
  start: at,
  end: at,
  removed: '',
});

/** Replaces the selection with `text` and puts the caret `caret` characters into the new text (default: behind it). */
function replace(state: EditState, text: string, caret = text.length): EditResult {
  const { value, start, end } = state;
  return {
    value: value.slice(0, start) + text + value.slice(end),
    start: start + caret,
    end: start + caret,
    removed: value.slice(start, end),
  };
}

/**
 * Inserted text must not merge with its neighbors into another token: the keys `x` and `i` would give
 * `xi`, which the tokenizer reads as ξ, and `!` followed by `=` would give `!=`. Where the join would
 * change what is read, a space is put between.
 */
function spaced(state: EditState, text: string): { before: string; after: string } {
  const left = state.value.slice(Math.max(0, state.start - 12), state.start);
  const right = state.value.slice(state.end, state.end + 12);
  const joins = (window: string, boundary: number): boolean =>
    pieces(window).some((p) => p.type !== 'number' && p.start < boundary && boundary < p.end);
  const needsLeft =
    left !== '' &&
    text !== '' &&
    !isSpace(left.slice(-1)) &&
    !isSpace(text[0]) &&
    joins(left + text, left.length);
  const needsRight =
    right !== '' &&
    text !== '' &&
    !isSpace(right[0]) &&
    !isSpace(text.slice(-1)) &&
    joins(text + right, text.length);
  return { before: needsLeft ? ' ' : '', after: needsRight ? ' ' : '' };
}

/** Inserts text at the selection, with a space on a side where it would otherwise merge with its neighbor. */
function place(state: EditState, text: string, caret?: number): EditResult {
  const { before, after } = spaced(state, text);
  const full = before + text + after;
  return replace(state, full, before.length + (caret ?? text.length));
}

/** The part of the text before the caret, as pieces. */
const beforeCaret = (state: EditState): Piece[] => pieces(state.value.slice(0, state.start));

/** Whether a power, a subscript or a postfix sign has something to apply to at the caret. */
function hasOperand(state: EditState, action: Extract<KeyAction, { type: 'operator' }>): boolean {
  const list = beforeCaret(state);
  const last = list[list.length - 1];
  if (!last || !OPERANDS.has(last.type) || last.end !== state.start) return false;
  if (action.text !== '^' && action.text !== '^2' && action.text !== '^3' && action.text !== '_')
    return true;
  // `x^2^3` and `x_1^2^3` are typos in the syntax: a power or a subscript takes one atom.
  const at = last.type === 'close' ? matchingOpen(list, list.length - 1) : list.length - 1;
  const before = list[at - 1];
  return !(before && before.type === 'operator' && (before.value === '^' || before.value === '_'));
}

/** Whether a key does anything at this state. A UI disables (or marks) a key where this is false. */
export function isEnabled(state: EditState, action: KeyAction): boolean {
  const s = normalize(state);
  switch (action.type) {
    case 'operator':
      return hasOperand(s, action);
    case 'close':
      // A closing bracket with nothing to close is always a syntax error.
      return openDepth(beforeCaret(s)) > 0;
    case 'backspace':
      return s.start !== s.end || s.start > 0;
    case 'delete':
      return s.start !== s.end || s.end < s.value.length;
    case 'left':
    case 'start':
      return s.start !== s.end || s.start > 0;
    case 'right':
    case 'end':
      return s.start !== s.end || s.end < s.value.length;
    case 'clear':
      return s.value !== '';
    default:
      return true;
  }
}

/** The start of the operand written together right before the caret (`3x`, `(a+b)`, `x^2`, `sin(x)`), or -1. */
function operandStart(state: EditState): number {
  const list = beforeCaret(state);
  let edge = state.start;
  let found = -1;
  let i = list.length - 1;
  while (i >= 0) {
    const p = list[i] as Piece;
    if (p.end !== edge) break;
    if (p.type === 'close') {
      const open = matchingOpen(list, i);
      if (open < 0) break;
      edge = (list[open] as Piece).start;
      found = edge;
      i = open - 1;
    } else if (
      ATOMS.has(p.type) ||
      (p.type === 'operator' && (p.value === '^' || p.value === '_'))
    ) {
      edge = p.start;
      found = edge;
      i -= 1;
    } else break;
  }
  return found;
}

function fraction(state: EditState): EditResult {
  const { value, start, end } = state;
  if (start !== end) {
    const selected = value.slice(start, end);
    const text = `(${selected})/()`;
    return replace(state, text, text.length - 1);
  }
  if (operandStart(state) >= 0)
    return caretAt(`${value.slice(0, start)}/${value.slice(start)}`, start + 1);
  return snippet(state, 'frac($1, )');
}

function snippet(state: EditState, template: string): EditResult {
  const at = template.indexOf('$1');
  const selected = state.value.slice(state.start, state.end);
  if (selected !== '') {
    const text = template.replace('$1', selected);
    const { before, after } = spaced(state, text);
    return replace(state, before + text + after, before.length + text.length);
  }
  const text = template.replace('$1', '');
  return place(state, text, at < 0 ? text.length : at);
}

function pair(state: EditState, open: string, close: string): EditResult {
  const selected = state.value.slice(state.start, state.end);
  if (selected !== '') {
    const text = open + selected + close;
    const { before, after } = spaced(state, text);
    return replace(state, before + text + after, before.length + text.length);
  }
  return place(state, open + close, open.length);
}

function closeBracket(state: EditState, text: string): EditResult {
  const { value, start, end } = state;
  if (start === end && value[end] === text) return caretAt(value, start + 1);
  return place(state, text);
}

/** Removes the text between two positions and puts the caret there. */
function remove(state: EditState, from: number, to: number): EditResult {
  const { value } = state;
  return {
    value: value.slice(0, from) + value.slice(to),
    start: from,
    end: from,
    removed: value.slice(from, to),
  };
}

function backspace(state: EditState): EditResult {
  const { value, start, end } = state;
  if (start !== end) return remove(state, start, end);
  if (start === 0) return caretAt(value, 0);
  if (isSpace(value[start - 1])) return remove(state, start - 1, start);
  const list = pieces(value.slice(0, start));
  const last = list[list.length - 1];
  if (!last || last.end !== start) return remove(state, start - 1, start);
  // A number goes a digit at a time: `123` is typed one key at a time.
  if (last.type === 'number') return remove(state, start - 1, start);
  if (last.type === 'open') {
    const word = list[list.length - 2];
    const from = word && WORDS.has(word.type) && word.end === last.start ? word.start : last.start;
    const closer = PAIRS[last.value];
    // An empty pair, `()` or `sqrt()`, goes together.
    const to = closer !== undefined && value[start] === closer ? start + 1 : start;
    return remove(state, from, to);
  }
  return remove(state, last.start, last.end);
}

function forwardDelete(state: EditState): EditResult {
  const { value, start, end } = state;
  if (start !== end) return remove(state, start, end);
  if (end >= value.length) return caretAt(value, end);
  if (isSpace(value[end])) return remove(state, end, end + 1);
  const list = pieces(value.slice(end), end);
  const first = list[0];
  if (!first || first.start !== end || first.type === 'number') return remove(state, end, end + 1);
  return remove(state, first.start, first.end);
}

function moveLeft(state: EditState): EditResult {
  const { value, start, end } = state;
  if (start !== end) return caretAt(value, start);
  let at = start;
  while (at > 0 && isSpace(value[at - 1])) at -= 1;
  if (at === 0) return caretAt(value, 0);
  const last = pieces(value.slice(0, at)).pop();
  const to = !last || last.end !== at || last.type === 'number' ? at - 1 : last.start;
  return caretAt(value, to);
}

function moveRight(state: EditState): EditResult {
  const { value, start, end } = state;
  if (start !== end) return caretAt(value, end);
  let at = end;
  while (at < value.length && isSpace(value[at])) at += 1;
  if (at >= value.length) return caretAt(value, value.length);
  const first = pieces(value.slice(at), at)[0];
  const to = !first || first.start !== at || first.type === 'number' ? at + 1 : first.end;
  return caretAt(value, to);
}

/** Applies a key to a state. A key that does nothing here (see `isEnabled`) returns the state unchanged. */
export function applyKey(state: EditState, action: KeyAction): EditResult {
  const s = normalize(state);
  if ((action.type === 'operator' || action.type === 'close') && !isEnabled(s, action)) {
    return { ...s, removed: '' };
  }
  switch (action.type) {
    case 'insert':
      return place(s, action.text);
    case 'snippet':
      return snippet(s, action.template);
    case 'pair':
      return pair(s, action.open, action.close);
    case 'close':
      return closeBracket(s, action.text);
    case 'operator':
      return place(s, action.text);
    case 'fraction':
      return fraction(s);
    case 'backspace':
      return backspace(s);
    case 'delete':
      return forwardDelete(s);
    case 'left':
      return moveLeft(s);
    case 'right':
      return moveRight(s);
    case 'start':
      return caretAt(s.value, 0);
    case 'end':
      return caretAt(s.value, s.value.length);
    case 'clear':
      return { value: '', start: 0, end: 0, removed: s.value };
    case 'enter':
      return { ...s, removed: '' };
  }
}

/**
 * A decimal comma in a value: a digit, a comma with no space on either side, a digit (`0,5`, `x = 1,5`).
 * The syntax reads it as a list, which is right for `f(1,2)` too, so this is a hint to show, never an
 * error. Returns the match and the same with a point, or nothing.
 */
export function decimalCommaHint(value: string): { found: string; example: string } | undefined {
  const found = /\d,\d/.exec(value)?.[0];
  return found === undefined ? undefined : { found, example: found.replace(',', '.') };
}
