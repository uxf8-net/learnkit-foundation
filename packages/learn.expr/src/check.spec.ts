import { describe, expect, it } from 'vitest';
import { type AnswerSpec, check, type Verdict } from './check.ts';
import { float, fromDecimal, ratio, type Value } from './value.ts';

const half = ratio(1, 2);
const number = (
  value: number | Value,
  form?: 'any' | 'integer' | 'decimal' | 'lowestTerms',
): AnswerSpec => ({ kind: 'number', value, ...(form ? { form } : {}) });

const verdict = (v: Verdict) => (v.ok ? 'ok' : v.reason);

describe('check: a number', () => {
  it.each<[string, string, AnswerSpec, string]>([
    ['the exact answer', '1/2', number(half, 'lowestTerms'), 'ok'],
    [
      'an unreduced fraction when lowest terms are asked',
      '3/6',
      number(half, 'lowestTerms'),
      'not-simplified',
    ],
    ['a decimal when lowest terms are asked', '0.5', number(half, 'lowestTerms'), 'wrong-form'],
    ['an unreduced fraction when any form will do', '3/6', number(half), 'ok'],
    ['a decimal when any form will do', '0.5', number(half), 'ok'],
    ['a decimal when a decimal is asked', '0.50', number(half, 'decimal'), 'ok'],
    ['a fraction when a decimal is asked', '1/2', number(half, 'decimal'), 'wrong-form'],
    ['spaces around it', '  3 ', number(3), 'ok'],
    ['nothing', '', number(3), 'empty'],
    ['only spaces', '   ', number(3), 'empty'],
    ['a division by zero', '1/0', number(3), 'wrong-value'],
    ['a letter', 'x', number(3), 'not-a-number'],
    ['two numbers', '1, 2', number(3), 'not-a-number'],
    ['an equation', 'x = 3', number(3), 'not-a-number'],
    ['two numbers without an operator', '2 3', number(6), 'unreadable'],
    ['a calculation when an integer is asked', '2*3', number(6, 'integer'), 'wrong-form'],
    ['6.0 when an integer is asked', '6.0', number(6, 'integer'), 'wrong-form'],
    ['an integer', '-6', number(-6, 'integer'), 'ok'],
    ['the wrong integer', '7', number(56, 'integer'), 'wrong-value'],
    ['a sum', 'sum(i=1..3) i', number(6), 'unsupported'],
    ['a calculation that is right', '2*3', number(6), 'ok'],
    ['an irrational number', 'sqrt(2)', number(Math.SQRT2), 'ok'],
    ['an irrational number, rounded', '1.41', number(Math.SQRT2), 'wrong-value'],
    ['a wrong irrational number', 'sqrt(3)', number(Math.SQRT2), 'wrong-value'],
    ['a number given as a JavaScript integer', '4', { kind: 'number', value: 4 }, 'ok'],
    ['a number given as a float value', '0.25', { kind: 'number', value: float(0.25) }, 'ok'],
    ['a decimal value', '0.75', number(fromDecimal('0.75')), 'ok'],
  ])('%s: %s', (_what, text, spec, expected) => {
    expect(verdict(check(text, spec))).toBe(expected);
  });

  it('reads an unreadable answer and says where', () => {
    const result = check('2 3', number(6));
    expect(result).toMatchObject({ ok: false, reason: 'unreadable' });
    expect(result.ok === false && result.detail).toMatch(/position/);
  });

  it('says what it does not evaluate', () => {
    expect(check('mat(1, 2; 3, 4)', number(6))).toEqual({
      ok: false,
      reason: 'unsupported',
      detail: 'matrix',
    });
  });

  it('says what is undefined', () => {
    expect(check('1/0', number(3))).toMatchObject({
      ok: false,
      reason: 'wrong-value',
      detail: 'division by zero',
    });
  });

  it('takes a tolerance for what is not exact', () => {
    const spec: AnswerSpec = { kind: 'number', value: Math.SQRT2, tolerance: 0.01 };
    expect(check('1.41', spec).ok).toBe(true);
    expect(check('1.5', spec).ok).toBe(false);
  });
});

