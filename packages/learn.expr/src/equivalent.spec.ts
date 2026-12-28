import { describe, expect, it } from 'vitest';
import { equivalent, equivalentUpToConstant, samplePoints, variablesOf } from './equivalent.ts';
import type { Environment } from './evaluate.ts';
import { parse } from './parser.ts';

const valueAt = (p: Environment, name: string) => p[name];

type Expected = 'equal' | 'different' | 'cannot-decide';

// The pairs of Step 0 of docs/archive/2.1-math-trainer.md, written by hand.
const PAIRS: [string, string, Expected][] = [
  // numbers
  ['3/6', '1/2', 'equal'],
  ['0.5', '1/2', 'equal'],
  ['0.50', '1/2', 'equal'],
  ['0.1+0.2', '0.3', 'equal'],
  ['2/4', '1/2', 'equal'],
  ['1/3', '0.333', 'different'],
  ['1/3+1/6', '1/2', 'equal'],
  ['7/2', '3.5', 'equal'],
  ['-(-3)', '3', 'equal'],
  ['2^3', '8', 'equal'],
  ['2^-1', '1/2', 'equal'],
  ['sqrt(16)', '4', 'equal'],
  ['sqrt(2)^2', '2', 'equal'],
  ['sqrt(8)', '2 sqrt(2)', 'equal'],
  ['50%', '1/2', 'equal'],
  ['5!', '120', 'equal'],
  ['abs(-4)', '4', 'equal'],
  ['1/2+1/3', '5/6', 'equal'],
  ['1/2+1/3', '2/5', 'different'],
  ['3/4*2/5', '3/10', 'equal'],
  ['3/4*2/5', '6/20', 'equal'],
  ['6/8', '3/4', 'equal'],
  ['0/5', '0', 'equal'],
  ['10-3-2', '5', 'equal'],
  ['10-(3-2)', '9', 'equal'],
  ['10-(3-2)', '5', 'different'],
  ['2+3*4', '14', 'equal'],
  ['(2+3)*4', '14', 'different'],
  ['12/4/3', '1', 'equal'],
  ['12/(4/3)', '1', 'different'],
  ['0.1*3', '0.3', 'equal'],
  ['1/7', '0.142857', 'different'],
  ['22/7', 'pi', 'different'],
  ['100*1.1', '110', 'equal'],
  ['1/3*3', '1', 'equal'],
  // no value on both sides: nothing to compare
  ['1/0', '1', 'cannot-decide'],
  ['sqrt(-1)', '1', 'cannot-decide'],
  // letters
  ['x^2+1', '1+x^2', 'equal'],
  ['2(x+1)', '2x+2', 'equal'],
  ['(x+1)^2', 'x^2+2x+1', 'equal'],
  ['(x+1)^2', 'x^2+1', 'different'],
  ['(x-1)(x+1)', 'x^2-1', 'equal'],
  ['(x-1)(x+1)', 'x^2+1', 'different'],
  ['x(x+1)', 'x^2+x', 'equal'],
  ['x(x+1)', 'x+1', 'different'],
  ['2x+3x', '5x', 'equal'],
  ['2x+3x', '6x', 'different'],
  ['3x/2', '1.5x', 'equal'],
  ['3x/2', '3/(2x)', 'different'],
  ['1/2x', 'x/2', 'different'],
  ['1/2x', '1/(2x)', 'equal'],
  ['(1/2)x', 'x/2', 'equal'],
  ['x^2', 'x*x', 'equal'],
  ['x^2', '2x', 'different'],
  ['x^3', 'x^2*x', 'equal'],
  ['a+b', 'b+a', 'equal'],
  ['a-b', 'b-a', 'different'],
  ['a(b+c)', 'ab+ac', 'equal'],
  ['(a+b)^2', 'a^2+b^2', 'different'],
  ['(a+b)^2', 'a^2+2ab+b^2', 'equal'],
  ['(a-b)^2', 'a^2-2ab+b^2', 'equal'],
  ['sqrt(x^2)', 'x', 'different'],
  ['sqrt(x^2)', 'abs(x)', 'equal'],
  ['abs(x)', 'x', 'different'],
  ['2x+3', '2(x+1.5)', 'equal'],
  ['5-x', '-(x-5)', 'equal'],
  ['x-5', '5-x', 'different'],
  ['3(x-2)', '3x-6', 'equal'],
  ['3(x-2)', '3x-2', 'different'],
  ['x^2-5x+6', '(x-2)(x-3)', 'equal'],
  ['x^2-5x+6', '(x-2)(x+3)', 'different'],
  ['1/x+1/y', '(x+y)/(xy)', 'equal'],
  ['1/x+1/y', '2/(x+y)', 'different'],
  ['sin(x)^2+cos(x)^2', '1', 'equal'],
  ['sin(x)', 'cos(x)', 'different'],
  ['x*0', '0', 'equal'],
  ['x+x', '2x', 'equal'],
  ['x-x', '0', 'equal'],
  ['x/2+x/3', '5x/6', 'equal'],
  ['x/2+x/3', '2x/5', 'different'],
  ['3x', 'x*3', 'equal'],
  ['3x', 'x3', 'equal'],
  ['(x+1)(x+2)(x+3)', 'x^3+6x^2+11x+6', 'equal'],
  ['(x+1)(x+2)(x+3)', 'x^3+6x^2+11x+5', 'different'],
  // defined on different sets of points: equal where both are defined
  ['x/x', '1', 'equal'],
  ['(x^2-1)/(x-1)', 'x+1', 'equal'],
  ['x^0', '1', 'equal'],
  // defined on too few points to decide
  ['ln(x^2)', '2 ln(x)', 'cannot-decide'],
];

