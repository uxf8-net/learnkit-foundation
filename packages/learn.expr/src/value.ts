// Numbers for the evaluator: exact rationals while the arithmetic allows it, floating point when it does not.
//
// `3/6 = 1/2` and `0.1 + 0.2 = 0.3` are true here, not "close": whole numbers, decimals and fractions are
// `BigInt` fractions in lowest terms. A value turns into a float only when an operation forces it
// (`sqrt(2)`, `sin`, a power with a fractional exponent), and from then on it is compared with a tolerance.

/** A fraction `n/d` in lowest terms with `d > 0`. */
export interface Rational {
  kind: 'rational';
  n: bigint;
  d: bigint;
}

/** A number that has no exact form. Always finite. */
export interface Float {
  kind: 'float';
  value: number;
}

export type Value = Rational | Float;

/** Why a computation has no value: it is undefined (`1/0`), or the evaluator does not do that. */
export class Undefined extends Error {}
export class Unsupported extends Error {
  constructor(
    message: string,
    /** What was not supported: a node type, or `free-variable`. */
    readonly what: string = message,
  ) {
    super(message);
  }
}

/** Beyond this many bits a numerator or denominator is refused: no answer in school math needs more. */
const MAX_BITS = 2048;

const abs = (a: bigint): bigint => (a < 0n ? -a : a);

export function gcd(a: bigint, b: bigint): bigint {
  let x = abs(a);
  let y = abs(b);
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

const bitLength = (a: bigint): number => abs(a).toString(16).length * 4;

/** The fraction `n/d` in lowest terms. */
export function ratio(n: bigint | number, d: bigint | number = 1n): Rational {
  let num = BigInt(n);
  let den = BigInt(d);
  if (den === 0n) throw new Undefined('division by zero');
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den) || 1n;
  if (bitLength(num) > MAX_BITS || bitLength(den) > MAX_BITS) throw new Unsupported('too large');
  return { kind: 'rational', n: num / g, d: den / g };
}

/** A decimal as written: `12`, `0.50`. */
export function fromDecimal(text: string): Rational {
  const [whole = '0', fraction = ''] = text.split('.');
  return ratio(BigInt(whole + fraction), 10n ** BigInt(fraction.length));
}

export function float(value: number): Float {
  if (!Number.isFinite(value)) throw new Undefined('not a finite number');
  return { kind: 'float', value };
}

export const isRational = (v: Value): v is Rational => v.kind === 'rational';
/** A whole number, held exactly. */
export const isInteger = (v: Value): boolean => v.kind === 'rational' && v.d === 1n;

export function toNumber(v: Value): number {
  return v.kind === 'rational' ? Number(v.n) / Number(v.d) : v.value;
}

export function add(a: Value, b: Value): Value {
  return isRational(a) && isRational(b)
    ? ratio(a.n * b.d + b.n * a.d, a.d * b.d)
    : float(toNumber(a) + toNumber(b));
}

export function negate(a: Value): Value {
  return isRational(a) ? ratio(-a.n, a.d) : float(-a.value);
}

export function subtract(a: Value, b: Value): Value {
  return add(a, negate(b));
}

export function multiply(a: Value, b: Value): Value {
  return isRational(a) && isRational(b)
    ? ratio(a.n * b.n, a.d * b.d)
    : float(toNumber(a) * toNumber(b));
}

export function divide(a: Value, b: Value): Value {
  if (toNumber(b) === 0) throw new Undefined('division by zero');
  return isRational(a) && isRational(b)
    ? ratio(a.n * b.d, a.d * b.n)
    : float(toNumber(a) / toNumber(b));
}

/** The largest `r` with `r^k <= n`, for `n >= 0`. */
function integerRoot(n: bigint, k: bigint): bigint {
  if (n < 2n) return n;
  let low = 0n;
  let high = 1n << BigInt(Math.ceil(bitLength(n) / Number(k)) + 1);
  while (low < high) {
    const mid = (low + high + 1n) >> 1n;
    if (mid ** k <= n) low = mid;
    else high = mid - 1n;
  }
  return low;
}

/** The exact `k`-th root of a rational, if it has one. */
function exactRoot(a: Rational, k: bigint): Rational | undefined {
  const n = integerRoot(abs(a.n), k);
  const d = integerRoot(a.d, k);
  if (n ** k !== abs(a.n) || d ** k !== a.d) return undefined;
  return ratio(a.n < 0n ? -n : n, d);
}

const MAX_EXPONENT = 64n;

/** `a` to the power `b`: exact for whole exponents (up to 64), else floating point. */
export function power(a: Value, b: Value): Value {
  const base = toNumber(a);
  if (isRational(b) && b.d === 1n && isRational(a) && abs(b.n) <= MAX_EXPONENT) {
    if (a.n === 0n && b.n <= 0n) throw new Undefined('zero to a power that is not positive');
    const e = abs(b.n);
    const p = ratio(a.n ** e, a.d ** e);
    return b.n < 0n ? divide(ratio(1n), p) : p;
  }
  if (isRational(b) && b.d !== 1n && isRational(a) && b.d <= 12n && base >= 0) {
    const root = exactRoot(a, b.d);
    if (root) return power(root, ratio(b.n));
  }
  const exponent = toNumber(b);
  if (base === 0 && exponent <= 0) throw new Undefined('zero to a power that is not positive');
  if (base < 0 && !Number.isInteger(exponent))
    throw new Undefined('negative base, fractional exponent');
  return float(base ** exponent);
}

/** The `k`-th root (`k` a whole number >= 2), exact when it can be. Even roots of negatives are undefined. */
export function root(a: Value, k: bigint): Value {
  if (toNumber(a) < 0 && k % 2n === 0n) throw new Undefined('even root of a negative number');
  if (isRational(a) && k <= 12n) {
    const exact = exactRoot(a, k);
    if (exact) return exact;
  }
  const x = toNumber(a);
  return float(x < 0 ? -((-x) ** (1 / Number(k))) : x ** (1 / Number(k)));
}

/** Whether two values are equal: exactly for two rationals, else within a relative `tolerance`. */
export function same(a: Value, b: Value, tolerance = 1e-9): boolean {
  if (isRational(a) && isRational(b)) return a.n === b.n && a.d === b.d;
  const x = toNumber(a);
  const y = toNumber(b);
  return Math.abs(x - y) <= tolerance * Math.max(1, Math.abs(x), Math.abs(y));
}

/**
 * A value as text in the syntax of `lk-math`: `7`, `-3`, `3/4`, `-1/2`. A float is written as JavaScript writes
 * it (`1.4142135623730951`), which the parser reads back, except for very large and very small numbers
 * (`1e-7`), which it does not.
 */
export function formatValue(v: Value): string {
  if (v.kind === 'float') return String(v.value);
  return v.d === 1n ? String(v.n) : `${v.n}/${v.d}`;
}
