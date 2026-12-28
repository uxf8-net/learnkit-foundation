import { describe, expect, it } from 'vitest';
import { type AnswerSpec, type CheckOptions, check, type Num, type Verdict } from './check.ts';
import { ratio } from './value.ts';

/** `ok`, `ok (read as ...)`, or the reason, with its detail in brackets. */
const show = (v: Verdict): string =>
  v.ok ? `ok${v.readAs ? ` (${v.readAs})` : ''}` : `${v.reason}${v.detail ? ` [${v.detail}]` : ''}`;

type Case = [text: string, expected: string];

function table(spec: AnswerSpec, cases: Case[], options: CheckOptions = {}) {
  it.each(cases)('%j is %s', (text, expected) => {
    expect(show(check(text, spec, options))).toBe(expected);
  });
}

const solutions = (values: Num[], extra: object = {}): AnswerSpec => ({
  kind: 'solutions',
  values,
  ...extra,
});

describe('solutions: both roots of x^2 + x - 2 = 0', () => {
  table(solutions([1, -2]), [
    ['1, -2', 'ok'],
    ['-2, 1', 'ok'],
    ['1,  -2 ', 'ok'],
    ['{1, -2}', 'ok'],
    ['x = 1, x = -2', 'ok'],
    ['x_1 = 1, x_2 = -2', 'ok'],
    ['x_1 = 1; x_2 = -2', 'ok'],
    ['1; -2', 'ok'],
    ['1, 1, -2', 'ok'],
    ['1', 'incomplete [1 missing]'],
    ['-2', 'incomplete [1 missing]'],
    ['1, 1', 'incomplete [1 missing]'],
    ['1, -2, 3', 'wrong-value [item 3]'],
    ['2, -2', 'wrong-value [item 1]'],
    ['3', 'wrong-value [item 1]'],
    ['none', 'wrong-value'],
    ['x', 'not-a-number'],
    ['1, x', 'not-a-number'],
    ['1, 2 3', 'unreadable [Missing operator between numbers at position 5]'],
    ['y = 1, y = -2', 'ok'],
    ['x < 1', 'wrong-form'],
    ['1 = x, -2 = x', 'wrong-form'],
    ['sum(i=1..2) i', 'unsupported [bigop]'],
  ]);
});

describe('solutions: a letter is asked for', () => {
  table(solutions([1, -2], { variable: 'x' }), [
    ['x = 1, x = -2', 'ok'],
    ['x_1 = 1, x_2 = -2', 'ok'],
    ['1, -2', 'ok'],
    ['y = 1, y = -2', 'wrong-form [another letter]'],
    ['x_1 = 1, y = -2', 'wrong-form [another letter]'],
  ]);
});

describe('solutions: fractions and decimals', () => {
  table(solutions([ratio(3, 2), 2]), [
    ['3/2, 2', 'ok'],
    ['1.5, 2', 'ok'],
    ['6/4; 2', 'ok'],
  ]);
  table(
    solutions([ratio(3, 2), 2]),
    [
      ['1,5; 2', 'ok'],
      ['3/2; 2', 'ok'],
      ['1,5, 2', 'wrong-value [item 1]'],
    ],
    { locale: 'de' },
  );
  table(solutions([ratio(1, 2), ratio(-1, 3)], { form: 'lowestTerms' }), [
    ['1/2, -1/3', 'ok'],
    ['2/4, -1/3', 'not-simplified'],
    ['0.5, -1/3', 'wrong-form'],
  ]);
  table(solutions([Math.SQRT2, -Math.SQRT2]), [
    ['sqrt(2), -sqrt(2)', 'ok'],
    ['-sqrt(2), sqrt(2)', 'ok'],
    ['1.41, -1.41', 'wrong-value [item 1]'],
  ]);
});

describe('solutions: no solution', () => {
  table(solutions([]), [
    ['none', 'ok'],
    ['None.', 'ok'],
    ['no solution', 'ok'],
    ['No   solution', 'ok'],
    ['keine Lösung', 'ok'],
    ['keine', 'ok'],
    ['leere Menge', 'ok'],
    ['∅', 'ok'],
    ['{}', 'ok'],
    ['{ }', 'ok'],
    ['L = {}', 'ok'],
    ['1', 'wrong-value [item 1]'],
  ]);
  table(solutions([2]), [['keine Lösung', 'wrong-value']]);
});

const tuple = (
  values: AnswerSpec extends infer S
    ? S extends { kind: 'tuple'; values: infer V }
      ? V
      : never
    : never,
  extra: object = {},
): AnswerSpec => ({
  kind: 'tuple',
  values,
  ...extra,
});