describe('equivalent', () => {
  it.each(PAIRS)('%s and %s: %s', (a, b, expected) => {
    expect(equivalent(parse(a), parse(b)).verdict).toBe(expected);
  });

  it('is symmetric', () => {
    for (const [a, b, expected] of PAIRS) {
      expect(equivalent(parse(b), parse(a)).verdict).toBe(expected);
    }
  });

  it('says where two formulas differ', () => {
    const result = equivalent(parse('x^2 - x'), parse('0'));
    expect(result.verdict).toBe('different');
    // Zero at 0 and 1 only, so the first points that tell them apart are -1 and 2.
    expect(result.verdict === 'different' && Object.keys(result.at)).toEqual(['x']);
  });

  it('reports the points it skipped when the domains differ', () => {
    const result = equivalent(parse('x/x'), parse('1'));
    expect(result).toMatchObject({ verdict: 'equal', domainsDiffer: true });
    expect(result.verdict === 'equal' && result.skipped).toBeGreaterThan(0);
    expect(equivalent(parse('x+1'), parse('1+x'))).toMatchObject({
      verdict: 'equal',
      compared: 12,
      skipped: 0,
      domainsDiffer: false,
    });
  });

  it('does not decide what it cannot evaluate', () => {
    expect(equivalent(parse('sum(i=1..3) i'), parse('6'))).toEqual({
      verdict: 'cannot-decide',
      why: 'unsupported',
      what: 'bigop',
    });
    expect(equivalent(parse('6'), parse('mat(1, 2; 3, 4)'))).toMatchObject({
      verdict: 'cannot-decide',
      why: 'unsupported',
      what: 'matrix',
    });
  });

  it('knows ln(x^2) and 2 ln(x) differ by their domains only', () => {
    expect(equivalent(parse('ln(x^2)'), parse('2 ln(x)'))).toEqual({
      verdict: 'cannot-decide',
      why: 'few-points',
    });
  });

  it('uses the number of points it is told to, and a tolerance for what is not exact', () => {
    const result = equivalent(parse('x'), parse('x'), { points: 7 });
    expect(result).toMatchObject({ verdict: 'equal', compared: 7 });
    expect(equivalent(parse('sqrt(2)'), parse('1.4142'), { tolerance: 1e-3 }).verdict).toBe(
      'equal',
    );
    expect(equivalent(parse('sqrt(2)'), parse('1.4142')).verdict).toBe('different');
  });
});

