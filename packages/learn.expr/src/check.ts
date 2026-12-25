// Is an answer right? Each exercise says what kind of answer it wants, and `check` applies that rule. There
// is no single "is this right?": `3/6` is the right value for a lowest-terms question and still not the
// right answer, and the verdict says which of the two it is.

import type { MathNode } from './ast.ts';
import { equivalent, variablesOf } from './equivalent.ts';
import { MathSyntaxError } from './errors.ts';
import { evaluate } from './evaluate.ts';
import { isDecimal, isExpanded, isInteger, isLowestTerms, isReducible } from './form.ts';
import type { MathLocale } from './locales/index.ts';
import { parse } from './parser.ts';
import { float, ratio, same, type Value } from './value.ts';

/** The form a number must be written in. */
export type NumberForm = 'any' | 'integer' | 'decimal' | 'lowestTerms';

export type AnswerSpec =
  /** A number: `3`, `1/2`, `0.5`, `2 sqrt(2)` (a whole number, a decimal or a fraction, as the form says). */
  | {
      kind: 'number';
      value: Value | number;
      form?: NumberForm;
      /** Relative tolerance for a value that has no exact form. Default 1e-9. */
      tolerance?: number;
    }
  /** The solution of an equation: `x = 3`, or just `3`. The letter must be the one asked for. */
  | {
      kind: 'equation-solution';
      variable: string;
      value: Value | number;
      form?: NumberForm;
      tolerance?: number;
    }
  /** An expression in letters, equal to `value` (written in the syntax of `lk-math`) for every value of them. */
  | {
      kind: 'expression';
      value: string;
      /** The letters the answer may use. Another letter is wrong. Default: any. */
      variables?: readonly string[];
      form?: 'any' | 'expanded';
    };

export type Reason =
  /** Nothing was entered. */
  | 'empty'
  /** The text is not a formula; `detail` is the parser's message, with the position. */
  | 'unreadable'
  /** It is a formula, but not a number where one was asked (`x`, `1, 2`, `x = 3` for a plain number). */
  | 'not-a-number'
  /** It uses something this checker does not evaluate (a sum, a matrix, ...). `detail` says what. */
  | 'unsupported'
  | 'wrong-value'
  /** The value is right, and a fraction could be reduced. */
  | 'not-simplified'
  /** The value is right, and it is not written in the form asked for. */
  | 'wrong-form'
  /** The checker could not decide: a problem of the exercise, not a mistake of the learner. */
  | 'cannot-decide';

export type Verdict =
  | {
      ok: true;
      /** The answer as it was read, when that is not what was typed: `0.5` for `0,5`. */
      readAs?: string;
    }
  | { ok: false; reason: Reason; detail?: string };

export interface CheckOptions {
  /** The language of the interface. In German, `0,5` is read as 0.5 where a number is asked for. */
  locale?: MathLocale;
}

const fail = (reason: Reason, detail?: string): Verdict =>
  detail === undefined ? { ok: false, reason } : { ok: false, reason, detail };

const toValue = (v: Value | number): Value =>
  typeof v !== 'number' ? v : Number.isInteger(v) ? ratio(v) : float(v);

/** Brackets around the whole answer don't matter. */
const strip = (node: MathNode): MathNode => (node.type === 'group' ? strip(node.content) : node);

const NOT_NUMBERS = new Set(['free-variable', 'relation', 'list']);

/** The value of a formula that must be a number, or the verdict that says why it is not. */
function numberOf(node: MathNode): { value: Value } | { verdict: Verdict } {
  const result = evaluate(node);
  if (result.ok) return { value: result.value };
  if (result.reason === 'undefined') return { verdict: fail('wrong-value', result.what) };
  return {
    verdict: NOT_NUMBERS.has(result.what) ? fail('not-a-number') : fail('unsupported', result.what),
  };
}

function checkForm(tree: MathNode, form: NumberForm | undefined): Verdict {
  if (form === undefined || form === 'any') return { ok: true };
  if (form === 'integer') return isInteger(tree) ? { ok: true } : fail('wrong-form');
  if (form === 'decimal') return isDecimal(tree) ? { ok: true } : fail('wrong-form');
  if (isLowestTerms(tree)) return { ok: true };
  return fail(isReducible(tree) ? 'not-simplified' : 'wrong-form');
}

function checkNumber(
  tree: MathNode,
  want: Value,
  form: NumberForm | undefined,
  tolerance: number | undefined,
): Verdict {
  const got = numberOf(tree);
  if ('verdict' in got) return got.verdict;
  if (!same(got.value, want, tolerance)) return fail('wrong-value');
  return checkForm(tree, form);
}

function checkExpression(
  tree: MathNode,
  spec: Extract<AnswerSpec, { kind: 'expression' }>,
): Verdict {
  if (spec.variables) {
    const allowed = new Set(spec.variables);
    if (variablesOf(tree).some((name) => !allowed.has(name)))
      return fail('wrong-value', 'another letter');
  }
  const outcome = equivalent(tree, parse(spec.value));
  if (outcome.verdict === 'different') return fail('wrong-value');
  if (outcome.verdict === 'cannot-decide') {
    return outcome.why === 'unsupported'
      ? fail('unsupported', outcome.what)
      : fail('cannot-decide', 'too few points where both are defined');
  }
  if (spec.form === 'expanded' && !isExpanded(tree)) return fail('wrong-form');
  return { ok: true };
}

/** Checks the text of an answer against what the exercise asks for. */
export function check(text: string, spec: AnswerSpec, options: CheckOptions = {}): Verdict {
  let source = text.trim();
  if (source === '') return fail('empty');

  let readAs: string | undefined;
  if (spec.kind === 'number' && options.locale === 'de' && /^[-+]?\d+,\d+$/.test(source)) {
    source = source.replace(',', '.');
    readAs = source;
  }

  let tree: MathNode;
  try {
    tree = parse(source);
  } catch (error) {
    if (error instanceof MathSyntaxError) return fail('unreadable', error.message);
    throw error;
  }

  let verdict: Verdict;
  if (spec.kind === 'expression') {
    verdict = checkExpression(tree, spec);
  } else if (spec.kind === 'number') {
    verdict = checkNumber(tree, toValue(spec.value), spec.form, spec.tolerance);
  } else {
    let right = tree;
    if (tree.type === 'relation') {
      const left = strip(tree.left);
      if (tree.op !== '=' || left.type !== 'variable' || left.name !== spec.variable) {
        return fail('wrong-form');
      }
      right = tree.right;
    }
    verdict = checkNumber(right, toValue(spec.value), spec.form, spec.tolerance);
  }
  return verdict.ok && readAs !== undefined ? { ok: true, readAs } : verdict;
}
