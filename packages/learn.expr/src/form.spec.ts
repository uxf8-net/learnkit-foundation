import { describe, expect, it } from 'vitest';
import {
  isCollected,
  isDecimal,
  isExpanded,
  isFactored,
  isInteger,
  isLowestTerms,
  isPrimeFactorisation,
  isReducible,
  isVertexForm,
} from './form.ts';
import { parse } from './parser.ts';

const yes = (fn: (n: ReturnType<typeof parse>) => boolean, texts: string[]) => {
  for (const t of texts) expect(fn(parse(t)), t).toBe(true);
};
const no = (fn: (n: ReturnType<typeof parse>) => boolean, texts: string[]) => {
  for (const t of texts) expect(fn(parse(t)), t).toBe(false);
};

describe('isInteger', () => {
  it('accepts a whole number with or without a sign or brackets', () => {
    yes(isInteger, ['7', '-3', '+3', '(5)', '--2', '@a(4)']);
  });
  it('rejects the rest', () => {
    no(isInteger, ['6.0', '1/2', '2*3', '1+2', 'x', '2^3']);
  });
});

describe('isDecimal', () => {
  it('accepts one number, with a decimal point or not', () => {
    yes(isDecimal, ['0.5', '-12', '3', '(0.25)']);
  });
  it('rejects a fraction or a calculation', () => {
    no(isDecimal, ['1/2', '0.5+1', 'x']);
  });
});

describe('isLowestTerms', () => {
  it('accepts a whole number and a fraction that cannot be reduced', () => {
    yes(isLowestTerms, ['5', '-5', '1/2', '-3/4', '(-3)/4', '-(3/4)', '0', '7/12']);
  });
  it('rejects what can be reduced, what is not a fraction of whole numbers, and a denominator of 1', () => {
    no(isLowestTerms, [
      '2/4',
      '4/2',
      '5/1',
      '0/5',
      '1/(-2)',
      '0.5',
      '1.5/2',
      'x/2',
      '1/2+1/3',
      '1/(2+1)',
      '1/x',
      '3/0',
    ]);
  });
});

describe('isReducible', () => {
  it('is true for a fraction of whole numbers with a common factor, or a denominator of 1', () => {
    yes(isReducible, ['2/4', '6/8', '-6/8', '5/1', '0/5']);
  });
  it('is false for the rest', () => {
    no(isReducible, ['1/2', '3', '0.5', 'x/2', '1/x', '1.5/3', '2/4+1', '3/0']);
  });
});

describe('isExpanded', () => {
  it('accepts sums and products of terms', () => {
    yes(isExpanded, [
      'x^2 + 2x + 1',
      '2x + 3',
      'x',
      '5',
      '(x + 1)',
      '3x^2',
      'x/2 + 1',
      '(x + 1)/2',
      '1/(x + 1)',
      '(x + 1)^1',
      '(x + 1)^0',
      '@a(x) + 1',
      'a - b',
      '-x',
      'x*y',
      '2 x y',
    ]);
  });
  it('rejects a bracket that could be multiplied out', () => {
    no(isExpanded, [
      '2(x + 1)',
      'x(x + 1)',
      '(x + 1)(x + 2)',
      '(x + 1)^2',
      '(x + 1)^n',
      '-(x + 1)',
      'a - (b + c)',
      '2 * (x + 1)',
      'x^2 + 2(x + 1)',
      '@a(x + 1)^2',
      '1/(2(x+1))',
      '(2(x+1))/3',
      'x^(2(x+1))',
    ]);
  });
});