describe('tuple: the point (3, 2)', () => {
  table(tuple([3, 2]), [
    ['(3, 2)', 'ok'],
    ['( 3 , 2 )', 'ok'],
    ['[3, 2]', 'ok'],
    ['3, 2', 'ok'],
    ['P(3, 2)', 'ok'],
    ['(3; 2)', 'ok'],
    ['(2, 3)', 'wrong-value [item 1]'],
    ['(3, 5)', 'wrong-value [item 2]'],
    ['(3, 2, 1)', 'wrong-form [2 values expected]'],
    ['(3)', 'wrong-form [2 values expected]'],
    ['3', 'wrong-form'],
    ['{3, 2}', 'wrong-form'],
    ['(3, x)', 'not-a-number'],
    ['x = 3, y = 2', 'wrong-form'],
    ['(3, 2', 'unreadable [Missing ")" at the end of the expression]'],
    ['no solution', 'wrong-value'],
    ['unendlich viele', 'wrong-value'],
  ]);
});

describe('tuple: a decimal comma in German', () => {
  table(tuple([ratio(3, 2), 2]), [['(1,5; 2)', 'ok']], { locale: 'de' });
});

describe('tuple: the point has a name', () => {
  table(tuple([1, -2], { label: 'S' }), [
    ['S(1, -2)', 'ok'],
    ['(1, -2)', 'ok'],
    ['T(1, -2)', 'wrong-form [another name]'],
  ]);
});

describe('tuple: the letters are given', () => {
  table(tuple([3, 2], { variables: ['x', 'y'] }), [
    ['x = 3, y = 2', 'ok'],
    ['y = 2, x = 3', 'ok'],
    ['x = 3; y = 2', 'ok'],
    ['(x, y) = (3, 2)', 'ok'],
    ['(3, 2)', 'ok'],
    ['x = 3, y = 5', 'wrong-value [y]'],
    ['x = 2, y = 3', 'wrong-value [x]'],
    ['x = 3, x = 2', 'wrong-form'],
    ['x = 3, z = 2', 'wrong-form'],
    ['x = 3, 2', 'wrong-form'],
    ['(y, x) = (3, 2)', 'wrong-form'],
    ['(a + b, c) = (3, 2)', 'wrong-form'],
  ]);
  table(tuple([3, 2]), [['x = 3, y = 2', 'wrong-form']]);
});

describe('tuple: three values', () => {
  table(tuple([1, -2, 3]), [
    ['(1, -2, 3)', 'ok'],
    ['(1, -2)', 'wrong-form [3 values expected]'],
  ]);
});

describe('tuple: no solution and infinitely many', () => {
  table(tuple('none'), [
    ['no solution', 'ok'],
    ['No solution.', 'ok'],
    ['keine Lösung', 'ok'],
    ['∅', 'ok'],
    ['{}', 'ok'],
    ['infinitely many', 'wrong-value'],
    ['(1, 2)', 'wrong-value'],
  ]);
  table(tuple('infinite'), [
    ['infinitely many', 'ok'],
    ['infinitely many solutions', 'ok'],
    ['unendlich viele Lösungen', 'ok'],
    ['unendlich viele', 'ok'],
    ['no solution', 'wrong-value'],
    ['{}', 'wrong-value'],
    ['(1, 2)', 'wrong-value'],
  ]);
});

const interval = (from: Num | null, to: Num | null, extra: object = {}): AnswerSpec => ({
  kind: 'interval',
  from,
  to,
  ...extra,
});

describe('interval: (2, 5]', () => {
  table(interval(2, 5, { toClosed: true }), [
    ['(2, 5]', 'ok'],
    ['( 2 , 5 ]', 'ok'],
    [']2; 5]', 'ok'],
    [']2, 5]', 'ok'],
    ['(2; 5]', 'ok'],
    ['2 < x <= 5', 'ok'],
    ['2 < x ≤ 5', 'ok'],
    ['5 >= x > 2', 'ok'],
    ['(2 < x <= 5)', 'ok'],
    ['(2, 5)', 'wrong-value [open or closed]'],
    ['[2, 5]', 'wrong-value [open or closed]'],
    ['2 <= x <= 5', 'wrong-value [open or closed]'],
    ['(3, 5]', 'wrong-value'],
    ['(2, 6]', 'wrong-value'],
    ['x <= 5', 'wrong-value'],
    ['x > 2', 'wrong-value'],
    ['(1, 2, 3)', 'wrong-form'],
    ['(2)', 'wrong-form'],
    ['x = 2', 'wrong-form'],
    ['x != 2', 'wrong-form'],
    ['2 < x > 5', 'wrong-form'],
    ['2 < y <= 5', 'wrong-form'],
    ['x < y < 5', 'wrong-form'],
    ['1 < 2 < x < 5', 'wrong-form'],
    ['5 < x < 2 < 9', 'wrong-form'],
    ['x + 1', 'wrong-form'],
    ['2 to 5', 'wrong-form'],
    ['(x, 5]', 'not-a-number'],
    ['(2, 5', 'unreadable [Missing ")" at the end of the expression]'],
  ]);
});

