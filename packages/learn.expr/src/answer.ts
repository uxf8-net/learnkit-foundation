// What an exercise can ask for (`AnswerSpec`) and what `check` says back (`Verdict`), with the small helpers
// every kind of answer needs.

import type { MathNode } from './ast.ts';
import { MathSyntaxError } from './errors.ts';
import { evaluate } from './evaluate.ts';
import type { MathLocale } from './locales/index.ts';
import { parse } from './parser.ts';
import { float, ratio, type Value } from './value.ts';

/** The form a number must be written in. */
export type NumberForm =
  | 'any'
  | 'integer'
  | 'decimal'
  | 'lowestTerms'
  /** A product of primes: `2^2 * 3 * 5`, `2*2*3*5`. */
  | 'primeFactors'
  /** A decimal, finite or periodic: `0.25`, `0.8(3)` (the digits in brackets repeat). Only for `number` and `quantity`. */
  | 'periodic';

/** The form an expression must be written in. */
export type ExpressionForm =
  | 'any'
  /** No bracket left to multiply out. */
  | 'expanded'
  /** A product with a bracketed sum as a factor: `x(x+1)`, `(x+1)(x-2)`, `(x+1)^2`. */
  | 'factored'
  /** Expanded, with like terms collected: `x^2 - 3x + 2` (the standard or general form of a polynomial). */
  | 'standard'
  /** `a(x-d)^2 + e`, the vertex form of a quadratic term. */
  | 'vertex';

/** A number in a specification: an exact `Value`, or a JavaScript number (a whole one is exact). */
export type Num = Value | number;

export type AnswerSpec =
  /** A number: `3`, `1/2`, `0.5`, `2 sqrt(2)` (a whole number, a decimal or a fraction, as the form says). */
  | {
      kind: 'number';
      value: Num;
      form?: NumberForm;
      /** Round `value` to this many places (negative: tens, hundreds, ...) and ask for the rounded number, written as a decimal. */
      decimals?: number;
      /** Relative tolerance for a value that has no exact form. Default 1e-9. */
      tolerance?: number;
    }
  /** The solution of an equation: `x = 3`, or just `3`. The letter must be the one asked for. */
  | {
      kind: 'equation-solution';
      variable: string;
      value: Num;
      form?: NumberForm;
      decimals?: number;
      tolerance?: number;
    }
  /** An expression in letters, equal to `value` (written in the syntax of `lk-math`) for every value of them. */
  | {
      kind: 'expression';
      value: string;
      /** The letters the answer may use. Another letter is wrong. Default: any. */
      variables?: readonly string[];
      form?: ExpressionForm;
      /** The answer may differ from `value` by a constant (an antiderivative): `x^3/3` and `x^3/3 + C` are both right. */
      upToConstant?: boolean;
      /** The letter that stands for that constant. Default `C`. */
      constant?: string;
    }
  /**
   * All solutions of an equation, in any order: `1, -2`, `x = 1, x = -2`, `x_1 = 1; x_2 = -2`, `{1, -2}`. An empty
   * `values` is "no solution" (`none`, `keine Lösung`, `∅`, `{}`). A solution given twice counts once.
   */
  | {
      kind: 'solutions';
      values: readonly Num[];
      /** The letter the answer may name (`x = 1`). Default: any single letter. */
      variable?: string;
      form?: NumberForm;
      tolerance?: number;
    }
  /**
   * A point or tuple, in order: `(3, 2)`, `P(3, 2)`, `3, 2`, or named, in any order, with `variables`: `x = 3, y = 2`.
   * `'none'` and `'infinite'` are the answers "no solution" and "infinitely many solutions" to a system of equations.
   */
  | {
      kind: 'tuple';
      values: readonly Num[] | 'none' | 'infinite';
      /** The letters for the named form (`x = 3, y = 2`), in the order of `values`. */
      variables?: readonly string[];
      /** The name of the point, if the answer should carry one (`S(1, -2)`). It may be left out of the answer. */
      label?: string;
      tolerance?: number;
    }
  /**
   * An interval, as `(2, 5]`, `[2; 5[` and `]2; 5]` (German brackets), `[2, inf)`, or as an inequality: `2 < x <= 5`,
   * `x > 2`. `null` means unbounded.
   */
  | {
      kind: 'interval';
      from: Num | null;
      to: Num | null;
      /** Whether `from` itself belongs to the interval. Default no. */
      fromClosed?: boolean;
      toClosed?: boolean;
      /** The letter of an inequality. Default `x`. */
      variable?: string;
      /** The notations that are accepted. Default `any`. */
      notation?: 'any' | 'interval' | 'inequality';
      tolerance?: number;
    }
  /** A limit: a number, `inf` or `-inf` (also `∞`), or `none` for a limit that does not exist (`does not exist`, `existiert nicht`). */
  | { kind: 'limit'; value: Num | 'inf' | '-inf' | 'none'; tolerance?: number }
  /** A number with a unit: `12 cm`, `3.5 m^2`, `80 km/h`, `12,50 €`. */
  | {
      kind: 'quantity';
      value: Num;
      /** The unit `value` is in: `cm`, `m^2`, `km/h`. */
      unit: string;
      /** Accept the same quantity in another unit of the same kind (`0.12 m` for `12 cm`). Default no: the unit is asked for. */
      convert?: boolean;
      form?: NumberForm;
      decimals?: number;
      tolerance?: number;
    }
  /** Which of `<`, `=`, `>` is right: the answer is that symbol. */
  | { kind: 'comparison'; value: '<' | '=' | '>' };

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
  /** Every part is right, and some are missing (a solution, for `solutions`). */
  | 'incomplete'
  /** The value is right up to rounding, and it is not rounded as asked (too many places, or a fraction). */
  | 'not-rounded'
  /** The answer has no unit, and one was asked for. */
  | 'missing-unit'
  /** The unit is not one this knows, measures something else, or is not the one asked for. `detail` says which. */
  | 'wrong-unit'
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

export const fail = (reason: Reason, detail?: string): Verdict =>
  detail === undefined ? { ok: false, reason } : { ok: false, reason, detail };

export const toValue = (v: Num): Value =>
  typeof v !== 'number' ? v : Number.isInteger(v) ? ratio(v) : float(v);

/** Brackets around the whole answer don't matter. */
export const strip = (node: MathNode): MathNode =>
  node.type === 'group' ? strip(node.content) : node;

/** The syntax tree of an answer, or the verdict that says it can't be read. */
export function parseAnswer(source: string): { tree: MathNode } | { verdict: Verdict } {
  try {
    return { tree: parse(source) };
  } catch (error) {
    if (error instanceof MathSyntaxError) return { verdict: fail('unreadable', error.message) };
    throw error;
  }
}

const NOT_NUMBERS = new Set(['free-variable', 'relation', 'list']);

/** The value of a formula that must be a number, or the verdict that says why it is not. */
export function numberOf(node: MathNode): { value: Value } | { verdict: Verdict } {
  const result = evaluate(node);
  if (result.ok) return { value: result.value };
  if (result.reason === 'undefined') return { verdict: fail('wrong-value', result.what) };
  return {
    verdict: NOT_NUMBERS.has(result.what) ? fail('not-a-number') : fail('unsupported', result.what),
  };
}
