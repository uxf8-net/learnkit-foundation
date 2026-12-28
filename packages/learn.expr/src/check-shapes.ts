// Answers that are more than one number: several solutions, a point, an interval, a limit, a quantity with a
// unit, a comparison. Each takes the text of the answer and the part of the specification that asks for it.

import {
  type AnswerSpec,
  type CheckOptions,
  fail,
  type Num,
  numberOf,
  parseAnswer,
  strip,
  toValue,
  type Verdict,
} from './answer.ts';
import type { MathNode, RelationNode } from './ast.ts';
import { checkForm, checkNumber, judgeValue, readDecimalComma } from './check-number.ts';
import { parsePeriodic } from './decimal.ts';
import { parseUnit, sameDimension, splitQuantity } from './units.ts';
import { divide, multiply, same, type Value } from './value.ts';

type Spec<K extends AnswerSpec['kind']> = Extract<AnswerSpec, { kind: K }>;

const OK: Verdict = { ok: true };

// ---------------------------------------------------------------------------------------------------------------
// Words that stand for an answer without a formula.

const words = (text: string): string =>
  text.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\.$/, '');
const compact = (text: string): string => text.toLowerCase().replace(/\s+/g, '');

const NO_SOLUTION = new Set([
  'no solution',
  'no solutions',
  'none',
  'empty set',
  'keine lösung',
  'keine loesung',
  'keine',
  'leere menge',
]);
const NO_SOLUTION_SYMBOLS = new Set(['∅', '{}', 'l={}', 'l=∅']);
const INFINITELY_MANY = new Set([
  'infinitely many',
  'infinitely many solutions',
  'unendlich viele',
  'unendlich viele lösungen',
  'unendlich viele loesungen',
]);
const NO_LIMIT = new Set([
  'does not exist',
  'no limit',
  'dne',
  'diverges',
  'divergent',
  'existiert nicht',
  'kein grenzwert',
]);

const isNoSolution = (text: string): boolean =>
  NO_SOLUTION.has(words(text)) || NO_SOLUTION_SYMBOLS.has(compact(text));

/** `1,5; 2` is read as 1.5 and 2: a semicolon separates, and then a comma is a decimal comma. */
function separateBySemicolon(text: string): string {
  if (!text.includes(';')) return text;
  return text
    .split(';')
    .map((part) => part.replace(/(\d),(\d)/g, '$1.$2'))
    .join(',');
}

// ---------------------------------------------------------------------------------------------------------------
// Solutions

/** The number in `x = 3`, `x_1 = 3` or `3`; a different letter on the left is a wrong form. */
function solutionOf(item: MathNode, variable: string | undefined): MathNode | Verdict {
  const node = strip(item);
  if (node.type !== 'relation') return node;
  const left = strip(node.left);
  const letter = left.type === 'script' && left.sub && !left.sup ? strip(left.base) : left;
  if (node.op !== '=' || letter.type !== 'variable') return fail('wrong-form');
  if (variable !== undefined && letter.name !== variable)
    return fail('wrong-form', 'another letter');
  return node.right;
}

const isVerdict = (value: MathNode | Verdict): value is Verdict => 'ok' in value;

/** The items of an answer that is a list, a list in braces, or one item. */
function itemsOf(tree: MathNode): MathNode[] {
  let node = tree;
  if (node.type === 'group' && node.open === '{') node = node.content;
  return node.type === 'list' ? node.items : [node];
}

export function checkSolutions(source: string, spec: Spec<'solutions'>): Verdict {
  if (isNoSolution(source)) return spec.values.length === 0 ? OK : fail('wrong-value');
  const parsed = parseAnswer(separateBySemicolon(source));
  if ('verdict' in parsed) return parsed.verdict;
  const wanted = spec.values.map(toValue);
  const found = wanted.map(() => false);
  const items = itemsOf(parsed.tree);
  for (const [index, item] of items.entries()) {
    const node = solutionOf(item, spec.variable);
    if (isVerdict(node)) return node;
    const got = numberOf(node);
    if ('verdict' in got) return got.verdict;
    const at = wanted.findIndex((want) => same(got.value, want, spec.tolerance));
    if (at < 0) return fail('wrong-value', `item ${index + 1}`);
    const form = checkForm(node, spec.form);
    if (!form.ok) return form;
    found[at] = true;
  }
  const missing = found.filter((f) => !f).length;
  return missing === 0 ? OK : fail('incomplete', `${missing} missing`);
}

