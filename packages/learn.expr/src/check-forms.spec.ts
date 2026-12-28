import { describe, expect, it } from 'vitest';
import { type AnswerSpec, type CheckOptions, check, type Verdict } from './check.ts';
import { ratio } from './value.ts';

const show = (v: Verdict): string =>
  v.ok ? `ok${v.readAs ? ` (${v.readAs})` : ''}` : `${v.reason}${v.detail ? ` [${v.detail}]` : ''}`;

function table(spec: AnswerSpec, cases: [string, string][], options: CheckOptions = {}) {
  it.each(cases)('%j is %s', (text, expected) => {
    expect(show(check(text, spec, options))).toBe(expected);
  });
}

const number = (
  value: AnswerSpec extends infer S
    ? S extends { kind: 'number'; value: infer V }
      ? V
      : never
    : never,
  extra: object = {},
): AnswerSpec => ({
  kind: 'number',
  value,
  ...extra,
});

describe('a number rounded to two places', () => {
  table(number(Math.PI, { decimals: 2 }), [
    ['3.14', 'ok'],
    ['3.140', 'ok'],
    ['3.1', 'wrong-value'],
    ['3.15', 'wrong-value'],
    ['3.1416', 'not-rounded'],
    ['3.14159265', 'not-rounded'],
    ['pi', 'not-rounded'],
    ['22/7', 'not-rounded'],
    ['157/50', 'wrong-form'],
    ['3', 'wrong-value'],
    ['x', 'not-a-number'],
  ]);
  table(number(ratio(1, 3), { decimals: 2 }), [
    ['0.33', 'ok'],
    ['1/3', 'not-rounded'],
    ['0.3333', 'not-rounded'],
    ['33/100', 'wrong-form'],
  ]);
  table(number(ratio(1, 3), { decimals: 2 }), [['0,33', 'ok (0.33)']], { locale: 'de' });
});

describe('a number rounded to whole numbers, tens and hundreds', () => {
  table(number(2.5, { decimals: 0 }), [
    ['3', 'ok'],
    ['3.0', 'ok'],
    ['2', 'wrong-value'],
    ['2.5', 'not-rounded'],
  ]);
  table(number(-2.5, { decimals: 0 }), [['-3', 'ok']]);
  table(number(1234, { decimals: -1 }), [
    ['1230', 'ok'],
    ['1234', 'not-rounded'],
    ['1240', 'wrong-value'],
  ]);
  table(number(1250, { decimals: -2 }), [['1300', 'ok']]);
  table(number(0.285, { decimals: 2 }), [
    ['0.29', 'ok'],
    ['0.28', 'wrong-value'],
  ]);
});

describe('rounding combined with a form', () => {
  table(number(ratio(1234), { decimals: -1, form: 'integer' }), [
    ['1230', 'ok'],
    ['1230.0', 'wrong-form'],
  ]);
});

describe('rounding in an equation solution', () => {
  const spec: AnswerSpec = {
    kind: 'equation-solution',
    variable: 'x',
    value: Math.SQRT2,
    decimals: 2,
  };
  table(spec, [
    ['x = 1.41', 'ok'],
    ['1.41', 'ok'],
    ['x = 1.4142', 'not-rounded'],
    ['x = 1.4', 'wrong-value'],
    ['y = 1.41', 'wrong-form'],
    ['x < 1.41', 'wrong-form'],
  ]);
});

describe('a periodic decimal', () => {
  table(number(ratio(1, 3), { form: 'periodic' }), [
    ['0.(3)', 'ok'],
    ['0.3(3)', 'ok'],
    ['0.333', 'wrong-value'],
    ['1/3', 'wrong-form'],
    ['0.(6)', 'wrong-value'],
    ['x', 'not-a-number'],
  ]);
  table(number(ratio(5, 6), { form: 'periodic' }), [
    ['0.8(3)', 'ok'],
    ['0.83(3)', 'ok'],
    ['0.8(33)', 'ok'],
    ['0.83', 'wrong-value'],
  ]);
  table(number(ratio(1, 4), { form: 'periodic' }), [
    ['0.25', 'ok'],
    ['0.25(0)', 'ok'],
    ['0.2(5)', 'wrong-value'],
  ]);
  table(number(1, { form: 'periodic' }), [
    ['0.(9)', 'ok'],
    ['1', 'ok'],
  ]);
  table(number(ratio(8, 7), { form: 'periodic' }), [['1.(142857)', 'ok']]);
  table(
    number(ratio(1, 3), { form: 'periodic' }),
    [
      ['0,(3)', 'ok (0.(3))'],
      ['0,3(3)', 'ok (0.3(3))'],
      ['0,(6)', 'wrong-value'],
    ],
    { locale: 'de' },
  );
  table(number(ratio(5, 6), { form: 'periodic' }), [['0,8(3)', 'ok (0.8(3))']], { locale: 'de' });
  table(number(ratio(1, 3), { form: 'periodic' }), [['0,(3)', 'not-a-number']], { locale: 'en' });
  table(number(ratio(1, 3), { form: 'decimal' }), [
    ['0.(3)', 'unreadable [Unexpected character "." at position 1]'],
  ]);
});