describe('interval: half-open and unbounded', () => {
  table(interval(2, 5, { fromClosed: true }), [
    ['[2, 5)', 'ok'],
    ['[2; 5[', 'ok'],
    ['2 <= x < 5', 'ok'],
    ['(2, 5)', 'wrong-value [open or closed]'],
  ]);
  table(interval(2, null, { fromClosed: true }), [
    ['[2, inf)', 'ok'],
    ['[2; ∞[', 'ok'],
    ['[2, +inf)', 'ok'],
    ['x >= 2', 'ok'],
    ['2 <= x', 'ok'],
    ['x > 2', 'wrong-value [open or closed]'],
    ['[2, 5)', 'wrong-value'],
    ['[2, inf]', 'wrong-form'],
    ['[2, -inf)', 'wrong-form'],
  ]);
  table(interval(null, 3), [
    ['(-inf, 3)', 'ok'],
    [']-∞; 3[', 'ok'],
    ['x < 3', 'ok'],
    ['3 > x', 'ok'],
    ['(-inf, 3]', 'wrong-value [open or closed]'],
    ['[-inf, 3)', 'wrong-form'],
    ['(inf, 3)', 'wrong-form'],
    ['(2, 3)', 'wrong-value'],
    ['x > 3', 'wrong-value'],
  ]);
  table(interval(null, null), [
    ['(-inf, inf)', 'ok'],
    ['(-inf, 3)', 'wrong-value'],
  ]);
});

describe('interval: the notation and the letter', () => {
  table(interval(null, 3, { notation: 'interval' }), [
    ['(-inf, 3)', 'ok'],
    ['x < 3', 'wrong-form'],
  ]);
  table(interval(null, 3, { notation: 'inequality' }), [
    ['x < 3', 'ok'],
    ['(-inf, 3)', 'wrong-form'],
  ]);
  table(interval(null, 3, { variable: 't' }), [
    ['t < 3', 'ok'],
    ['x < 3', 'wrong-form'],
  ]);
});

const limit = (value: Num | 'inf' | '-inf' | 'none'): AnswerSpec => ({ kind: 'limit', value });

describe('limit: infinity', () => {
  table(limit('inf'), [
    ['inf', 'ok'],
    ['∞', 'ok'],
    ['+inf', 'ok'],
    ['+∞', 'ok'],
    ['infinity', 'ok'],
    ['Unendlich', 'ok'],
    ['-inf', 'wrong-value'],
    ['-∞', 'wrong-value'],
    ['-infinity', 'wrong-value'],
    ['2', 'wrong-value'],
    ['does not exist', 'wrong-value'],
    ['x', 'wrong-value'],
  ]);
  table(limit('-inf'), [
    ['-inf', 'ok'],
    ['-∞', 'ok'],
    ['- inf', 'ok'],
    ['-infinity', 'ok'],
    ['-unendlich', 'ok'],
    ['inf', 'wrong-value'],
  ]);
});

describe('limit: a number, or none', () => {
  table(limit(2), [
    ['2', 'ok'],
    ['4/2', 'ok'],
    ['inf', 'wrong-value'],
    ['-inf', 'wrong-value'],
    ['3', 'wrong-value'],
    ['does not exist', 'wrong-value'],
    ['2 3', 'unreadable [Missing operator between numbers at position 2]'],
  ]);
  table(
    limit(ratio(1, 2)),
    [
      ['0,5', 'ok (0.5)'],
      ['1/2', 'ok'],
    ],
    { locale: 'de' },
  );
  table(limit('none'), [
    ['does not exist', 'ok'],
    ['Does not exist.', 'ok'],
    ['DNE', 'ok'],
    ['no limit', 'ok'],
    ['diverges', 'ok'],
    ['divergent', 'ok'],
    ['existiert nicht', 'ok'],
    ['kein Grenzwert', 'ok'],
    ['inf', 'wrong-value'],
    ['0', 'wrong-value'],
  ]);
});

const quantity = (value: Num, unit: string, extra: object = {}): AnswerSpec => ({
  kind: 'quantity',
  value,
  unit,
  ...extra,
});

describe('quantity: 12 cm', () => {
  table(quantity(12, 'cm'), [
    ['12 cm', 'ok'],
    ['12cm', 'ok'],
    ['  12   cm ', 'ok'],
    ['24/2 cm', 'ok'],
    ['12', 'missing-unit'],
    ['12 m', 'wrong-unit [another unit]'],
    ['0.12 m', 'wrong-unit [another unit]'],
    ['12 kg', 'wrong-unit [measures something else]'],
    ['12 cm²', 'wrong-unit [measures something else]'],
    ['12 xx', 'wrong-unit [unknown unit]'],
    ['13 cm', 'wrong-value'],
    ['x cm', 'not-a-number'],
    ['x', 'not-a-number'],
    ['1/0 cm', 'wrong-value [division by zero]'],
    ['2 3 cm', 'unreadable [Missing operator between numbers at position 2]'],
    ['2 3', 'unreadable [Missing operator between numbers at position 2]'],
  ]);
});