// ---------------------------------------------------------------------------------------------------------------
// Points and tuples

/** The items of `(3, 2)`, `[3, 2]`, `P(3, 2)` and `3, 2`, or `undefined` if it is none of those. */
function tupleItems(tree: MathNode, label: string | undefined): MathNode[] | Verdict | undefined {
  if (tree.type === 'call' && tree.callee.type === 'variable') {
    if (label !== undefined && tree.callee.name !== label)
      return fail('wrong-form', 'another name');
    return tree.args;
  }
  if (tree.type === 'group' && (tree.open === '(' || tree.open === '[')) {
    return tree.content.type === 'list' ? tree.content.items : [tree.content];
  }
  return tree.type === 'list' ? tree.items : undefined;
}

const namedLetter = (item: MathNode): { name: string; right: MathNode } | undefined => {
  if (item.type !== 'relation' || item.op !== '=') return undefined;
  const left = strip(item.left);
  return left.type === 'variable' ? { name: left.name, right: item.right } : undefined;
};

/** The letters of `(x, y)`, or `undefined`. */
function lettersOf(node: MathNode): string[] | undefined {
  const inner = strip(node);
  const items = inner.type === 'list' ? inner.items : [inner];
  const names = items.map((i) => {
    const letter = strip(i);
    return letter.type === 'variable' ? letter.name : '';
  });
  return names.every((n) => n !== '') ? names : undefined;
}

export function checkTuple(source: string, spec: Spec<'tuple'>): Verdict {
  const wanted = spec.values;
  if (wanted === 'none' || wanted === 'infinite') {
    const set = wanted === 'none' ? NO_SOLUTION : INFINITELY_MANY;
    return set.has(words(source)) || (wanted === 'none' && NO_SOLUTION_SYMBOLS.has(compact(source)))
      ? OK
      : fail('wrong-value');
  }
  if (isNoSolution(source) || INFINITELY_MANY.has(words(source))) return fail('wrong-value');

  const parsed = parseAnswer(separateBySemicolon(source));
  if ('verdict' in parsed) return parsed.verdict;
  let tree = parsed.tree;

  // `(x, y) = (3, 2)`
  if (tree.type === 'relation' && tree.op === '=' && spec.variables) {
    const names = lettersOf(tree.left);
    if (!names || names.join() !== spec.variables.join()) return fail('wrong-form');
    tree = tree.right;
  }

  const items = tupleItems(tree, spec.label);
  if (items === undefined) return fail('wrong-form');
  if (!Array.isArray(items)) return items as Verdict;
  if (items.length !== wanted.length) return fail('wrong-form', `${wanted.length} values expected`);

  const named = items.map(namedLetter);
  let values: MathNode[];
  let label = (index: number) => `item ${index + 1}`;
  if (named.every((n) => n !== undefined)) {
    // `x = 3, y = 2`: in any order, each letter once.
    const letters = spec.variables;
    if (!letters) return fail('wrong-form');
    const byName = new Map(
      named.map((n) => [(n as { name: string }).name, (n as { right: MathNode }).right]),
    );
    if (byName.size !== letters.length || letters.some((l) => !byName.has(l)))
      return fail('wrong-form');
    values = letters.map((l) => byName.get(l) as MathNode);
    label = (index) => letters[index] as string;
  } else if (named.some((n) => n !== undefined)) {
    return fail('wrong-form');
  } else {
    values = items;
  }

  for (const [index, want] of wanted.entries()) {
    const got = numberOf(values[index] as MathNode);
    if ('verdict' in got) return got.verdict;
    if (!same(got.value, toValue(want), spec.tolerance)) return fail('wrong-value', label(index));
  }
  return OK;
}

// ---------------------------------------------------------------------------------------------------------------
// Intervals

interface Bound {
  value: Value;
  closed: boolean;
}
interface Range {
  lower: Bound | null;
  upper: Bound | null;
}

/** `inf`, `∞`, `+inf` is 1, `-inf` is -1, anything else 0. */
function infinity(node: MathNode): 1 | -1 | 0 {
  const n = strip(node);
  if (n.type === 'constant') return 1;
  if (
    n.type === 'unary' &&
    (n.op === '-' || n.op === '+') &&
    strip(n.operand).type === 'constant'
  ) {
    return n.op === '-' ? -1 : 1;
  }
  return 0;
}

