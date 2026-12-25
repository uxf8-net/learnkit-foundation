import { describe, expect, it } from 'vitest';
import { type Environment, evaluate } from './evaluate.ts';
import { parse } from './parser.ts';
import { float, ratio, toNumber, type Value } from './value.ts';

const show = (v: Value) =>
  v.kind === 'rational' ? (v.d === 1n ? `${v.n}` : `${v.n}/${v.d}`) : `~${v.value}`;

/** The value of a formula as text, or `!reason what` when it has none. */
function run(text: string, env: Environment = {}): string {
  const result = evaluate(parse(text), env);
  return result.ok ? show(result.value) : `!${result.reason} ${result.what}`;
}

describe('evaluate: numbers and arithmetic', () => {
  it.each([
    ['0', '0'],
    ['12', '12'],
    ['0.5', '1/2'],
    ['0.50', '1/2'],
    ['0.1 + 0.2', '3/10'],
    ['3/6', '1/2'],
    ['1/3 + 1/3 + 1/3', '1'],
    ['1/2 + 1/3', '5/6'],
    ['3/4 * 2/5', '3/10'],
    ['3/4 · 2/5', '3/10'],
    ['3/4 × 2/5', '3/10'],
    ['12 ÷ 4', '3'],
    ['12 / 4 / 3', '1'],
    ['12 / (4/3)', '9'],
    ['10 - 3 - 2', '5'],
    ['10 - (3 - 2)', '9'],
    ['2 + 3 * 4', '14'],
    ['(2 + 3) * 4', '20'],
    ['-3', '-3'],
    ['-(-3)', '3'],
    ['+5', '5'],
    ['7 mod 3', '1'],
    ['(-7) mod 3', '2'],
    ['-7 mod 3', '-1'],
    ['2 3', '!unsupported'],
  ])('%s = %s', (text, expected) => {
    if (expected === '!unsupported') {
      // `2 3` is not a formula at all.
      expect(() => parse(text)).toThrow();
    } else {
      expect(run(text)).toBe(expected);
    }
  });

  it('keeps the exact form through percent, factorial and binomials', () => {
    expect(run('50%')).toBe('1/2');
    expect(run('5!')).toBe('120');
    expect(run('0!')).toBe('1');
    expect(run('binom(5, 2)')).toBe('10');
    expect(run('binom(5, 0)')).toBe('1');
    expect(run('binom(3, 5)')).toBe('0');
  });
});

describe('evaluate: powers and roots', () => {
  it.each([
    ['2^3', '8'],
    ['2^-1', '1/2'],
    ['(1/2)^2', '1/4'],
    ['sqrt(16)', '4'],
    ['sqrt(1/4)', '1/2'],
    ['root(3, 27)', '3'],
    ['root(3, -27)', '-3'],
    ['sqrt(8)^2', '~8.000000000000002'],
    ['4^(1/2)', '2'],
    ['abs(-4)', '4'],
    ['|-4|', '4'],
    ['|4|', '4'],
  ])('%s = %s', (text, expected) => {
    expect(run(text)).toBe(expected);
  });

  it('is floating point for what is irrational', () => {
    expect(run('sqrt(2)')).toBe(`~${Math.SQRT2}`);
    expect(run('pi')).toBe(`~${Math.PI}`);
    expect(run('2^0.5')).toBe(`~${Math.SQRT2}`);
    expect(run('90°')).toBe(`~${Math.PI / 2}`);
  });
});

