// The form of an answer, judged on the tree the learner wrote. "Equal" is not always enough: `2/4` equals
// `1/2` but is not in lowest terms, and `2(x+1)` equals `2x+2` but is not expanded.

import type { MathNode } from './ast.ts';
import { gcd } from './value.ts';

/** The node inside any brackets and marks around it. */
const strip = (node: MathNode): MathNode =>
  node.type === 'group' ? strip(node.content) : node.type === 'mark' ? strip(node.content) : node;

/** The node without the `+` and `-` signs in front of it. */
const unsigned = (node: MathNode): MathNode => {
  const n = strip(node);
  return n.type === 'unary' && (n.op === '-' || n.op === '+') ? unsigned(n.operand) : n;
};

const isWhole = (node: MathNode): node is Extract<MathNode, { type: 'number' }> =>
  node.type === 'number' && !node.value.includes('.');

/** A whole number, with or without a sign: `7`, `-3`. */
export function isInteger(node: MathNode): boolean {
  return isWhole(unsigned(node));
}

/** One number, with or without a decimal point and a sign: `0.5`, `-12`. */
export function isDecimal(node: MathNode): boolean {
  return unsigned(node).type === 'number';
}

/**
 * A fraction of two whole numbers that cannot be reduced, or a whole number: `-3/4`, `5`. The denominator is
 * a plain positive number other than 1; `1/-2` and `4/2` are not in lowest terms.
 */
export function isLowestTerms(node: MathNode): boolean {
  const n = unsigned(node);
  if (isWhole(n)) return true;
  if (n.type !== 'fraction') return false;
  const top = unsigned(n.numerator);
  const bottom = strip(n.denominator);
  if (!isWhole(top) || !isWhole(bottom)) return false;
  const d = BigInt(bottom.value);
  return d > 1n && gcd(BigInt(top.value), d) === 1n;
}

/** A fraction of two whole numbers that could be reduced: the value may be right, the form is not. */
export function isReducible(node: MathNode): boolean {
  const n = unsigned(node);
  if (n.type !== 'fraction') return false;
  const top = unsigned(n.numerator);
  const bottom = strip(n.denominator);
  if (!isWhole(top) || !isWhole(bottom)) return false;
  const d = BigInt(bottom.value);
  return d === 1n || (d > 1n && gcd(BigInt(top.value), d) > 1n);
}

const isSum = (node: MathNode): boolean => {
  const n = strip(node);
  return n.type === 'binary' && (n.op === '+' || n.op === '-');
};

/**
 * No bracket is left to multiply out: no product with a sum in it (`2(x+1)`, `x(x+1)`, `(x+1)(x+2)`), no sum to a
 * power other than 0 or 1, no sign or minus in front of a bracketed sum (`-(x+1)`, `a-(b+c)`). A sum above or
 * below a fraction bar is fine. (Whether the like terms are collected is not looked at: `x+x` passes.)
 */
export function isExpanded(node: MathNode): boolean {
  const walk = (n: MathNode): boolean => {
    switch (n.type) {
      case 'product':
        if (n.factors.some(isSum)) return false;
        return n.factors.every((f) => walk(f));
      case 'binary':
        if ((n.op === '·' || n.op === '×') && (isSum(n.left) || isSum(n.right))) return false;
        if (n.op === '-' && isSum(n.right)) return false;
        return walk(n.left) && walk(n.right);
      case 'unary':
        return !isSum(n.operand) && walk(n.operand);
      case 'script': {
        const exponent = n.sup ? strip(n.sup) : undefined;
        const trivial =
          exponent?.type === 'number' && (exponent.value === '0' || exponent.value === '1');
        if (isSum(n.base) && n.sup && !trivial) return false;
        return walk(n.base) && (n.sup ? walk(n.sup) : true);
      }
      case 'call':
        // `x(x+1)` is a call to the parser and a product to the evaluator, and to the learner.
        if (n.callee.type === 'variable' && n.args.some(isSum)) return false;
        return n.args.every((a) => walk(a));
      case 'group':
      case 'mark':
        return walk(n.content);
      case 'fraction':
        return walk(n.numerator) && walk(n.denominator);
      default:
        return true;
    }
  };
  return walk(node);
}

// ---------------------------------------------------------------------------------------------------------------
// Prime factors, factored form, collected terms and vertex form.

/** The factors of a product written with `·`, `×` or by writing them next to each other: `2·2·3` has three. */
function factorsOf(node: MathNode): MathNode[] {
  if (node.type === 'product') return node.factors.flatMap((f) => factorsOf(f));
  if (node.type === 'binary' && (node.op === '·' || node.op === '×')) {
    return [...factorsOf(node.left), ...factorsOf(node.right)];
  }
  return [node];
}

