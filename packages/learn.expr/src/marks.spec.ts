import { describe, expect, it } from 'vitest';
import type { MathNode } from './ast.ts';
import { collectMarks, MARK_TONES, parseHighlights, stripMarks } from './marks.ts';
import { parse } from './parser.ts';

const hasMark = (node: unknown): boolean => JSON.stringify(node).includes('"type":"mark"');

describe('stripMarks', () => {
  it.each([
    ['@a(x) + @b(y)', 'x + y'],
    ['sqrt(@d(b^2 - 4ac))', 'sqrt(b^2 - 4ac)'],
    ['@a(x + @b(y))', 'x + y'],
    ['@m(x)^2', 'x^2'],
    ['2@m(x)/@n(y)', '2x/y'],
    ['mat(@a(1), 2; 3, @b(4))', 'mat(1, 2; 3, 4)'],
    ['sum(i=1..@n(n)) @t(a_i)', 'sum(i=1..n) a_i'],
    ['f(@m(x, y))', 'f(x, y)'],
    ['f(x, @m(y, z))', 'f(x, y, z)'],
    ['2 @m(x y)', '2 x y'],
    ['@lhs(f(x)) = @rhs(2x)', 'f(x) = 2x'],
  ])('removes the marks of %j so that it is the tree of %j', (marked, plain) => {
    expect(stripMarks(parse(marked))).toEqual(parse(plain));
  });

  it('returns a tree without marks and leaves the original alone', () => {
    const tree: MathNode = parse('@a(x) + @b(y)');
    const before = JSON.stringify(tree);
    expect(hasMark(stripMarks(tree))).toBe(false);
    expect(JSON.stringify(tree)).toBe(before);
  });

  it('keeps the marks it is told to, and strips the others', () => {
    const tree = stripMarks(parse('@a(x) + @b(@c(y) z)'), new Set(['a', 'c']));
    expect(JSON.stringify(tree)).toContain('"id":"a"');
    expect(JSON.stringify(tree)).toContain('"id":"c"');
    expect(JSON.stringify(tree)).not.toContain('"id":"b"');
    // `b` is gone, so its product is spliced into the product it stood in.
    expect(JSON.stringify(stripMarks(parse('2 @b(@c(y) z)'), new Set(['c'])))).toContain(
      '"factors":[',
    );
  });

  it('returns an equal tree when there are no marks', () => {
    const tree = parse('f(x) = 0.5x^2 + sum(i=1..n) i');
    expect(stripMarks(tree)).toEqual(tree);
  });
});

describe('collectMarks', () => {
  it('finds every mark, the outer one before the inner ones, in the order they are written', () => {
    const marks = collectMarks(parse('@a(x + @b(y)) = @c(z)'));
    expect(marks.map((m) => m.id)).toEqual(['a', 'b', 'c']);
    expect(marks[0]?.source).toBe('x + @b(y)');
  });

  it('finds the marks in every kind of node', () => {
    const marks = collectMarks(parse('sqrt(@r(x)) + mat(@m(1), 2; 3, 4) + sum(i=1..@n(n)) i'));
    expect(marks.map((m) => m.id)).toEqual(['r', 'm', 'n']);
  });

  it('returns an empty list for a formula without marks', () => {
    expect(collectMarks(parse('x + 1'))).toEqual([]);
  });
});

describe('parseHighlights', () => {
  it('reads ids separated by spaces or commas, with the accent as the default tone', () => {
    const { tones, rejected } = parseHighlights('a, b c');
    expect([...tones]).toEqual([
      ['a', 'accent'],
      ['b', 'accent'],
      ['c', 'accent'],
    ]);
    expect(rejected).toEqual([]);
  });

  it.each(MARK_TONES)('reads the tone %s', (tone) => {
    expect(parseHighlights(`m:${tone}`).tones.get('m')).toBe(tone);
  });

  it('reads an array of entries, and keeps the last tone of a repeated id', () => {
    const { tones } = parseHighlights(['a:error', 'b', 'a:success b:muted']);
    expect(tones.get('a')).toBe('success');
    expect(tones.get('b')).toBe('muted');
  });

  it.each([['a:sparkly'], ['a:error:extra'], ['1a'], ['a-'], ['-a'], [':error']])(
    'rejects %j and reports it as written',
    (entry) => {
      const { tones, rejected } = parseHighlights(entry);
      expect(tones.size).toBe(0);
      expect(rejected).toEqual([entry]);
    },
  );

  it('accepts ids with digits, underscores and hyphens inside', () => {
    expect(parseHighlights('a1 a_b a-b2').rejected).toEqual([]);
  });

  it('reads nothing from a missing or empty value', () => {
    expect(parseHighlights(undefined).tones.size).toBe(0);
    expect(parseHighlights('').tones.size).toBe(0);
    expect(parseHighlights([]).rejected).toEqual([]);
  });
});
