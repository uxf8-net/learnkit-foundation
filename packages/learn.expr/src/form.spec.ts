import { describe, expect, it } from 'vitest';
import { isDecimal, isExpanded, isInteger, isLowestTerms, isReducible } from './form.ts';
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
