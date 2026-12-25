import { parse } from '@uxf8/learn.expr';
import { describe, expect, it } from 'vitest';
import { applyKey, decimalCommaHint, type EditState, isEnabled } from './edit';
import { KEYS, type KeyAction } from './keys';
import { toMathML } from './to-mathml';

// A state in one string: `‸` is the caret, `«…»` a selection.
function at(text: string): EditState {
  const caret = text.indexOf('‸');
  if (caret >= 0) return { value: text.replace('‸', ''), start: caret, end: caret };
  const from = text.indexOf('«');
  const to = text.indexOf('»');
  return { value: text.replace('«', '').replace('»', ''), start: from, end: to - 1 };
}

function show({ value, start, end }: EditState): string {
  if (start === end) return `${value.slice(0, start)}‸${value.slice(start)}`;
  return `${value.slice(0, start)}«${value.slice(start, end)}»${value.slice(end)}`;
}

const key = (id: string): KeyAction => (KEYS[id] as { action: KeyAction }).action;
const press = (text: string, id: string) => show(applyKey(at(text), key(id)));

describe('insert', () => {
  it.each([
    ['‸', 'digit-7', '7‸'],
    ['2‸', 'digit-3', '23‸'],
    ['1‸+3', 'digit-2', '12‸+3'],
    ['«ab»+c', 'letter-x', 'x‸+c'],
    ['2‸', 'point', '2.‸'],
    ['2.‸', 'digit-5', '2.5‸'],
    ['a‸', 'plus', 'a+‸'],
    ['a‸', 'space', 'a ‸'],
    ['‸', 'inf', 'inf‸'],
    ['2‸', 'greek-pi', '2pi‸'],
  ])('%s + %s gives %s', (before, id, after) => {
    expect(press(before, id)).toBe(after);
  });

  it('keeps letters apart that would read as one word', () => {
    expect(press('x‸', 'letter-i')).toBe('x i‸'); // `xi` is ξ
    expect(press('‸i', 'letter-x')).toBe('x‸ i');
    expect(press('s‸', 'letter-i')).toBe('si‸'); // `si` is not a word
    expect(press('n!‸', 'equals')).toBe('n! =‸'); // `!=` is ≠
    expect(press('x‸', 'greek-pi')).toBe('xpi‸');
  });

  it('does not add spaces where the text is already apart', () => {
    expect(press('x ‸', 'letter-i')).toBe('x i‸');
    expect(press('x‸ ', 'letter-i')).toBe('x i‸ ');
  });

  it('puts a typed relation and a number side by side', () => {
    expect(press('x‸', 'equals')).toBe('x=‸');
    expect(press('x=‸', 'digit-5')).toBe('x=5‸');
  });
});

describe('operators: powers, subscripts, postfix signs', () => {
  it.each([
    ['x‸', 'power', 'x^‸'],
    ['x‸', 'power2', 'x^2‸'],
    ['x‸', 'power3', 'x^3‸'],
    ['x‸', 'subscript', 'x_‸'],
    ['3‸', 'factorial', '3!‸'],
    ['(a+b)‸', 'power', '(a+b)^‸'],
    ['f(x)‸', 'power2', 'f(x)^2‸'],
    ['x‸+1', 'power2', 'x^2‸+1'],
    ['90‸', 'degrees', '90°‸'],
    ['5‸', 'percent', '5%‸'],
  ])('%s + %s gives %s', (before, id, after) => {
    expect(press(before, id)).toBe(after);
  });

  it.each([
    ['‸', 'power2'],
    ['2+‸', 'power'],
    ['x ‸', 'power2'],
    ['(‸', 'power'],
    ['x^2‸', 'power2'],
    ['x^2‸', 'power'],
    ['x_1‸', 'power2'],
    ['x^(n+1)‸', 'power2'],
    ['‸', 'factorial'],
  ])('%s + %s does nothing', (text, id) => {
    expect(isEnabled(at(text), key(id))).toBe(false);
    expect(press(text, id)).toBe(text);
  });

  it('allows a postfix sign after a power, and a power after a subscript', () => {
    expect(press('x^2‸', 'factorial')).toBe('x^2!‸');
    expect(isEnabled(at('x^2‸'), key('percent'))).toBe(true);
  });

  it('takes the selection out of the way', () => {
    expect(press('x«+1»', 'power2')).toBe('x^2‸');
  });
});

describe('brackets', () => {
  it.each([
    ['‸', 'parens', '(‸)'],
    ['2‸', 'parens', '2(‸)'],
    ['«a+b»', 'parens', '(a+b)‸'],
    ['(a‸)', 'close-paren', '(a)‸'],
    ['(a‸', 'close-paren', '(a)‸'],
    ['((a)‸', 'close-paren', '((a))‸'],
  ])('%s + %s gives %s', (before, id, after) => {
    expect(press(before, id)).toBe(after);
  });
});

