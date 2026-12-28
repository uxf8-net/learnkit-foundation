// Whether two formulas are the same function of their letters, decided by sampling.
//
// There is no computer algebra here. Both formulas are evaluated at a fixed, seeded set of points (a few
// awkward ones, then random rationals) and compared. A pair that differs anywhere is different; a pair that
// agrees at every point is taken as equal. Two different polynomials of degree d agree at no more than d
// points, so for school algebra that is a decision, not a hope (the prototype of Step 0 found no false
// "equal" in 12,000 random pairs, even with four points). Exact rationals are used wherever the formulas
// are rational, so there is no tolerance question for them.
//
// Points where a formula has no value are skipped (`x/x` equals `1`: they agree everywhere both are defined),
// and the result says so. Too few comparable points (fewer than half of them, at most 6) is `cannot-decide`:
// that is a problem of the exercise (`ln(x^2)` against `2 ln(x)` is defined for half the points only), never
// a wrong answer.

import type { MathNode } from './ast.ts';
import { type Environment, evaluate } from './evaluate.ts';
import { ratio, same, subtract, type Value } from './value.ts';

export interface EquivalenceOptions {
  /** How many points to try. Default 12. */
  points?: number;
  /** Relative tolerance for values that are not exact. Default 1e-9. */
  tolerance?: number;
}

export type Equivalence =
  | {
      verdict: 'equal';
      /** The points where both had a value, and they agreed. */
      compared: number;
      /** The points where at least one had no value. */
      skipped: number;
      /** True if some skipped point had a value on one side: the domains differ (`x/x` and `1`). */
      domainsDiffer: boolean;
    }
  | { verdict: 'different'; at: Environment }
  | {
      verdict: 'cannot-decide';
      /** `unsupported`: a part of a formula can't be evaluated (`what` says which). `few-points`: too few points had values. */
      why: 'unsupported' | 'few-points';
      what?: string;
    };

/** The letters that stand for numbers in a formula. */
export function variablesOf(node: MathNode): string[] {
  const found = new Set<string>();
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
    } else if (value !== null && typeof value === 'object') {
      const { type, name } = value as { type?: unknown; name?: unknown };
      if (type === 'variable' && typeof name === 'string') found.add(name);
      for (const child of Object.values(value)) walk(child);
    }
  };
  walk(node);
  return [...found].sort();
}

const SPECIAL: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 1],
  [-1, 1],
  [2, 1],
  [1, 2],
];

/** A small seeded generator (a linear congruential one): the same points on every run and machine. */
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** The points to try for these letters: 0, 1, -1, 2 and 1/2 first, then random fractions with denominators up to 7. */
export function samplePoints(names: readonly string[], count: number): Environment[] {
  if (names.length === 0) return [{}];
  const next = random(1);
  const points: Environment[] = [];
  for (let i = 0; i < count; i++) {
    const point: Record<string, Value> = {};
    names.forEach((name, index) => {
      if (i < SPECIAL.length) {
        const [n, d] = SPECIAL[(i + index) % SPECIAL.length] as readonly [number, number];
        point[name] = ratio(n, d);
      } else {
        point[name] = ratio(Math.floor(next() * 41) - 20, 1 + Math.floor(next() * 7));
      }
    });
    points.push(point);
  }
  return points;
}

function compare(
  a: MathNode,
  b: MathNode,
  options: EquivalenceOptions,
  /** The letter of a constant that is set to 0 and not sampled, and the sums of both are compared up to it. */
  constant?: string,
): Equivalence {
  const count = options.points ?? 12;
  const names = [...new Set([...variablesOf(a), ...variablesOf(b)])]
    .filter((name) => name !== constant)
    .sort();
  const points = samplePoints(names, count);
  const needed = Math.min(6, points.length);
  let compared = 0;
  let skipped = 0;
  let domainsDiffer = false;
  let offset: Value | undefined;

  for (const sample of points) {
    const point = constant === undefined ? sample : { ...sample, [constant]: ratio(0) };
    const left = evaluate(a, point);
    const right = evaluate(b, point);
    if (!left.ok && left.reason === 'unsupported') {
      return { verdict: 'cannot-decide', why: 'unsupported', what: left.what };
    }
    if (!right.ok && right.reason === 'unsupported') {
      return { verdict: 'cannot-decide', why: 'unsupported', what: right.what };
    }
    if (!left.ok || !right.ok) {
      skipped++;
      if (left.ok !== right.ok) domainsDiffer = true;
      continue;
    }
    compared++;
    if (constant === undefined) {
      if (!same(left.value, right.value, options.tolerance))
        return { verdict: 'different', at: point };
    } else {
      // Equal up to a constant: the difference is the same at every point.
      const difference = subtract(left.value, right.value);
      offset ??= difference;
      if (!same(difference, offset, options.tolerance)) return { verdict: 'different', at: point };
    }
  }
  if (compared < needed) return { verdict: 'cannot-decide', why: 'few-points' };
  return { verdict: 'equal', compared, skipped, domainsDiffer };
}

export function equivalent(
  a: MathNode,
  b: MathNode,
  options: EquivalenceOptions = {},
): Equivalence {
  return compare(a, b, options);
}

/**
 * Whether two formulas differ by a constant: the same function of their letters, up to an added number, as an
 * antiderivative is (`x^3/3` and `x^3/3 + 7`). A letter named `constant` (default `C`) is not sampled: it
 * stands for that number and is taken as 0, so `x^3/3 + C` matches `x^3/3`. The result is as for `equivalent`
 * (`equal` here means: the same up to a constant).
 */
export function equivalentUpToConstant(
  a: MathNode,
  b: MathNode,
  options: EquivalenceOptions & { constant?: string } = {},
): Equivalence {
  return compare(a, b, options, options.constant ?? 'C');
}