/** `(2, 5]`, `[-inf, 3)`: a pair in brackets. */
function readBrackets(node: MathNode & { type: 'group' }): Range | Verdict {
  const content = node.content;
  if (content.type !== 'list' || content.items.length !== 2) return fail('wrong-form');
  const [low, high] = content.items as [MathNode, MathNode];
  const range: Range = { lower: null, upper: null };
  const ends = [
    { item: low, closed: node.open === '[', side: 'lower' as const, infinite: -1 },
    { item: high, closed: node.close === ']', side: 'upper' as const, infinite: 1 },
  ];
  for (const end of ends) {
    const sign = infinity(end.item);
    if (sign !== 0) {
      // Only the right infinity at the right end, and always with an open bracket.
      if (sign !== end.infinite || end.closed) return fail('wrong-form');
      continue;
    }
    const got = numberOf(end.item);
    if ('verdict' in got) return got.verdict;
    range[end.side] = { value: got.value, closed: end.closed };
  }
  return range;
}

const ASCENDING: Readonly<Record<string, boolean>> = { '<': false, '≤': true };
const DESCENDING: Readonly<Record<string, boolean>> = { '>': false, '≥': true };

/** `x > 2`, `2 < x <= 5`: one or two comparisons with the letter and numbers. */
function readInequality(node: RelationNode, variable: string): Range | Verdict {
  const operands: MathNode[] = [];
  const ops: string[] = [];
  let current: MathNode = node;
  while (current.type === 'relation') {
    operands.unshift(current.right);
    ops.unshift(current.op);
    current = current.left;
  }
  operands.unshift(current);
  const ascending = ops.every((op) => op in ASCENDING);
  if (!ascending && !ops.every((op) => op in DESCENDING)) return fail('wrong-form');
  if (!ascending) {
    operands.reverse();
    ops.reverse();
  }
  // From here on every operator is `<` or `≤`, in the order of the numbers on the line.
  const closed = ops.map((op) => (ascending ? ASCENDING[op] : DESCENDING[op]) as boolean);
  const position = operands.findIndex((o) => {
    const n = strip(o);
    return n.type === 'variable' && n.name === variable;
  });
  if (operands.length > 3 || position < 0 || (operands.length === 3 && position !== 1)) {
    return fail('wrong-form');
  }
  const range: Range = { lower: null, upper: null };
  for (const [index, operand] of operands.entries()) {
    if (index === position) continue;
    const got = numberOf(operand);
    if ('verdict' in got) return got.verdict;
    // A number before the letter is a lower bound, one after it an upper bound.
    if (index < position) range.lower = { value: got.value, closed: closed[index] as boolean };
    else range.upper = { value: got.value, closed: closed[index - 1] as boolean };
  }
  return range;
}

function sameBound(
  got: Bound | null,
  want: Num | null,
  closed: boolean | undefined,
  tolerance: number | undefined,
): Verdict {
  if (want === null) return got === null ? OK : fail('wrong-value');
  if (got === null) return fail('wrong-value');
  if (!same(got.value, toValue(want), tolerance)) return fail('wrong-value');
  return got.closed === (closed ?? false) ? OK : fail('wrong-value', 'open or closed');
}

export function checkInterval(source: string, spec: Spec<'interval'>): Verdict {
  // German brackets: `]2; 5[` is `(2, 5)`.
  let text = separateBySemicolon(source.trim());
  if (text.startsWith(']')) text = `(${text.slice(1)}`;
  if (text.endsWith('[')) text = `${text.slice(0, -1)})`;
  const parsed = parseAnswer(text);
  if ('verdict' in parsed) return parsed.verdict;

  const notation = spec.notation ?? 'any';
  const tree = parsed.tree;
  let range: Range | Verdict;
  if (tree.type === 'group' && tree.content.type === 'list') {
    if (notation === 'inequality') return fail('wrong-form');
    range = readBrackets(tree);
  } else {
    const inner = strip(tree);
    if (inner.type !== 'relation' || notation === 'interval') return fail('wrong-form');
    range = readInequality(inner, spec.variable ?? 'x');
  }
  if ('ok' in range) return range;

  const lower = sameBound(range.lower, spec.from, spec.fromClosed, spec.tolerance);
  return lower.ok ? sameBound(range.upper, spec.to, spec.toClosed, spec.tolerance) : lower;
}

