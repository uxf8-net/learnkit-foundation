// The value of a formula, for checking answers.
//
// Exact where possible (see value.ts), floating point where not. What it does not do is reported, never
// guessed: a sum, a limit, an integral, a matrix or a vector is `unsupported`, and so is a letter that has
// no value in `env`. Division by zero, an even root of a negative number or `0^0` make a formula
// `undefined`; an answer that is undefined is never right.
//
// A letter in front of brackets, `x(x+1)`, is a product here, as it is meant in school math: the parser reads
// it as a call only because it cannot know. A letter with no value in `env` makes `f(x)` unsupported.

import type { MathNode } from './ast.ts';
import {
  add,
  divide,
  float,
  fromDecimal,
  gcd,
  multiply,
  negate,
  power,
  ratio,
  root,
  subtract,
  toNumber,
  Undefined,
  Unsupported,
  type Value,
} from './value.ts';

/** The values of the letters in a formula. */
export type Environment = Readonly<Record<string, Value>>;

export type EvalResult =
  | { ok: true; value: Value }
  | {
      ok: false;
      /** `undefined`: the formula has no value (`1/0`). `unsupported`: this evaluator does not do it. */
      reason: 'undefined' | 'unsupported';
      /** What failed: for `unsupported`, a node type, a function name or `free-variable`. */
      what: string;
      /** A letter without a value, for `free-variable`. */
      variable?: string;
    };

const FACTORIAL_LIMIT = 400n;

const FUNCTIONS_OF_ONE: Readonly<Record<string, (x: number) => number>> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  cot: (x) => 1 / Math.tan(x),
  sec: (x) => 1 / Math.cos(x),
  csc: (x) => 1 / Math.sin(x),
  arcsin: Math.asin,
  arccos: Math.acos,
  arctan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  ln: Math.log,
  lg: Math.log10,
  exp: Math.exp,
};

class FreeVariable extends Unsupported {
  constructor(readonly variable: string) {
    super(`no value for ${variable}`, 'free-variable');
  }
}

function integerOf(v: Value, what: string): bigint {
  if (v.kind !== 'rational' || v.d !== 1n)
    throw new Unsupported(`${what} needs whole numbers`, what);
  return v.n;
}

function callFunction(node: Extract<MathNode, { type: 'function' }>, env: Environment): Value {
  const { name } = node;
  if (node.args.length === 0) throw new Unsupported(`${name} without an argument`, name);
  const args = node.args.map((a) => run(a, env));
  const first = args[0] as Value;

  if (name === 'min' || name === 'max') {
    return args.reduce((best, v) =>
      (name === 'min' ? toNumber(v) < toNumber(best) : toNumber(v) > toNumber(best)) ? v : best,
    );
  }
  if (name === 'gcd' || name === 'lcm') {
    const whole = args.map((a) => integerOf(a, name));
    const combine = (a: bigint, b: bigint): bigint => {
      const g = gcd(a, b);
      if (name === 'gcd') return g;
      const lcm = g === 0n ? 0n : (a * b) / g;
      return lcm < 0n ? -lcm : lcm;
    };
    return ratio(whole.reduce(combine));
  }
  if (args.length !== 1) throw new Unsupported(`${name} with ${args.length} arguments`, name);

  let result: number;
  const plain = FUNCTIONS_OF_ONE[name];
  if (plain) {
    result = plain(toNumber(first));
  } else if (name === 'log') {
    const base = node.sub ? toNumber(run(node.sub, env)) : 10;
    if (base <= 0 || base === 1) throw new Undefined('logarithm to this base');
    result = Math.log(toNumber(first)) / Math.log(base);
  } else {
    throw new Unsupported(`the function ${name}`, name);
  }
  if (node.sup) result **= toNumber(run(node.sup, env));
  return float(result);
}

