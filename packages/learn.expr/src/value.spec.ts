import { describe, expect, it } from 'vitest';
import {
  add,
  divide,
  float,
  formatValue,
  fromDecimal,
  isInteger,
  multiply,
  negate,
  power,
  ratio,
  root,
  same,
  subtract,
  toNumber,
  Undefined,
  Unsupported,
  type Value,
} from './value.ts';

const show = (v: Value) => (v.kind === 'rational' ? `${v.n}/${v.d}` : `~${v.value}`);

describe('ratio', () => {
  it.each([
    [6, 8, '3/4'],
    [-6, 8, '-3/4'],
    [6, -8, '-3/4'],
    [0, 5, '0/1'],
    [7, 1, '7/1'],
  ])('%i/%i is %s', (n, d, expected) => {
    expect(show(ratio(n, d))).toBe(expected);
  });

  it('refuses a zero denominator', () => {
    expect(() => ratio(1, 0)).toThrow(Undefined);
  });

  it('refuses numbers with more than 2048 bits', () => {
    expect(() => ratio(10n ** 700n)).toThrow(Unsupported);
    expect(() => ratio(1n, 10n ** 700n)).toThrow(Unsupported);
  });
});

describe('fromDecimal', () => {
  it.each([
    ['12', '12/1'],
    ['0.5', '1/2'],
    ['0.50', '1/2'],
    ['3.14', '157/50'],
    ['0.001', '1/1000'],
  ])('reads %s as %s', (text, expected) => {
    expect(show(fromDecimal(text))).toBe(expected);
  });
});

describe('arithmetic', () => {
  it('is exact for rationals', () => {
    expect(show(add(fromDecimal('0.1'), fromDecimal('0.2')))).toBe('3/10');
    expect(show(subtract(ratio(1, 2), ratio(1, 3)))).toBe('1/6');
    expect(show(multiply(ratio(3, 4), ratio(2, 5)))).toBe('3/10');
    expect(show(divide(ratio(1, 2), ratio(1, 4)))).toBe('2/1');
    expect(show(negate(ratio(1, 2)))).toBe('-1/2');
  });

  it('is floating point as soon as one side is', () => {
    expect(show(add(ratio(1, 2), float(0.25)))).toBe('~0.75');
    expect(show(subtract(float(1), ratio(1, 2)))).toBe('~0.5');
    expect(show(multiply(float(2), ratio(3)))).toBe('~6');
    expect(show(divide(float(1), ratio(4)))).toBe('~0.25');
    expect(show(negate(float(1.5)))).toBe('~-1.5');
  });

  it('refuses to divide by zero, exactly or not', () => {
    expect(() => divide(ratio(1), ratio(0))).toThrow(Undefined);
    expect(() => divide(float(1), float(0))).toThrow(Undefined);
  });

  it('refuses a float that is not a number', () => {
    expect(() => float(Number.NaN)).toThrow(Undefined);
    expect(() => float(Number.POSITIVE_INFINITY)).toThrow(Undefined);
  });
});

describe('power', () => {
  it.each([
    [2, 3, '8/1'],
    [2, -1, '1/2'],
    [0, 3, '0/1'],
    [5, 0, '1/1'],
    [-2, 3, '-8/1'],
    [-2, 2, '4/1'],
  ])('%i to the %i is %s', (a, b, expected) => {
    expect(show(power(ratio(a), ratio(b)))).toBe(expected);
  });

  it('raises a fraction exactly', () => {
    expect(show(power(ratio(2, 3), ratio(2)))).toBe('4/9');
    expect(show(power(ratio(2, 3), ratio(-2)))).toBe('9/4');
  });

  it('takes an exact root when there is one', () => {
    expect(show(power(ratio(4), ratio(1, 2)))).toBe('2/1');
    expect(show(power(ratio(8), ratio(2, 3)))).toBe('4/1');
    expect(show(power(ratio(1, 4), ratio(1, 2)))).toBe('1/2');
  });

  it('falls back to floating point otherwise', () => {
    expect(toNumber(power(ratio(2), ratio(1, 2)))).toBeCloseTo(Math.SQRT2, 12);
    expect(toNumber(power(ratio(2), float(0.5)))).toBeCloseTo(Math.SQRT2, 12);
    expect(toNumber(power(ratio(2), ratio(100)))).toBeCloseTo(2 ** 100, -10);
    expect(toNumber(power(ratio(2), ratio(1, 13)))).toBeCloseTo(2 ** (1 / 13), 12);
  });

  it('is undefined for zero to a power that is not positive, and a negative base to a fraction', () => {
    expect(() => power(ratio(0), ratio(0))).toThrow(Undefined);
    expect(() => power(ratio(0), ratio(-1))).toThrow(Undefined);
    expect(() => power(ratio(0), float(-0.5))).toThrow(Undefined);
    expect(() => power(ratio(-4), ratio(1, 2))).toThrow(Undefined);
  });
});

describe('root', () => {
  it.each([
    [16, 2, '4/1'],
    [27, 3, '3/1'],
    [-27, 3, '-3/1'],
    [0, 2, '0/1'],
    [1, 5, '1/1'],
  ])('the root of %i with index %i is %s', (a, k, expected) => {
    expect(show(root(ratio(a), BigInt(k)))).toBe(expected);
  });

  it('is a float when it is not exact', () => {
    expect(toNumber(root(ratio(2), 2n))).toBeCloseTo(Math.SQRT2, 12);
    expect(toNumber(root(ratio(-2), 3n))).toBeCloseTo(-(2 ** (1 / 3)), 12);
    expect(toNumber(root(float(9), 2n))).toBe(3);
    expect(toNumber(root(ratio(2), 20n))).toBeCloseTo(2 ** (1 / 20), 12);
  });

  it('is undefined for an even root of a negative number', () => {
    expect(() => root(ratio(-1), 2n)).toThrow(Undefined);
    expect(() => root(ratio(-16), 4n)).toThrow(Undefined);
  });
});

describe('same', () => {
  it('compares rationals exactly', () => {
    expect(same(ratio(1, 2), ratio(2, 4))).toBe(true);
    expect(same(ratio(1, 3), fromDecimal('0.333'))).toBe(false);
  });

  it('compares the rest within a relative tolerance', () => {
    expect(same(float(Math.SQRT2 ** 2), ratio(2))).toBe(true);
    expect(same(float(1e12 + 1), float(1e12))).toBe(true);
    expect(same(float(1.001), ratio(1))).toBe(false);
    expect(same(float(1.001), ratio(1), 0.01)).toBe(true);
  });
});

describe('isInteger', () => {
  it('is true for a whole rational only', () => {
    expect(isInteger(ratio(4, 2))).toBe(true);
    expect(isInteger(ratio(1, 2))).toBe(false);
    expect(isInteger(float(2))).toBe(false);
  });
});

describe('formatValue', () => {
  it.each([
    [7, 1, '7'],
    [-3, 1, '-3'],
    [0, 1, '0'],
    [3, 4, '3/4'],
    [-1, 2, '-1/2'],
  ])('writes %i/%i as %s', (n, d, expected) => {
    expect(formatValue(ratio(n, d))).toBe(expected);
  });

  it('writes a float the way JavaScript does', () => {
    expect(formatValue(float(1.5))).toBe('1.5');
  });
});