describe('the close key', () => {
  it('does nothing where no bracket is open', () => {
    for (const text of ['a‸', '‸', '(a)‸', '(a)‸)']) {
      expect(isEnabled(at(text), key('close-paren')), text).toBe(false);
      expect(press(text, 'close-paren'), text).toBe(text);
    }
    expect(isEnabled(at('(a‸'), key('close-paren'))).toBe(true);
  });
});

describe('templates', () => {
  it.each([
    ['‸', 'sqrt', 'sqrt(‸)'],
    ['«x+1»', 'sqrt', 'sqrt(x+1)‸'],
    ['2‸', 'sqrt', '2sqrt(‸)'],
    ['‸', 'root', 'root(‸, )'],
    ['‸', 'abs', 'abs(‸)'],
    ['‸', 'fn-sin', 'sin(‸)'],
    ['«2x»', 'fn-sin', 'sin(2x)‸'],
    ['‸', 'sum', 'sum(i=1..n) ‸'],
    ['‸', 'prod', 'prod(i=1..n) ‸'],
    ['‸', 'int', 'int(0..1) ‸ dx'],
    ['‸', 'lim', 'lim(x->0) ‸'],
    ['‸', 'binom', 'binom(‸, )'],
  ])('%s + %s gives %s', (before, id, after) => {
    expect(press(before, id)).toBe(after);
  });

  it('every template is a formula once its holes are filled', () => {
    for (const [id, filled] of [
      ['sqrt', 'sqrt(2)'],
      ['root', 'root(3, 8)'],
      ['abs', 'abs(x)'],
      ['fn-sin', 'sin(x)'],
      ['sum', 'sum(i=1..n) i'],
      ['prod', 'prod(i=1..n) i'],
      ['int', 'int(0..1) x dx'],
      ['lim', 'lim(x->0) x'],
      ['binom', 'binom(5, 2)'],
    ] as const) {
      expect(() => parse(filled), id).not.toThrow();
    }
  });
});

describe('the fraction key', () => {
  it.each([
    // The operand written together before the caret becomes the numerator.
    ['3x‸', '3x/‸'],
    ['(a+b)‸', '(a+b)/‸'],
    ['x^2‸', 'x^2/‸'],
    ['a+3x‸', 'a+3x/‸'],
    ['sin(x)‸', 'sin(x)/‸'],
    ['-b‸', '-b/‸'],
    ['2(x+1)‸', '2(x+1)/‸'],
    ['n!‸', 'n!/‸'],
    ['x=‸3', 'x=frac(‸, )3'],
    // With a selection: it is put in brackets over an empty denominator.
    ['«a+b»', '(a+b)/(‸)'],
    // Otherwise the explicit form.
    ['‸', 'frac(‸, )'],
    ['a+‸', 'a+frac(‸, )'],
    ['1/2 ‸', '1/2 frac(‸, )'],
  ])('%s gives %s', (before, after) => {
    expect(press(before, 'fraction')).toBe(after);
  });

  it('writes a formula that means what was meant', () => {
    const same = (typed: string, explicit: string) =>
      expect(toMathML(parse(typed))).toBe(toMathML(parse(explicit)));
    same('3x/2', 'frac(3x, 2)');
    same('(a+b)/2', 'frac(a+b, 2)');
    same('frac(1, 2)', '1/2');
    // The result of each case, completed with a denominator.
    const completed = (text: string, add: string) => {
      const r = applyKey(at(text), key('fraction'));
      return r.value.slice(0, r.start) + add + r.value.slice(r.start);
    };
    same(completed('3x‸', '2'), '3x/2');
    same(completed('«a+b»', 'c+d').replace('()', ''), '(a+b)/(c+d)');
  });

  it('is not fooled by text the tokenizer cannot read', () => {
    expect(press('2.‸', 'fraction')).toBe('2.frac(‸, )');
  });
});

describe('backspace', () => {
  it.each([
    ['ab‸', 'a‸'],
    ['‸', '‸'],
    ['a‸b', '‸b'],
    ['123‸', '12‸'],
    ['alpha‸', '‸'],
    ['2alpha‸', '2‸'],
    ['sin‸', '‸'],
    ['a <=‸', 'a ‸'],
    ['x +-‸', 'x ‸'],
    ['a ‸', 'a‸'],
    ['(x)‸', '(x‸'],
    ['2.‸', '2‸'],
    ['«ab»c', '‸c'],
    // A bracket with the word in front of it goes with it, and with its empty partner.
    ['sqrt(‸)', '‸'],
    ['sin(‸)', '‸'],
    ['(‸)', '‸'],
    ['2(‸)', '2‸'],
    ['@m(‸)', '‸'],
    ['sqrt(x‸)', 'sqrt(‸)'],
    ['sqrt(x)‸', 'sqrt(x‸'],
    ['f(‸x)', 'f‸x)'],
  ])('%s gives %s', (before, after) => {
    expect(press(before, 'backspace')).toBe(after);
  });

  it('says what it removed', () => {
    expect(applyKey(at('2alpha‸'), key('backspace')).removed).toBe('alpha');
    expect(applyKey(at('sqrt(‸)'), key('backspace')).removed).toBe('sqrt()');
    expect(applyKey(at('‸'), key('backspace')).removed).toBe('');
    expect(applyKey(at('a«bc»'), key('backspace')).removed).toBe('bc');
  });

  it('reports whether it can do anything', () => {
    expect(isEnabled(at('‸'), key('backspace'))).toBe(false);
    expect(isEnabled(at('a‸'), key('backspace'))).toBe(true);
    expect(isEnabled(at('«a»'), key('backspace'))).toBe(true);
  });
});