// ---------------------------------------------------------------------------------------------------------------
// Limits

export function checkLimit(source: string, spec: Spec<'limit'>, options: CheckOptions): Verdict {
  const text = words(source);
  const doesNotExist = NO_LIMIT.has(text);
  if (spec.value === 'none') return doesNotExist ? OK : fail('wrong-value');
  if (doesNotExist) return fail('wrong-value');

  const read = readDecimalComma(source.trim(), options.locale);
  const word = /^([+-]?)\s*(infinity|unendlich)$/.exec(text);
  let sign: 1 | -1 | 0 = word ? (word[1] === '-' ? -1 : 1) : 0;
  let tree: MathNode | undefined;
  if (!word) {
    const parsed = parseAnswer(read);
    if ('verdict' in parsed) return parsed.verdict;
    tree = parsed.tree;
    sign = infinity(tree);
  }
  if (spec.value === 'inf' || spec.value === '-inf') {
    return sign === (spec.value === 'inf' ? 1 : -1) ? OK : fail('wrong-value');
  }
  if (sign !== 0 || !tree) return fail('wrong-value');
  const verdict = checkNumber(tree, toValue(spec.value), { tolerance: spec.tolerance });
  return verdict.ok && read !== source.trim() ? { ok: true, readAs: read } : verdict;
}

// ---------------------------------------------------------------------------------------------------------------
// Quantities

export function checkQuantity(
  source: string,
  spec: Spec<'quantity'>,
  options: CheckOptions,
): Verdict {
  const want = parseUnit(spec.unit);
  if (!want) return fail('cannot-decide', 'the exercise names a unit this does not know');
  const rules = { form: spec.form, decimals: spec.decimals, tolerance: spec.tolerance };
  const split = splitQuantity(source);

  if (!split) {
    // No unit: say so if what is there is a number, and what is wrong with it otherwise.
    const parsed = parseAnswer(readDecimalComma(source.trim(), options.locale));
    if ('verdict' in parsed) return parsed.verdict;
    const got = numberOf(parsed.tree);
    return 'verdict' in got ? got.verdict : fail('missing-unit');
  }
  const unit = parseUnit(split.unit);
  if (!unit) return fail('wrong-unit', 'unknown unit');
  if (!sameDimension(unit, want)) return fail('wrong-unit', 'measures something else');
  const sameUnit = unit.factor.n === want.factor.n && unit.factor.d === want.factor.d;
  if (!sameUnit && !spec.convert) return fail('wrong-unit', 'another unit');

  const numberText = readDecimalComma(split.number, options.locale);
  const readAs = numberText !== split.number ? `${numberText} ${split.unit}` : undefined;
  let verdict: Verdict;
  const periodic = spec.form === 'periodic' ? parsePeriodic(numberText) : undefined;
  if (periodic) {
    verdict = judgeValue(undefined, periodic, toValue(spec.value), rules);
  } else {
    const parsed = parseAnswer(numberText);
    if ('verdict' in parsed) return parsed.verdict;
    const got = numberOf(parsed.tree);
    if ('verdict' in got) return got.verdict;
    verdict = sameUnit
      ? judgeValue(parsed.tree, got.value, toValue(spec.value), rules)
      : judgeValue(
          undefined,
          divide(multiply(got.value, unit.factor), want.factor),
          toValue(spec.value),
          { tolerance: spec.tolerance },
        );
  }
  return verdict.ok && readAs !== undefined ? { ok: true, readAs } : verdict;
}

// ---------------------------------------------------------------------------------------------------------------
// Comparisons

const SYMBOLS: Readonly<Record<string, string>> = {
  '<': '<',
  '>': '>',
  '=': '=',
  '≤': '≤',
  '≥': '≥',
  '≠': '≠',
  '<=': '≤',
  '>=': '≥',
  '!=': '≠',
};

export function checkComparison(source: string, spec: Spec<'comparison'>): Verdict {
  const symbol = SYMBOLS[source.trim()];
  if (symbol === undefined) return fail('wrong-form');
  return symbol === spec.value ? OK : fail('wrong-value');
}
