import { describe, expect, it } from 'vitest';
import { KEYS } from './keys';
import { suggest } from './suggest';

const caretIn = (text: string) => {
  const caret = text.indexOf('‸');
  return suggest(text.replace('‸', ''), caret);
};

describe('suggest', () => {
  it.each([
    ['‸', ['parens', 'sqrt', 'letter-x', 'minus', 'fraction']],
    ['2‸', ['letter-x', 'fraction', 'power2', 'plus', 'times']],
    ['x‸', ['power2', 'subscript', 'parens', 'equals', 'plus']],
    ['(x+1)‸', ['power2', 'fraction', 'times', 'equals', 'plus']],
    ['3!‸', ['power2', 'fraction', 'times', 'equals', 'plus']],
    ['x^‸', ['digit-2', 'letter-n', 'parens', 'minus']],
    ['x_‸', ['digit-2', 'letter-n', 'parens', 'minus']],
    ['x+‸', ['parens', 'sqrt', 'letter-x', 'minus', 'fraction']],
    ['x = ‸', ['parens', 'sqrt', 'letter-x', 'minus', 'fraction']],
    ['x ‸', ['parens', 'sqrt', 'letter-x', 'minus', 'fraction']],
    ['sin(‸', ['parens', 'sqrt', 'letter-x', 'minus', 'fraction']],
    ['pi‸', ['power2', 'subscript', 'parens', 'equals', 'plus']],
    ['2.‸', ['letter-x', 'fraction', 'power2', 'plus', 'times']],
    ['$‸', ['parens', 'sqrt', 'letter-x', 'minus', 'fraction']],
  ])('%s offers %j', (text, ids) => {
    expect(caretIn(text)).toEqual(ids);
  });

  it('puts the closing bracket first while one is open', () => {
    expect(caretIn('(2‸')).toEqual(['close-paren', 'letter-x', 'fraction', 'power2', 'plus']);
    expect(caretIn('sqrt(x‸')).toEqual(['close-paren', 'power2', 'subscript', 'parens', 'equals']);
    expect(caretIn('(x‸)')).toEqual(['close-paren', 'power2', 'subscript', 'parens', 'equals']);
    // Nothing is offered to close right after an operator.
    expect(caretIn('(2+‸')[0]).toBe('parens');
  });

  it('offers at most five keys', () => {
    expect(caretIn('(2‸')).toHaveLength(5);
  });

  it('only offers keys of the layout it is given', () => {
    const available = new Set(['letter-x', 'plus', 'power2']);
    expect(suggest('2', 1, available)).toEqual(['letter-x', 'power2', 'plus']);
    expect(suggest('', 0, new Set())).toEqual([]);
  });

  it('only offers keys that exist', () => {
    for (const text of ['‸', '2‸', 'x‸', '(x)‸', 'x^‸', 'x+‸', '(2‸']) {
      for (const id of caretIn(text)) expect(KEYS[id], id).toBeDefined();
    }
  });
});