describe('forward delete', () => {
  it.each([
    ['‸alpha', '‸'],
    ['‸alpha x', '‸ x'],
    ['‸123', '‸23'],
    ['a‸ b', 'a‸b'],
    ['a‸', 'a‸'],
    ['«ab»c', '‸c'],
    ['‸<= b', '‸ b'],
  ])('%s gives %s', (before, after) => {
    expect(show(applyKey(at(before), { type: 'delete' }))).toBe(after);
  });

  it('reports whether it can do anything', () => {
    expect(isEnabled(at('a‸'), { type: 'delete' })).toBe(false);
    expect(isEnabled(at('‸a'), { type: 'delete' })).toBe(true);
  });
});

describe('moving', () => {
  it.each([
    ['alpha‸', 'left', '‸alpha'],
    ['a +‸', 'left', 'a ‸+'],
    ['12‸', 'left', '1‸2'],
    ['a ‸b', 'left', '‸a b'],
    ['‸a', 'left', '‸a'],
    ['a«bc»d', 'left', 'a‸bcd'],
    ['‸alpha b', 'right', 'alpha‸ b'],
    ['‸12', 'right', '1‸2'],
    ['a‸ b', 'right', 'a b‸'],
    ['a‸', 'right', 'a‸'],
    ['a«bc»d', 'right', 'abc‸d'],
    ['a<=‸', 'left', 'a‸<='],
    ['‸a<=', 'right', 'a‸<='],
    ['ab‸', 'start', '‸ab'],
    ['‸ab', 'end', 'ab‸'],
    ['2.‸', 'left', '2‸.'],
  ] as const)('%s, %s gives %s', (before, direction, after) => {
    expect(show(applyKey(at(before), { type: direction }))).toBe(after);
  });

  it('reports whether it can move', () => {
    expect(isEnabled(at('‸a'), { type: 'left' })).toBe(false);
    expect(isEnabled(at('a‸'), { type: 'left' })).toBe(true);
    expect(isEnabled(at('a‸'), { type: 'right' })).toBe(false);
    expect(isEnabled(at('‸a'), { type: 'right' })).toBe(true);
    expect(isEnabled(at('«a»'), { type: 'right' })).toBe(true);
    expect(isEnabled(at('‸a'), { type: 'start' })).toBe(false);
    expect(isEnabled(at('a‸'), { type: 'end' })).toBe(false);
  });
});

describe('clear and enter', () => {
  it('clears, and says what was there', () => {
    const r = applyKey(at('x^2‸'), key('clear'));
    expect(show(r)).toBe('‸');
    expect(r.removed).toBe('x^2');
    expect(isEnabled(at('‸'), key('clear'))).toBe(false);
    expect(isEnabled(at('a‸'), key('clear'))).toBe(true);
  });

  it('enter changes nothing', () => {
    expect(press('x‸', 'enter')).toBe('x‸');
    expect(press('«x»', 'enter')).toBe('«x»');
  });
});

describe('states that are not tidy', () => {
  it('swaps a backwards selection and clamps one that is out of range', () => {
    expect(show(applyKey({ value: 'abc', start: 2, end: 0 }, key('digit-1')))).toBe('1‸c');
    expect(show(applyKey({ value: 'ab', start: 5, end: -1 }, key('letter-x')))).toBe('x‸');
  });

  it('works on text the tokenizer rejects', () => {
    expect(press('$‸', 'digit-1')).toBe('$1‸');
    expect(press('$‸', 'backspace')).toBe('‸');
    expect(press('‸$', 'right')).toBe('$‸');
    expect(press('$‸', 'left')).toBe('‸$');
    expect(press('1.2.3‸', 'left')).toBe('1.2.‸3');
  });
});

describe('decimalCommaHint', () => {
  it.each([
    ['0,5', '0,5', '0.5'],
    ['x = 1,5', '1,5', '1.5'],
    ['f(1,2)', '1,2', '1.2'],
    ['3x + 12,75', '2,7', '2.7'],
  ])('finds the comma in %s', (value, found, example) => {
    expect(decimalCommaHint(value)).toEqual({ found, example });
  });

  it.each([['x = 1, y = 2'], ['0.5'], [''], ['a,b'], ['1 ,5']])('has no hint for %j', (value) => {
    expect(decimalCommaHint(value)).toBeUndefined();
  });
});
