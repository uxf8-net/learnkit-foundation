import { describe, expect, it } from 'vitest';
import type { MathNode } from './ast';
import { stripMarks } from './marks';
import { parse } from './parser';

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
