import { describe, expect, it } from 'vitest';
import { MathSyntaxError } from './errors.ts';
import { COMMANDS, FUNCTIONS, GREEK_LETTERS, tokenize } from './tokenizer.ts';

/** The tokens as "type:value", without the closing `eof`, which has its own test. */
const lex = (input: string) =>
  tokenize(input)
    .slice(0, -1)
    .map((t) => `${t.type}:${t.value}`);

describe('tokenize', () => {
  it('splits the reference equation', () => {
    expect(lex('f(x) = 0.5x^2 + 2x - 1/2')).toEqual([
      'variable:f',
      'open:(',
      'variable:x',
      'close:)',
      'relation:=',
      'number:0.5',
      'variable:x',
      'operator:^',
      'number:2',
      'operator:+',
      'number:2',
      'variable:x',
      'operator:-',
      'number:1',
      'operator:/',
      'number:2',
    ]);
  });

  it('always ends with an eof token at the end of the input', () => {
    expect(tokenize('x')).toEqual([
      { type: 'variable', value: 'x', start: 0, end: 1 },
      { type: 'eof', value: '', start: 1, end: 1 },
    ]);
    expect(tokenize('')).toEqual([{ type: 'eof', value: '', start: 0, end: 0 }]);
    expect(tokenize('  ')).toEqual([{ type: 'eof', value: '', start: 2, end: 2 }]);
  });

  it('records where each token sits in the input', () => {
    const [two, plus, xs] = tokenize(' 12 + xs');
    expect(two).toMatchObject({ start: 1, end: 3 });
    expect(plus).toMatchObject({ start: 4, end: 5 });
    expect(xs).toMatchObject({ start: 6, end: 7 });
  });

  describe('numbers', () => {
    it.each([
      ['7', ['number:7']],
      ['42', ['number:42']],
      ['0.5', ['number:0.5']],
      ['.5', ['number:.5']],
      ['3.14159', ['number:3.14159']],
    ])('reads %s', (input, expected) => {
      expect(lex(input)).toEqual(expected);
    });

    it('does not take a trailing dot as a decimal point', () => {
      expect(lex('1..5')).toEqual(['number:1', 'range:..', 'number:5']);
    });

    it('rejects a second decimal point', () => {
      expect(() => tokenize('1.2.3')).toThrow(MathSyntaxError);
      expect(() => tokenize('1.2.3')).toThrow('position 3');
    });

    it('rejects a lone dot', () => {
      expect(() => tokenize('1. + 2')).toThrow('Unexpected character "." at position 1');
    });
  });

  describe('operators and relations', () => {
    it.each([
      ['+', 'operator:+'],
      ['-', 'operator:-'],
      ['−', 'operator:-'],
      ['*', 'operator:·'],
      ['·', 'operator:·'],
      ['cdot', 'operator:·'],
      ['×', 'operator:×'],
      ['times', 'operator:×'],
      ['÷', 'operator:÷'],
      ['div', 'operator:÷'],
      ['/', 'operator:/'],
      ['^', 'operator:^'],
      ['_', 'operator:_'],
      ['mod', 'operator:mod'],
      ['+-', 'operator:±'],
      ['±', 'operator:±'],
      ['-+', 'operator:∓'],
      ['∓', 'operator:∓'],
      ['=', 'relation:='],
      ['<', 'relation:<'],
      ['>', 'relation:>'],
      ['<=', 'relation:≤'],
      ['≤', 'relation:≤'],
      ['>=', 'relation:≥'],
      ['≥', 'relation:≥'],
      ['!=', 'relation:≠'],
      ['≠', 'relation:≠'],
      ['~=', 'relation:≈'],
      ['≈', 'relation:≈'],
      ['->', 'relation:→'],
      ['→', 'relation:→'],
      ['=>', 'relation:⇒'],
      ['⇒', 'relation:⇒'],
      ['<=>', 'relation:⇔'],
      ['⇔', 'relation:⇔'],
      [':=', 'relation::='],
    ])('reads %s as %s', (input, expected) => {
      expect(lex(input)).toEqual([expected]);
    });

    it('prefers the longest symbol', () => {
      expect(lex('a<=>b')).toEqual(['variable:a', 'relation:⇔', 'variable:b']);
      expect(lex('a<=b')).toEqual(['variable:a', 'relation:≤', 'variable:b']);
      expect(lex('a+-b')).toEqual(['variable:a', 'operator:±', 'variable:b']);
    });

    it('keeps a minus before a comparison separate', () => {
      expect(lex('x<-1')).toEqual(['variable:x', 'relation:<', 'operator:-', 'number:1']);
    });

    it('reads != as "not equal", and a factorial followed by a space as a factorial', () => {
      expect(lex('a != b')).toEqual(['variable:a', 'relation:≠', 'variable:b']);
      expect(lex('n! = 6')).toEqual(['variable:n', 'postfix:!', 'relation:=', 'number:6']);
    });
  });

  describe('postfix', () => {
    it.each([
      ['!', 'postfix:!'],
      ["'", "postfix:'"],
      ['′', "postfix:'"],
      ['°', 'postfix:°'],
      ['%', 'postfix:%'],
    ])('reads %s', (input, expected) => {
      expect(lex(input)).toEqual([expected]);
    });

    it('reads a derivative, an angle and a percentage', () => {
      expect(lex("f'(x)")).toEqual(['variable:f', "postfix:'", 'open:(', 'variable:x', 'close:)']);
      expect(lex('90°')).toEqual(['number:90', 'postfix:°']);
      expect(lex('5%')).toEqual(['number:5', 'postfix:%']);
    });
  });

  describe('brackets and separators', () => {
    it('reads every kind of bracket', () => {
      expect(lex('([{}])')).toEqual([
        'open:(',
        'open:[',
        'open:{',
        'close:}',
        'close:]',
        'close:)',
      ]);
    });

    it('leaves a bar for the parser to place', () => {
      expect(lex('|x|')).toEqual(['bar:|', 'variable:x', 'bar:|']);
    });

    it('reads commas, semicolons and ranges', () => {
      expect(lex('1,2;3..4')).toEqual([
        'number:1',
        'comma:,',
        'number:2',
        'semicolon:;',
        'number:3',
        'range:..',
        'number:4',
      ]);
    });
  });

  describe('letters and words', () => {
    it('reads single letters as variables, whatever the case', () => {
      expect(lex('xA')).toEqual(['variable:x', 'variable:A']);
    });

    it('splits implicit products into single letters', () => {
      expect(lex('ab')).toEqual(['variable:a', 'variable:b']);
      expect(lex('2ab')).toEqual(['number:2', 'variable:a', 'variable:b']);
    });

    it('reads non-ascii letters as variables', () => {
      expect(lex('ä')).toEqual(['variable:ä']);
    });

    it('reads greek names and glyphs as the same token', () => {
      expect(lex('alpha')).toEqual(['greek:alpha']);
      expect(lex('α')).toEqual(['greek:alpha']);
      expect(lex('Omega')).toEqual(['greek:Omega']);
      expect(lex('Ω')).toEqual(['greek:Omega']);
      expect(lex('2pi r')).toEqual(['number:2', 'greek:pi', 'variable:r']);
    });

    it('keeps greek names case sensitive', () => {
      expect(lex('Gamma gamma')).toEqual(['greek:Gamma', 'greek:gamma']);
      // There's no "ALPHA", so it's five letters.
      expect(lex('ALPHA')).toHaveLength(5);
    });

    it('reads a glyph for every greek name', () => {
      for (const [name, glyph] of Object.entries(GREEK_LETTERS)) {
        expect(lex(glyph)).toEqual([`greek:${name}`]);
        expect(lex(name)).toEqual([`greek:${name}`]);
      }
    });

    it('reads every function name as a function', () => {
      for (const name of FUNCTIONS) expect(lex(name)).toEqual([`function:${name}`]);
    });

    it('reads every command as a command', () => {
      for (const name of COMMANDS) expect(lex(name)).toEqual([`command:${name}`]);
    });

    it('splits a function from its argument without a space', () => {
      expect(lex('sinx')).toEqual(['function:sin', 'variable:x']);
      expect(lex('2sin(x)')).toEqual([
        'number:2',
        'function:sin',
        'open:(',
        'variable:x',
        'close:)',
      ]);
    });

    it('prefers the longest word', () => {
      expect(lex('arcsin')).toEqual(['function:arcsin']);
      expect(lex('sinh')).toEqual(['function:sinh']);
      expect(lex('sin')).toEqual(['function:sin']);
    });

    it('reads infinity as a constant, as a word or a glyph', () => {
      expect(lex('inf')).toEqual(['constant:inf']);
      expect(lex('∞')).toEqual(['constant:inf']);
    });

    it('reads a word that starts inside a longer run of letters', () => {
      expect(lex('xsin')).toEqual(['variable:x', 'function:sin']);
    });

    it('reads a space as the way to split letters that would spell a word', () => {
      expect(lex('xi')).toEqual(['greek:xi']);
      expect(lex('x i')).toEqual(['variable:x', 'variable:i']);
      expect(lex('x_i')).toEqual(['variable:x', 'operator:_', 'variable:i']);
    });
  });

  describe('larger expressions', () => {
    it('reads a sum', () => {
      expect(lex('sum(i=1..n) i^2')).toEqual([
        'command:sum',
        'open:(',
        'variable:i',
        'relation:=',
        'number:1',
        'range:..',
        'variable:n',
        'close:)',
        'variable:i',
        'operator:^',
        'number:2',
      ]);
    });

    it('reads an integral', () => {
      expect(lex('int(0..1) x^2 dx')).toEqual([
        'command:int',
        'open:(',
        'number:0',
        'range:..',
        'number:1',
        'close:)',
        'variable:x',
        'operator:^',
        'number:2',
        'variable:d',
        'variable:x',
      ]);
    });

    it('reads a matrix', () => {
      expect(lex('mat(1,2;3,4)')).toEqual([
        'command:mat',
        'open:(',
        'number:1',
        'comma:,',
        'number:2',
        'semicolon:;',
        'number:3',
        'comma:,',
        'number:4',
        'close:)',
      ]);
    });

    it('reads a limit', () => {
      expect(lex('lim(x->0) sin(x)/x')).toEqual([
        'function:lim',
        'open:(',
        'variable:x',
        'relation:→',
        'number:0',
        'close:)',
        'function:sin',
        'open:(',
        'variable:x',
        'close:)',
        'operator:/',
        'variable:x',
      ]);
    });
  });

  describe('marks', () => {
    it.each([
      ['@a(x)', ['mark:a', 'open:(', 'variable:x', 'close:)']],
      ['@disc', ['mark:disc']],
      ['@step-2 @a_1 @B', ['mark:step-2', 'mark:a_1', 'mark:B']],
      // The id stops before a trailing `-` or `_`, which then is an operator.
      ['@a-(x)', ['mark:a', 'operator:-', 'open:(', 'variable:x', 'close:)']],
      ['@a_', ['mark:a', 'operator:_']],
      ['@a+b', ['mark:a', 'operator:+', 'variable:b']],
    ])('reads %j', (input, expected) => {
      expect(lex(input)).toEqual(expected);
    });

    it('records where the mark starts and ends', () => {
      expect(tokenize('x + @disc(y)')[2]).toMatchObject({ type: 'mark', start: 4, end: 9 });
    });

    it.each([['@'], ['@1'], ['@ a'], ['@(x)'], ['@_a'], ['x @']])('rejects %j', (input) => {
      expect(() => tokenize(input)).toThrow('Expected a name after "@"');
    });
  });

  describe('errors', () => {
    it.each(['$', '#', '&', '\\', '?', 'x = 1 $ 2'])('rejects %j', (input) => {
      expect(() => tokenize(input)).toThrow(MathSyntaxError);
    });

    it('says which character it stopped at, and where', () => {
      try {
        tokenize('x + $');
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(MathSyntaxError);
        expect((error as MathSyntaxError).position).toBe(4);
        expect((error as MathSyntaxError).message).toBe('Unexpected character "$" at position 4');
        expect((error as MathSyntaxError).name).toBe('MathSyntaxError');
      }
    });
  });
});
