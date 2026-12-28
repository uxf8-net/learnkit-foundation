// Decimal numbers as school math writes them: rounding to a number of places, counting the places a learner wrote,
// and the periodic notation `0.8(3)` (the digits in brackets repeat), which has no overline in plain text.

import type { MathNode } from './ast.ts';
import { fromDecimal, type Rational, ratio, type Value } from './value.ts';

const TEN = 10n;

/** The bigint nearest to `n/d` (`d > 0`), halves away from zero: 2.5 is 3 and -2.5 is -3, as taught in school. */
function nearest(n: bigint, d: bigint): bigint {
  const abs = n < 0n ? -n : n;
  const q = (2n * abs + d) / (2n * d);
  return n < 0n ? -q : q;
}

/**
 * The value rounded to `decimals` places (halves away from zero): 2 gives `3.14` for π, 0 a whole number and
 * -1 whole tens. A float is rounded as the decimal digits it prints.
 */
export function roundTo(value: Value, decimals: number): Rational {
  if (!Number.isInteger(decimals)) throw new RangeError('decimals must be a whole number');
  if (value.kind === 'float') {
    // Round the decimal digits the number prints (`0.285` is 0.29, not 0.28 as the binary value just below it).
    const printed = String(value.value);
    if (!printed.includes('e')) return roundTo(fromDecimal(printed), decimals);
    if (decimals >= 0) return fromDecimal(value.value.toFixed(Math.min(decimals, 100)));
    const unit = 10 ** -decimals;
    return ratio(BigInt(Math.round(value.value / unit)) * BigInt(unit));
  }
  if (decimals >= 0)
    return ratio(nearest(value.n * TEN ** BigInt(decimals), value.d), TEN ** BigInt(decimals));
  const unit = TEN ** BigInt(-decimals);
  return ratio(nearest(value.n, value.d * unit) * unit);
}

/** The places after the decimal point of a number as written: `3.140` is 3, `7` is 0. Not a number: 0. */
export function decimalPlaces(node: MathNode): number {
  if (node.type !== 'number') return 0;
  const point = node.value.indexOf('.');
  return point < 0 ? 0 : node.value.length - point - 1;
}

const PERIODIC = /^([-+]?)(\d+)(?:\.(\d*))?\((\d+)\)$/;

/**
 * A periodic decimal in the notation `0.(3)`, `0.8(3)`, `1.(142857)` (the digits in brackets repeat), or
 * `undefined` if the text is not written that way. The value is exact: `0.(9)` is 1.
 */
export function parsePeriodic(text: string): Rational | undefined {
  const match = PERIODIC.exec(text.trim());
  if (!match) return undefined;
  const [, sign, whole, rest = '', repeat = ''] = match as unknown as [
    string,
    string,
    string,
    string | undefined,
    string,
  ];
  const k = BigInt(rest.length);
  const m = BigInt(repeat.length);
  const head = ratio(BigInt(whole) * TEN ** k + BigInt(rest || '0'), TEN ** k);
  const tail = ratio(BigInt(repeat), TEN ** k * (TEN ** m - 1n));
  const value = ratio(head.n * tail.d + tail.n * head.d, head.d * tail.d);
  return sign === '-' ? ratio(-value.n, value.d) : value;
}