const isPrime = (n: number): boolean => {
  if (!Number.isSafeInteger(n) || n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return false;
  return true;
};

const wholeValue = (node: MathNode): number | undefined => {
  const n = strip(node);
  return isWhole(n) ? Number(n.value) : undefined;
};

/**
 * A product of primes, each possibly with a whole exponent of 2 or more: `2·2·3`, `2^2·3`, `2^3 5`, `7`. A
 * composite factor (`4·3`), a 1, a sign or a calculation in a factor is not a prime factorisation.
 */
export function isPrimeFactorisation(node: MathNode): boolean {
  return factorsOf(strip(node)).every((member) => {
    const factor = strip(member);
    if (factor.type === 'script' && factor.sup && !factor.sub) {
      const exponent = wholeValue(factor.sup);
      const base = wholeValue(factor.base);
      return exponent !== undefined && exponent >= 2 && base !== undefined && isPrime(base);
    }
    const value = wholeValue(factor);
    return value !== undefined && isPrime(value);
  });
}

/**
 * Written as a product: at least one bracketed sum is a factor, alone or with a power of 2 or more
 * (`x(x+1)`, `2(x+1)`, `(x+1)(x-2)`, `(x+1)^2`), and the whole is not a sum. A bracket in a factor is not
 * looked into: `(x^2-1)(x+1)` passes, though the first factor could be factored further.
 */
export function isFactored(node: MathNode): boolean {
  const n = unsigned(node);
  if (isSum(n)) return false;
  return factorsOf(n).some((factor) => {
    if (factor.type === 'call') return factor.callee.type === 'variable' && factor.args.some(isSum);
    if (factor.type === 'group' || factor.type === 'mark') return isSum(factor);
    if (factor.type === 'script' && factor.sup && !factor.sub && factor.base.type === 'group') {
      const exponent = wholeValue(factor.sup);
      return isSum(factor.base) && exponent !== undefined && exponent >= 2;
    }
    return false;
  });
}

/** The letters with their exponents in a term made of numbers and letters, or `undefined` if it has anything else. */
function monomial(node: MathNode): Map<string, number> | undefined {
  const n = strip(node);
  switch (n.type) {
    case 'number':
      return new Map();
    case 'variable':
      return new Map([[n.name, 1]]);
    case 'unary':
      return monomial(n.operand);
    case 'script': {
      const exponent = n.sup ? wholeValue(n.sup) : 1;
      if (n.sub || exponent === undefined) return undefined;
      const base = strip(n.base);
      if (base.type === 'variable') return new Map([[base.name, exponent]]);
      return base.type === 'number' ? new Map() : undefined;
    }
    case 'fraction': {
      const top = monomial(n.numerator);
      const bottom = monomial(n.denominator);
      return top && bottom?.size === 0 ? top : undefined;
    }
    case 'product':
    case 'binary': {
      if (n.type === 'binary' && n.op !== '·' && n.op !== '×') return undefined;
      const parts = factorsOf(n).map((f) => monomial(f));
      const powers = new Map<string, number>();
      for (const part of parts) {
        if (!part) return undefined;
        for (const [name, exponent] of part) powers.set(name, (powers.get(name) ?? 0) + exponent);
      }
      return powers;
    }
    default:
      return undefined;
  }
}

/** The terms of a sum, with the signs taken off: `a - b + c` has three. */
function termsOf(node: MathNode): MathNode[] {
  const n = strip(node);
  if (n.type === 'binary' && (n.op === '+' || n.op === '-')) {
    return [...termsOf(n.left), ...termsOf(n.right)];
  }
  return [n];
}

const keyOf = (powers: Map<string, number>): string =>
  [...powers]
    .filter(([, exponent]) => exponent !== 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, exponent]) => `${name}^${exponent}`)
    .join(' ');

/**
 * A sum of terms made of a number and letters with whole exponents, no two of the same kind: `x^2 - 3x + 2`
 * passes, `x^2 + x^2` and `3 + 4` do not (like terms are not collected), and neither does a bracket. Together with
 * `isExpanded` this is the standard (general) form of a polynomial. The order of the terms is not looked at.
 */
export function isCollected(node: MathNode): boolean {
  const seen = new Set<string>();
  for (const term of termsOf(node)) {
    const powers = monomial(term);
    if (!powers) return false;
    const key = keyOf(powers);
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

const hasLetters = (value: unknown): boolean => {
  if (Array.isArray(value)) return value.some(hasLetters);
  if (value === null || typeof value !== 'object') return false;
  const { type } = value as { type?: unknown };
  return type === 'variable' || type === 'greek' || Object.values(value).some(hasLetters);
};

/** The letter of `x`, `x + 3`, `x - 3` or `3 + x` (with brackets around it), or `undefined`. */
function shiftedLetter(node: MathNode): string | undefined {
  const n = strip(node);
  if (n.type === 'variable') return n.name;
  if (n.type !== 'binary' || (n.op !== '+' && n.op !== '-')) return undefined;
  const [left, right] = [strip(n.left), strip(n.right)];
  if (left.type === 'variable' && !hasLetters(right)) return left.name;
  return right.type === 'variable' && !hasLetters(left) && n.op === '+' ? right.name : undefined;
}

/** The letter of `a(x-d)^2`, where `a` is a number: a squared shifted letter, times numbers. */
function squareTerm(node: MathNode): string | undefined {
  const n = strip(node);
  if (n.type === 'fraction') return hasLetters(n.denominator) ? undefined : squareTerm(n.numerator);
  if (n.type === 'unary') return squareTerm(n.operand);
  const parts = factorsOf(n);
  const squares = parts.filter((p) => hasLetters(p));
  if (squares.length !== 1) return undefined;
  const [square] = squares as [MathNode];
  if (square.type !== 'script' || square.sub || !square.sup) return undefined;
  return wholeValue(square.sup) === 2 ? shiftedLetter(square.base) : undefined;
}

/**
 * The vertex form of a quadratic term, `a(x-d)^2 + e`: a number times the square of a letter shifted by a number,
 * plus a number (`e` may be missing). `-2(x+1)^2 - 3`, `(x-4)^2` and `1/2 (x-1)^2 + 3` pass; `x^2 + 2x` does not.
 */
export function isVertexForm(node: MathNode): boolean {
  const terms = termsOf(node);
  if (terms.length > 2) return false;
  const squares = terms.filter((t) => hasLetters(t));
  if (squares.length !== 1) return false;
  return squareTerm(squares[0] as MathNode) !== undefined;
}
