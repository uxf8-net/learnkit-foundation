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
