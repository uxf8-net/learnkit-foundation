// Checking one number: its value, the form it is written in, and the rounding.

import { fail, type NumberForm, numberOf, type Verdict } from './answer.ts';
import type { MathNode } from './ast.ts';
import { roundTo } from './decimal.ts';
import { isDecimal, isInteger, isLowestTerms, isPrimeFactorisation, isReducible } from './form.ts';
import type { MathLocale } from './locales/index.ts';
import { same, type Value } from './value.ts';

export interface NumberRules {
  form?: NumberForm | undefined;
  decimals?: number | undefined;
  tolerance?: number | undefined;
}

/** In German a decimal comma is read as a point: `0,5` is `0.5`, `0,8(3)` is `0.8(3)`. */
export function readDecimalComma(source: string, locale: MathLocale | undefined): string {
  return locale === 'de' && /^[-+]?\d+,(\d+(\(\d+\))?|\(\d+\))$/.test(source)
    ? source.replace(',', '.')
    : source;
}

export function checkForm(tree: MathNode, form: NumberForm | undefined): Verdict {
  if (form === undefined || form === 'any') return { ok: true };
  if (form === 'integer') return isInteger(tree) ? { ok: true } : fail('wrong-form');
  if (form === 'decimal' || form === 'periodic') {
    return isDecimal(tree) ? { ok: true } : fail('wrong-form');
  }
  if (form === 'primeFactors')
    return isPrimeFactorisation(tree) ? { ok: true } : fail('wrong-form');
  if (isLowestTerms(tree)) return { ok: true };
  return fail(isReducible(tree) ? 'not-simplified' : 'wrong-form');
}

/**
 * Judges a value that is read, against the one wanted. `tree` is what the learner wrote, for the form; it is
 * missing for a periodic decimal (`0.8(3)`), which has no tree and is always in the right form.
 */
export function judgeValue(
  tree: MathNode | undefined,
  got: Value,
  want: Value,
  rules: NumberRules,
): Verdict {
  const { decimals } = rules;
  if (decimals === undefined) {
    if (!same(got, want, rules.tolerance)) return fail('wrong-value');
    return tree ? checkForm(tree, rules.form) : { ok: true };
  }
  const rounded = roundTo(want, decimals);
  if (same(got, rounded, rules.tolerance)) {
    if (tree && !isDecimal(tree)) return fail('wrong-form');
    return tree ? checkForm(tree, rules.form) : { ok: true };
  }
  return same(roundTo(got, decimals), rounded) ? fail('not-rounded') : fail('wrong-value');
}

export function checkNumber(tree: MathNode, want: Value, rules: NumberRules): Verdict {
  const got = numberOf(tree);
  if ('verdict' in got) return got.verdict;
  return judgeValue(tree, got.value, want, rules);
}