describe('quantity: other units of the same kind', () => {
  table(quantity(12, 'cm', { convert: true }), [
    ['12 cm', 'ok'],
    ['0.12 m', 'ok'],
    ['120 mm', 'ok'],
    ['0.00012 km', 'ok'],
    ['0.13 m', 'wrong-value'],
    ['12 kg', 'wrong-unit [measures something else]'],
    ['12 xx', 'wrong-unit [unknown unit]'],
    ['12', 'missing-unit'],
  ]);
  table(quantity(ratio(7, 2), 'm^2', { convert: true }), [
    ['3.5 m²', 'ok'],
    ['35000 cm²', 'ok'],
    ['0.00035 ha', 'ok'],
    ['3.5 m', 'wrong-unit [measures something else]'],
  ]);
  table(quantity(ratio(200, 9), 'm/s', { convert: true }), [
    ['80 km/h', 'ok'],
    ['22.222 m/s', 'wrong-value'],
  ]);
  table(quantity(ratio(1, 2), 'h', { convert: true }), [
    ['1/2 h', 'ok'],
    ['30 min', 'ok'],
    ['1800 s', 'ok'],
  ]);
  table(quantity(2, 'l', { convert: true }), [
    ['2 l', 'ok'],
    ['2000 ml', 'ok'],
    ['2 dm³', 'ok'],
    ['0.002 m³', 'ok'],
  ]);
});

describe('quantity: units, money and decimal commas', () => {
  table(
    quantity(ratio(25, 2), '€', { convert: true }),
    [
      ['12.50 €', 'ok'],
      ['12,50 €', 'ok (12.50 €)'],
      ['1250 ct', 'ok'],
      ['12 €', 'wrong-value'],
    ],
    { locale: 'de' },
  );
  table(quantity(ratio(25, 2), '€'), [['12,50 €', 'not-a-number']], { locale: 'en' });
  table(
    quantity(3.5, 'm^2'),
    [
      ['3.5 m²', 'ok'],
      ['3.5 m^2', 'ok'],
      ['3,5 m²', 'ok (3.5 m²)'],
    ],
    { locale: 'de' },
  );
});

describe('quantity: rounding and form', () => {
  table(quantity(Math.PI * 10, 'cm', { decimals: 1 }), [
    ['31.4 cm', 'ok'],
    ['31.42 cm', 'not-rounded'],
    ['31.5 cm', 'wrong-value'],
    ['10 pi cm', 'not-rounded'],
  ]);
  table(quantity(ratio(1, 3), 'h', { form: 'periodic' }), [
    ['0.(3) h', 'ok'],
    ['0.333 h', 'wrong-value'],
    ['1/3 h', 'wrong-form'],
  ]);
  table(quantity(ratio(1, 3), 'h', { form: 'periodic' }), [['0,(3) h', 'ok (0.(3) h)']], {
    locale: 'de',
  });
  table(quantity(ratio(1, 2), 'h', { form: 'lowestTerms' }), [
    ['1/2 h', 'ok'],
    ['2/4 h', 'not-simplified'],
  ]);
});

describe('quantity: a unit the exercise names wrong', () => {
  table(quantity(1, 'furlong'), [
    ['1 m', 'cannot-decide [the exercise names a unit this does not know]'],
  ]);
});

describe('comparison', () => {
  const less: AnswerSpec = { kind: 'comparison', value: '<' };
  table(less, [
    ['<', 'ok'],
    [' < ', 'ok'],
    ['>', 'wrong-value'],
    ['=', 'wrong-value'],
    ['<=', 'wrong-value'],
    ['≤', 'wrong-value'],
    ['!=', 'wrong-value'],
    ['smaller', 'wrong-form'],
    ['1 < 2', 'wrong-form'],
  ]);
  table({ kind: 'comparison', value: '=' }, [
    ['=', 'ok'],
    ['≠', 'wrong-value'],
  ]);
  table({ kind: 'comparison', value: '>' }, [
    ['>', 'ok'],
    ['>=', 'wrong-value'],
    ['≥', 'wrong-value'],
  ]);
});

it('still says an empty answer is empty, for every kind', () => {
  for (const spec of [
    solutions([1]),
    tuple([1, 2]),
    interval(1, 2),
    limit(1),
    quantity(1, 'cm'),
    { kind: 'comparison', value: '<' } as AnswerSpec,
  ]) {
    expect(show(check('  ', spec))).toBe('empty');
  }
});