describe('equivalent on random polynomials', () => {
  // Two different polynomials of degree d agree at no more than d points: none of these pairs may pass.
  const next = (
    (state = 7) =>
    () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2 ** 32;
    }
  )();
  const write = (c: number[]) => c.map((k, i) => `(${k})${i ? `*x^${i}` : ''}`).join('+');

  it('never calls two different ones equal, with only four points', () => {
    let wrong = 0;
    for (let i = 0; i < 1000; i++) {
      const degree = 1 + Math.floor(next() * 3);
      const a = Array.from({ length: degree + 1 }, () => Math.floor(next() * 21) - 10);
      const b = [...a];
      const at = Math.floor(next() * (degree + 1));
      b[at] = (b[at] ?? 0) + 1 + Math.floor(next() * 3);
      if (equivalent(parse(write(a)), parse(write(b)), { points: 4 }).verdict === 'equal') wrong++;
    }
    expect(wrong).toBe(0);
  });
});

describe('variablesOf', () => {
  it('lists the letters once, in order', () => {
    expect(variablesOf(parse('y + x*x + f(z)'))).toEqual(['f', 'x', 'y', 'z']);
    expect(variablesOf(parse('2 + pi + sin(2)'))).toEqual([]);
  });
});

describe('samplePoints', () => {
  it('starts with the awkward points and is the same every time', () => {
    const points = samplePoints(['x'], 12);
    expect(points).toHaveLength(12);
    const show = (p: (typeof points)[number]) => {
      const v = valueAt(p, 'x');
      return v?.kind === 'rational' ? `${v.n}/${v.d}` : '?';
    };
    expect(points.slice(0, 5).map(show)).toEqual(['0/1', '1/1', '-1/1', '2/1', '1/2']);
    expect(samplePoints(['x'], 12)).toEqual(points);
  });

  it('gives different letters different values at a point', () => {
    const [first] = samplePoints(['x', 'y'], 12);
    expect(first && valueAt(first, 'x')).not.toEqual(first && valueAt(first, 'y'));
  });

  it('has one empty point when there are no letters', () => {
    expect(samplePoints([], 12)).toEqual([{}]);
  });
});

describe('equivalentUpToConstant', () => {
  const upTo = (a: string, b: string, constant?: string) =>
    equivalentUpToConstant(parse(a), parse(b), constant === undefined ? {} : { constant });

  it.each([
    ['the same formula', 'x^3/3', 'x^3/3'],
    ['an added number', 'x^3/3 + 7', 'x^3/3'],
    ['an added fraction', 'x^3/3 - 1/2', 'x^3/3'],
    ['the constant C', 'x^3/3 + C', 'x^3/3'],
    ['C on both sides', 'x^3/3 + C', 'x^3/3 + C'],
    ['another way to write it', '(x^3 + 3)/3', 'x^3/3'],
    ['two letters', 'x y + 2', 'x y'],
  ])('is equal for %s', (_what, a, b) => {
    expect(upTo(a, b).verdict).toBe('equal');
  });

  it.each([
    ['another term', 'x^3/3 + x', 'x^3/3'],
    ['another factor', '2 x^3/3', 'x^3/3'],
    ['a number that depends on the letter', 'x^3/3 + x/x - x', 'x^3/3'],
  ])('is different for %s', (_what, a, b) => {
    expect(upTo(a, b).verdict).toBe('different');
  });

  it('takes another letter as the constant', () => {
    expect(upTo('x^3/3 + K', 'x^3/3', 'K').verdict).toBe('equal');
    // `C` is then an ordinary letter, and the difference depends on it.
    expect(upTo('x^3/3 + C', 'x^3/3', 'K').verdict).toBe('different');
  });

  it('skips points where a formula has no value, and says so', () => {
    const result = upTo('1/x + 5', '1/x');
    expect(result).toMatchObject({ verdict: 'equal', domainsDiffer: false });
    expect(result.verdict === 'equal' && result.skipped).toBeGreaterThan(0);
  });

  it('cannot decide what it cannot evaluate', () => {
    expect(upTo('sum(i=1..3) i + x', 'x')).toMatchObject({
      verdict: 'cannot-decide',
      why: 'unsupported',
    });
    expect(upTo('x', 'sum(i=1..3) i + x')).toMatchObject({
      verdict: 'cannot-decide',
      why: 'unsupported',
    });
  });

  it('cannot decide with too few points', () => {
    expect(upTo('ln(x^2)', '2 ln(x)')).toMatchObject({
      verdict: 'cannot-decide',
      why: 'few-points',
    });
  });
});