describe('isPrimeFactorisation', () => {
  it.each([
    '2*2*3*5',
    '2^2*3*5',
    '2^2 * 3',
    '2^3',
    '7',
    '(2^2)*3',
    '2*3',
    '3*2^2',
    '2^2·3·5',
    '2×3',
  ])('accepts %s', (text) => {
    expect(isPrimeFactorisation(parse(text))).toBe(true);
  });

  it.each([
    '4*3',
    '60',
    '1*7',
    '1',
    '0',
    '2^1*3',
    '2^0',
    '2^x',
    '2^2.5',
    'x*3',
    '-2*3',
    '2+3',
    '(2*3)*5',
    '2.5*2',
    '2*3/5',
    '9007199254740993*2',
    '2^2_1',
  ])('rejects %s', (text) => {
    expect(isPrimeFactorisation(parse(text))).toBe(false);
  });
});

describe('isFactored', () => {
  it.each([
    'x(x+1)',
    '2(x+1)',
    '(x+1)(x+2)',
    '(x+1)^2',
    '-(x+1)(x-2)',
    '2x(x+1)',
    '(x+1)*(x-1)',
    'x*(x+1)',
    '(x^2-1)(x+1)',
    '@a(x+1) x',
    '3(x-1)^3',
    'a(b+c)',
  ])('accepts %s', (text) => {
    expect(isFactored(parse(text))).toBe(true);
  });

  it.each([
    'x^2+x',
    '2x+2',
    'x+1',
    '(x+1)',
    '2(x+1)+3',
    '(x+1)/(x+2)',
    'x^2',
    '(x+1)^1',
    '(x+1)^0',
    '(x+1)^n',
    '2*3',
    'x y',
    'f(x)',
    'f(x)(y)',
    '(x*y)(z)',
  ])('rejects %s', (text) => {
    expect(isFactored(parse(text))).toBe(false);
  });
});

describe('isCollected', () => {
  it.each([
    'x^2-3x+2',
    '2-3x+x^2',
    'x',
    '5',
    '3x',
    'x^2+x+1',
    '1/2 x^2 + 3/4 x',
    'x^2/2 + x',
    'x y + x + y',
    'x^2 y + x y^2',
    '2 x^2 - x^2 y',
    '-x',
    '(x^2) + x',
    '3·x + 4',
    '2^3 x + 1',
    '(2x)·3 + 1',
  ])('accepts %s', (text) => {
    expect(isCollected(parse(text))).toBe(true);
  });

  it.each([
    'x^2+x^2',
    'x^2-2x-x+2',
    '3+4',
    'x+x',
    '2x+3x',
    'x y + y x',
    'x(x+1)',
    '(x+1)^2',
    'x^2+sqrt(x)',
    'x^n+1',
    'x/y + 1',
    'x_1 + 1',
    '2^x + 1',
    'x^2+x(x+1)',
    '1/x',
  ])('rejects %s', (text) => {
    expect(isCollected(parse(text))).toBe(false);
  });
});

describe('isVertexForm', () => {
  it.each([
    '(x-1)^2-4',
    '-2(x+1)^2-3',
    '1/2 (x-1)^2+3',
    '(x-4)^2',
    '2x^2',
    'x^2+3',
    '3+(x-1)^2',
    '2(3+x)^2',
    '(x+3)^2/2 - 1',
    '-(x-1)^2',
    '0.5(x-2)^2+1',
    '2·(x-1)^2',
    '(x-1)^2 - 4',
    '2(x-1)^2 + 5',
    '(1/2)(x-1)^2',
  ])('accepts %s', (text) => {
    expect(isVertexForm(parse(text))).toBe(true);
  });

  it.each([
    'x^2-2x-3',
    'x^2+2x',
    '(x-1)^3',
    '(x-1)^2 + x',
    '(x-1)^2 + (x+1)^2',
    '(x-1)(x+1)',
    '(x-1)^2 + 1 + 2',
    '(2x-1)^2',
    '(x-y)^2',
    'x',
    '5',
    '(x-1)^2/y',
    '(x-1)^x',
    '(x-1)',
    '(x+x)^2',
    '1 - (x)^2 + 3',
    '(3-x)^2',
    'y(x-1)^2',
  ])('rejects %s', (text) => {
    expect(isVertexForm(parse(text))).toBe(false);
  });
});