describe('prime factors', () => {
  table(number(60, { form: 'primeFactors' }), [
    ['2^2 * 3 * 5', 'ok'],
    ['2*2*3*5', 'ok'],
    ['5*3*2^2', 'ok'],
    ['4*15', 'wrong-form'],
    ['2^2*15', 'wrong-form'],
    ['60', 'wrong-form'],
    ['2^2*3*7', 'wrong-value'],
    ['2*3', 'wrong-value'],
  ]);
  table(number(7, { form: 'primeFactors' }), [
    ['7', 'ok'],
    ['7*1', 'wrong-form'],
  ]);
});

const expression = (value: string, extra: object = {}): AnswerSpec => ({
  kind: 'expression',
  value,
  ...extra,
});

describe('an expression in factored form', () => {
  table(expression('x^2 + 3x + 2', { form: 'factored' }), [
    ['(x+1)(x+2)', 'ok'],
    ['(x+2)(x+1)', 'ok'],
    ['(x+1)*(x+2)', 'ok'],
    ['x^2+3x+2', 'wrong-form'],
    ['(x+1)(x+3)', 'wrong-value'],
    ['x(x+3)+2', 'wrong-form'],
  ]);
  table(expression('x^2 + 2x + 1', { form: 'factored' }), [
    ['(x+1)^2', 'ok'],
    ['(x+1)(x+1)', 'ok'],
    ['x^2+2x+1', 'wrong-form'],
  ]);
  table(expression('2x + 2', { form: 'factored' }), [
    ['2(x+1)', 'ok'],
    ['2x+2', 'wrong-form'],
  ]);
});

describe('an expression in standard form', () => {
  table(expression('x^2 - 3x + 2', { form: 'standard' }), [
    ['x^2 - 3x + 2', 'ok'],
    ['2 - 3x + x^2', 'ok'],
    ['x^2 - 2x - x + 2', 'wrong-form'],
    ['(x-1)(x-2)', 'wrong-form'],
    ['x^2 - 3x + 3', 'wrong-value'],
  ]);
});

describe('an expression in vertex form', () => {
  table(expression('x^2 - 2x - 3', { form: 'vertex' }), [
    ['(x-1)^2 - 4', 'ok'],
    ['-4 + (x-1)^2', 'ok'],
    ['x^2 - 2x - 3', 'wrong-form'],
    ['(x+1)(x-3)', 'wrong-form'],
    ['(x-1)^2 - 3', 'wrong-value'],
  ]);
  table(expression('-2x^2 - 4x - 5', { form: 'vertex' }), [['-2(x+1)^2 - 3', 'ok']]);
});

describe('an expression, up to a constant', () => {
  table(expression('x^3/3', { upToConstant: true }), [
    ['x^3/3', 'ok'],
    ['x^3/3 + C', 'ok'],
    ['x^3/3 + 7', 'ok'],
    ['x^3/3 - C', 'ok'],
    ['x^3/3 + x', 'wrong-value'],
    ['x^3', 'wrong-value'],
    ['x^3/3 + K', 'wrong-value'],
  ]);
  table(expression('x^3/3', { upToConstant: true, constant: 'K' }), [['x^3/3 + K', 'ok']]);
  table(expression('x^3/3', { upToConstant: true, variables: ['x'] }), [
    ['x^3/3 + C', 'ok'],
    ['x^3/3 + y', 'wrong-value [another letter]'],
  ]);
  table(expression('x^3/3', { upToConstant: true, variables: ['x'], constant: 'K' }), [
    ['x^3/3 + K', 'ok'],
    ['x^3/3 + C', 'wrong-value [another letter]'],
  ]);
  table(expression('x^3/3', { variables: ['x'] }), [['x^3/3 + C', 'wrong-value [another letter]']]);
  table(expression('x^3/3'), [['x^3/3 + 7', 'wrong-value']]);
  table(expression('ln(x^2)', { upToConstant: true }), [
    ['2 ln(x)', 'cannot-decide [too few points where both are defined]'],
  ]);
  table(expression('x', { upToConstant: true }), [['sum(i=1..3) i + x', 'unsupported [bigop]']]);
});