describe('check: the decimal comma', () => {
  it('reads 0,5 as 0.5 in a German interface, and says so', () => {
    expect(check('0,5', number(half), { locale: 'de' })).toEqual({ ok: true, readAs: '0.5' });
    expect(check('-2,25', number(fromDecimal('-2.25')), { locale: 'de' })).toEqual({
      ok: true,
      readAs: '-2.25',
    });
  });

  it('still says the value is wrong', () => {
    expect(check('0,6', number(half), { locale: 'de' })).toMatchObject({
      ok: false,
      reason: 'wrong-value',
    });
  });

  it('reads it as a list anywhere else', () => {
    expect(check('0,5', number(half))).toMatchObject({ ok: false, reason: 'not-a-number' });
    expect(check('0,5', number(half), { locale: 'en' })).toMatchObject({
      ok: false,
      reason: 'not-a-number',
    });
  });

  it('leaves a comma that is not a decimal comma alone, also in German', () => {
    expect(check('1, 2', number(half), { locale: 'de' })).toMatchObject({
      ok: false,
      reason: 'not-a-number',
    });
    expect(check('3,', number(3), { locale: 'de' })).toMatchObject({ ok: false });
  });

  it('is for numbers only', () => {
    const spec: AnswerSpec = { kind: 'equation-solution', variable: 'x', value: half };
    expect(check('x = 0,5', spec, { locale: 'de' }).ok).toBe(false);
  });
});

describe('check: the solution of an equation', () => {
  const x = (value: number, form?: 'lowestTerms'): AnswerSpec => ({
    kind: 'equation-solution',
    variable: 'x',
    value,
    ...(form ? { form } : {}),
  });

  it.each([
    ['x = 3', x(3), 'ok'],
    ['3', x(3), 'ok'],
    ['(x) = 3', x(3), 'ok'],
    ['x = 6/2', x(3), 'ok'],
    ['x = 4', x(3), 'wrong-value'],
    ['y = 3', x(3), 'wrong-form'],
    ['3 = x', x(3), 'wrong-form'],
    ['x < 3', x(3), 'wrong-form'],
    ['x = y', x(3), 'not-a-number'],
    ['x = x = 3', x(3), 'wrong-form'],
    ['x = 6/4', x(1.5, 'lowestTerms'), 'not-simplified'],
    [
      'x = 3/2',
      {
        kind: 'equation-solution',
        variable: 'x',
        value: ratio(3, 2),
        form: 'lowestTerms',
      } as AnswerSpec,
      'ok',
    ],
    [
      'x = 6/4',
      {
        kind: 'equation-solution',
        variable: 'x',
        value: ratio(3, 2),
        form: 'lowestTerms',
      } as AnswerSpec,
      'not-simplified',
    ],
    ['', x(3), 'empty'],
  ])('%s', (text, spec, expected) => {
    expect(verdict(check(text, spec))).toBe(expected);
  });
});

describe('check: an expression', () => {
  const expr = (
    value: string,
    extra: Partial<Extract<AnswerSpec, { kind: 'expression' }>> = {},
  ): AnswerSpec => ({
    kind: 'expression',
    value,
    ...extra,
  });

  it.each([
    ['2x + 2', expr('2(x+1)'), 'ok'],
    ['2(x+1)', expr('2x + 2'), 'ok'],
    ['2x + 3', expr('2(x+1)'), 'wrong-value'],
    ['(x+1)^2', expr('x^2 + 2x + 1'), 'ok'],
    ['x^2 + 1', expr('(x+1)^2'), 'wrong-value'],
    ['y + 1', expr('x + 1'), 'wrong-value'],
    ['x + 1 +', expr('x + 1'), 'unreadable'],
    ['', expr('x'), 'empty'],
    ['sum(i=1..3) i', expr('6'), 'unsupported'],
    ['ln(x^2)', expr('2 ln(x)'), 'cannot-decide'],
    ['x = 1', expr('x + 1'), 'unsupported'],
  ])('%s against %j', (text, spec, expected) => {
    expect(verdict(check(text, spec))).toBe(expected);
  });

  it('asks for the expanded form when told to', () => {
    const spec = expr('x^2 + 2x + 1', { form: 'expanded' });
    expect(verdict(check('x^2 + 2x + 1', spec))).toBe('ok');
    expect(verdict(check('1 + 2x + x^2', spec))).toBe('ok');
    expect(verdict(check('(x+1)^2', spec))).toBe('wrong-form');
    expect(verdict(check('x^2 + 1', spec))).toBe('wrong-value');
  });

  it('knows the letters it may use', () => {
    const spec = expr('2x', { variables: ['x'] });
    expect(verdict(check('x + x', spec))).toBe('ok');
    expect(check('2x + y - y', spec)).toMatchObject({
      ok: false,
      reason: 'wrong-value',
      detail: 'another letter',
    });
  });

  it('is a mistake of the exercise, not of the learner, when the reference cannot be read', () => {
    expect(() => check('x', expr('x +'))).toThrow();
  });

  it('reads a mark in an answer as the formula inside it', () => {
    expect(verdict(check('@a(x) + 1', expr('x + 1')))).toBe('ok');
  });
});