describe('evaluate: functions', () => {
  it.each([
    ['sin(0)', 0],
    ['cos(0)', 1],
    ['sin(pi/2)', 1],
    ['tan(0)', 0],
    ['ln(1)', 0],
    ['lg(1000)', 3],
    ['log(100)', 2],
    ['log_2(8)', 3],
    ['exp(0)', 1],
    ['arctan(0)', 0],
    ['arcsin(1)', Math.PI / 2],
    ['arccos(1)', 0],
    ['sinh(0)', 0],
    ['cosh(0)', 1],
    ['tanh(0)', 0],
    ['sec(0)', 1],
    ['csc(pi/2)', 1],
    ['cot(pi/4)', 1],
    ['sin^2(pi/2)', 1],
    ['sin x', 0],
  ])('%s is about %s', (text, expected) => {
    const env = { x: ratio(0) };
    const result = evaluate(parse(text), env);
    expect(result.ok).toBe(true);
    expect(result.ok && toNumber(result.value)).toBeCloseTo(expected, 9);
  });

  it('does min, max, gcd and lcm', () => {
    expect(run('min(3, 1, 2)')).toBe('1');
    expect(run('max(1/2, 1/3)')).toBe('1/2');
    expect(run('gcd(12, 18)')).toBe('6');
    expect(run('gcd(12, 18, 8)')).toBe('2');
    expect(run('lcm(4, 6)')).toBe('12');
    expect(run('lcm(0, 6)')).toBe('0');
    expect(run('lcm(-4, 6)')).toBe('12');
  });

  it('knows where a function has no value', () => {
    expect(run('ln(0)')).toMatch(/^!undefined/);
    expect(run('ln(-1)')).toMatch(/^!undefined/);
    expect(run('arcsin(2)')).toMatch(/^!undefined/);
    expect(run('log_1(5)')).toMatch(/^!undefined/);
    expect(run('log_0(5)')).toMatch(/^!undefined/);
  });

  it('does not do what it does not know', () => {
    expect(run('sin')).toBe('!unsupported sin');
    expect(run('det(2)')).toBe('!unsupported det');
    expect(run('sin(1, 2)')).toBe('!unsupported sin');
    expect(run('gcd(1/2, 3)')).toBe('!unsupported gcd');
  });
});

describe('evaluate: letters', () => {
  const env: Environment = { x: ratio(3), y: ratio(1, 2) };

  it.each([
    ['x', '3'],
    ['2x', '6'],
    ['x^2 + 1', '10'],
    ['x y', '3/2'],
    ['x(x+1)', '12'],
    ['x/y', '6'],
    ['(x+1)^2', '16'],
    ['3x/2', '9/2'],
    ['1/2x', '1/6'],
    ['@a(x) + 1', '4'],
  ])('%s = %s at x = 3, y = 1/2', (text, expected) => {
    expect(run(text, env)).toBe(expected);
  });

  it('says which letter has no value', () => {
    const result = evaluate(parse('x + z'), env);
    expect(result).toEqual({
      ok: false,
      reason: 'unsupported',
      what: 'free-variable',
      variable: 'z',
    });
  });

  it('does not read f(x) as a function', () => {
    expect(run('f(x)', env)).toBe('!unsupported free-variable');
    expect(run('f(x)', { ...env, f: float(2) })).toBe('~6');
    expect(run('x(1, 2)', env)).toBe('!unsupported call');
  });
});

describe('evaluate: what has no value, and what is not done', () => {
  it.each([
    ['1/0'],
    ['0/0'],
    ['sqrt(-1)'],
    ['0^0'],
    ['0^-1'],
    ['(-8)^(1/3)'],
    ['5 mod 0'],
    ['(-1)!'],
    ['binom(-1, 2)'],
    ['1/(1-1)'],
  ])('%s is undefined', (text) => {
    expect(run(text)).toMatch(/^!undefined/);
  });

  it.each([
    ['sum(i=1..3) i', 'bigop'],
    ['int(0..1) x dx', 'bigop'],
    ['lim(x->0) x', 'limit'],
    ['mat(1, 2; 3, 4)', 'matrix'],
    ['vec(v)', 'vector'],
    ['x = 3', 'relation'],
    ['1, 2', 'list'],
    ['inf', 'constant'],
    ['alpha', 'greek'],
    ['a_1', 'script'],
    ["2'", 'postfix'],
    ['100 mod 7!', null],
    ['2 +- 1', 'binary'],
    ['+-2', 'unary'],
    ['400! + 1', null],
    ['401!', 'postfix'],
    ['binom(401, 2)', 'binom'],
    ['root(1, 5)', 'sqrt'],
    ['root(100, 5)', 'sqrt'],
    ['root(1/2, 5)', 'root'],
    ['2.5 mod 2', 'mod'],
  ])('%s is not evaluated', (text, what) => {
    const result = evaluate(parse(text));
    if (what === null) return; // evaluated or not, as long as it does not throw
    expect(result.ok).toBe(false);
    expect(!result.ok && result.reason).toBe('unsupported');
    expect(!result.ok && result.what).toBe(what);
  });

  it('refuses numbers that grow beyond reason', () => {
    expect(run('((9^64)^64)^64')).toBe('!unsupported too large');
  });
});