function run(node: MathNode, env: Environment): Value {
  switch (node.type) {
    case 'number':
      return fromDecimal(node.value);
    case 'variable': {
      const value = env[node.name];
      if (value === undefined) throw new FreeVariable(node.name);
      return value;
    }
    case 'greek':
      if (node.name === 'pi') return float(Math.PI);
      throw new Unsupported(`the letter ${node.name}`, 'greek');
    case 'unary':
      if (node.op === '-') return negate(run(node.operand, env));
      if (node.op === '+') return run(node.operand, env);
      throw new Unsupported('a sign with two values', 'unary');
    case 'binary': {
      const left = run(node.left, env);
      const right = run(node.right, env);
      switch (node.op) {
        case '+':
          return add(left, right);
        case '-':
          return subtract(left, right);
        case '·':
        case '×':
          return multiply(left, right);
        case '÷':
          return divide(left, right);
        case 'mod': {
          const a = integerOf(left, 'mod');
          const b = integerOf(right, 'mod');
          if (b === 0n) throw new Undefined('mod zero');
          return ratio(((a % b) + b) % b);
        }
        default:
          throw new Unsupported('a sign with two values', 'binary');
      }
    }
    case 'product':
      return node.factors.map((f) => run(f, env)).reduce(multiply);
    case 'fraction':
      return divide(run(node.numerator, env), run(node.denominator, env));
    case 'script':
      if (node.sub) throw new Unsupported('a subscript', 'script');
      return node.sup ? power(run(node.base, env), run(node.sup, env)) : run(node.base, env);
    case 'sqrt': {
      const radicand = run(node.radicand, env);
      if (!node.index) return root(radicand, 2n);
      const index = integerOf(run(node.index, env), 'root');
      if (index < 2n || index > 64n) throw new Unsupported('this root index', 'sqrt');
      return root(radicand, index);
    }
    case 'abs': {
      const v = run(node.operand, env);
      return toNumber(v) < 0 ? negate(v) : v;
    }
    case 'group':
      return run(node.content, env);
    case 'mark':
      return run(node.content, env);
    case 'call': {
      const callee = node.callee;
      if (callee.type === 'variable' && node.args.length === 1) {
        return multiply(run(callee, env), run(node.args[0] as MathNode, env));
      }
      throw new Unsupported('a call', 'call');
    }
    case 'function':
      return callFunction(node, env);
    case 'postfix': {
      const v = run(node.operand, env);
      if (node.op === '%') return divide(v, ratio(100n));
      if (node.op === '°') return float((toNumber(v) * Math.PI) / 180);
      if (node.op === '!') {
        const n = integerOf(v, 'factorial');
        if (n < 0n) throw new Undefined('factorial of a negative number');
        if (n > FACTORIAL_LIMIT) throw new Unsupported('a factorial this large', 'postfix');
        let product = 1n;
        for (let i = 2n; i <= n; i++) product *= i;
        return ratio(product);
      }
      throw new Unsupported('a prime', 'postfix');
    }
    case 'binom': {
      const n = integerOf(run(node.top, env), 'binom');
      const k = integerOf(run(node.bottom, env), 'binom');
      if (n < 0n || k < 0n) throw new Undefined('binomial coefficient of a negative number');
      if (n > FACTORIAL_LIMIT) throw new Unsupported('a binomial coefficient this large', 'binom');
      if (k > n) return ratio(0n);
      let result = 1n;
      for (let i = 1n; i <= k; i++) result = (result * (n - k + i)) / i;
      return ratio(result);
    }
    default:
      // constant (inf), relation, list, bigop, limit, vector, matrix
      throw new Unsupported(`a ${node.type}`, node.type);
  }
}

/** The value of a formula, or why it has none. Never throws. */
export function evaluate(node: MathNode, env: Environment = {}): EvalResult {
  try {
    return { ok: true, value: run(node, env) };
  } catch (error) {
    if (error instanceof FreeVariable) {
      return { ok: false, reason: 'unsupported', what: 'free-variable', variable: error.variable };
    }
    if (error instanceof Unsupported) return { ok: false, reason: 'unsupported', what: error.what };
    if (error instanceof Undefined) return { ok: false, reason: 'undefined', what: error.message };
    throw error;
  }
}
