import { parse } from '@uxf8/learn.expr';
import { describe, expect, it } from 'vitest';
import { toMathML } from './to-mathml';

const MATH_OPEN = '<math xmlns="http://www.w3.org/1998/Math/MathML" display="inline">';

/** The markup inside `<math>` for an expression. */
const ml = (input: string): string => {
  const out = toMathML(parse(input));
  expect(out.startsWith(MATH_OPEN)).toBe(true);
  expect(out.endsWith('</math>')).toBe(true);
  return out.slice(MATH_OPEN.length, -'</math>'.length);
};

/** The markup without the wrapper rows of marks. */
function withoutMarks(markup: string): string {
  const stack: boolean[] = [];
  return markup.replace(/<(\/?)([a-z]+)([^>]*)>/g, (tag, closing: string, _name, attrs: string) => {
    if (closing) return stack.pop() ? '' : tag;
    const isMark = attrs.includes('data-mark=');
    stack.push(isMark);
    return isMark ? '' : tag;
  });
}

const IT = '<mo>⁢</mo>';
const AF = (rspace: string) => `<mo lspace="0" rspace="${rspace}">⁡</mo>`;

/** Whether every tag closes in order. MathML in HTML would otherwise render something else. */
function isBalanced(markup: string): boolean {
  const stack: string[] = [];
  for (const [, closing, name] of markup.matchAll(/<(\/?)([a-z]+)[^>]*>/g)) {
    if (!closing) stack.push(name as string);
    else if (stack.pop() !== name) return false;
  }
  return stack.length === 0;
}

describe('toMathML', () => {
  describe('the math element', () => {
    it('is inline by default and can be block', () => {
      expect(toMathML(parse('x'))).toBe(`${MATH_OPEN}<mi>x</mi></math>`);
      expect(toMathML(parse('x'), { display: 'block' })).toBe(
        '<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mi>x</mi></math>',
      );
    });
  });

  describe('atoms', () => {
    it.each([
      ['42', '<mn>42</mn>'],
      ['0.5', '<mn>0.5</mn>'],
      ['x', '<mi>x</mi>'],
      ['α', '<mi>α</mi>'],
      ['Omega', '<mi>Ω</mi>'],
      ['pi', '<mi>π</mi>'],
      ['inf', '<mi>∞</mi>'],
    ])('%s', (input, expected) => {
      expect(ml(input)).toBe(expected);
    });
  });

  describe('operators', () => {
    it.each([
      ['a + b', '<mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow>'],
      ['a - b', '<mrow><mi>a</mi><mo>−</mo><mi>b</mi></mrow>'],
      ['a +- b', '<mrow><mi>a</mi><mo>±</mo><mi>b</mi></mrow>'],
      ['a -+ b', '<mrow><mi>a</mi><mo>∓</mo><mi>b</mi></mrow>'],
      ['a * b', '<mrow><mi>a</mi><mo>⋅</mo><mi>b</mi></mrow>'],
      ['a times b', '<mrow><mi>a</mi><mo>×</mo><mi>b</mi></mrow>'],
      ['a div b', '<mrow><mi>a</mi><mo>÷</mo><mi>b</mi></mrow>'],
      ['a = b', '<mrow><mi>a</mi><mo>=</mo><mi>b</mi></mrow>'],
      ['a <= b', '<mrow><mi>a</mi><mo>≤</mo><mi>b</mi></mrow>'],
      ['a != b', '<mrow><mi>a</mi><mo>≠</mo><mi>b</mi></mrow>'],
      ['x -> 0', '<mrow><mi>x</mi><mo>→</mo><mn>0</mn></mrow>'],
      ['x := 1', '<mrow><mi>x</mi><mo>≔</mo><mn>1</mn></mrow>'],
    ])('%s', (input, expected) => {
      expect(ml(input)).toBe(expected);
    });

    it('spaces "mod" itself, since the operator dictionary has no entry for a word', () => {
      expect(ml('a mod n')).toBe(
        '<mrow><mi>a</mi><mo lspace="0.2778em" rspace="0.2778em">mod</mo><mi>n</mi></mrow>',
      );
    });

    it('draws a sign as a prefix in a row of its own', () => {
      expect(ml('-x')).toBe('<mrow><mo>−</mo><mi>x</mi></mrow>');
      expect(ml('a - -b')).toBe(
        '<mrow><mi>a</mi><mo>−</mo><mrow><mo>−</mo><mi>b</mi></mrow></mrow>',
      );
    });

    it('draws a chain as one flat row', () => {
      expect(ml('a + b - c + d')).toBe(
        '<mrow><mi>a</mi><mo>+</mo><mi>b</mi><mo>−</mo><mi>c</mi><mo>+</mo><mi>d</mi></mrow>',
      );
      expect(ml('a < b < c')).toBe(
        '<mrow><mi>a</mi><mo>&lt;</mo><mi>b</mi><mo>&lt;</mo><mi>c</mi></mrow>',
      );
    });

    it('keeps a product inside a sum as its own row', () => {
      expect(ml('a + b * c')).toBe(
        '<mrow><mi>a</mi><mo>+</mo><mrow><mi>b</mi><mo>⋅</mo><mi>c</mi></mrow></mrow>',
      );
    });

    it('keeps a sum and the product it contains apart on the left, too', () => {
      expect(ml('a * b + c')).toBe(
        '<mrow><mrow><mi>a</mi><mo>⋅</mo><mi>b</mi></mrow><mo>+</mo><mi>c</mi></mrow>',
      );
    });

    it('draws a chain of products flat', () => {
      expect(ml('a * b times c')).toBe(
        '<mrow><mi>a</mi><mo>⋅</mo><mi>b</mi><mo>×</mo><mi>c</mi></mrow>',
      );
    });

    it('escapes what would be markup', () => {
      expect(ml('a > b')).toBe('<mrow><mi>a</mi><mo>&gt;</mo><mi>b</mi></mrow>');
    });
  });

  describe('implicit multiplication', () => {
    it('puts an invisible times between the factors', () => {
      expect(ml('2x')).toBe(`<mrow><mn>2</mn>${IT}<mi>x</mi></mrow>`);
      expect(ml('2ab')).toBe(`<mrow><mn>2</mn>${IT}<mi>a</mi>${IT}<mi>b</mi></mrow>`);
    });
  });

  describe('fractions', () => {
    it('draws a fraction', () => {
      expect(ml('1/2')).toBe('<mfrac><mn>1</mn><mn>2</mn></mfrac>');
    });

    it('draws a composite numerator and denominator as rows', () => {
      expect(ml('(a+b)/(c+d)')).toBe(
        '<mfrac><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow><mrow><mi>c</mi><mo>+</mo><mi>d</mi></mrow></mfrac>',
      );
    });

    it('draws a fraction in a fraction', () => {
      expect(ml('a/b/c')).toBe('<mfrac><mfrac><mi>a</mi><mi>b</mi></mfrac><mi>c</mi></mfrac>');
    });
  });

  describe('scripts', () => {
    it.each([
      ['x^2', '<msup><mi>x</mi><mn>2</mn></msup>'],
      ['x_1', '<msub><mi>x</mi><mn>1</mn></msub>'],
      ['x_1^2', '<msubsup><mi>x</mi><mn>1</mn><mn>2</mn></msubsup>'],
      ['x^2_1', '<msubsup><mi>x</mi><mn>1</mn><mn>2</mn></msubsup>'],
      ['x^(n+1)', '<msup><mi>x</mi><mrow><mi>n</mi><mo>+</mo><mn>1</mn></mrow></msup>'],
      ['x^-1', '<msup><mi>x</mi><mrow><mo>−</mo><mn>1</mn></mrow></msup>'],
      ['a_(i,j)', '<msub><mi>a</mi><mrow><mi>i</mi><mo>,</mo><mi>j</mi></mrow></msub>'],
    ])('%s', (input, expected) => {
      expect(ml(input)).toBe(expected);
    });

    it('puts the scripts on a bracket', () => {
      expect(ml('(x+1)^2')).toBe(
        '<msup><mrow><mo>(</mo><mrow><mi>x</mi><mo>+</mo><mn>1</mn></mrow><mo>)</mo></mrow><mn>2</mn></msup>',
      );
    });
  });

  describe('roots', () => {
    it('draws a square root and an nth root', () => {
      expect(ml('sqrt(x)')).toBe('<msqrt><mi>x</mi></msqrt>');
      expect(ml('sqrt(x+1)')).toBe('<msqrt><mrow><mi>x</mi><mo>+</mo><mn>1</mn></mrow></msqrt>');
      // The radicand comes first in mroot, then the index.
      expect(ml('root(3, x)')).toBe('<mroot><mi>x</mi><mn>3</mn></mroot>');
    });
  });

  describe('brackets', () => {
    it('keeps each bracket in a row of its own, so it stretches', () => {
      expect(ml('(x)')).toBe('<mrow><mo>(</mo><mi>x</mi><mo>)</mo></mrow>');
      expect(ml('[x]')).toBe('<mrow><mo>[</mo><mi>x</mi><mo>]</mo></mrow>');
      expect(ml('{x}')).toBe('<mrow><mo>{</mo><mi>x</mi><mo>}</mo></mrow>');
    });

    it('draws an interval with different brackets', () => {
      expect(ml('[0, 1)')).toBe(
        '<mrow><mo>[</mo><mrow><mn>0</mn><mo>,</mo><mn>1</mn></mrow><mo>)</mo></mrow>',
      );
    });

    it('draws a list at the top level', () => {
      expect(ml('x = 1, y = 2')).toBe(
        '<mrow><mrow><mi>x</mi><mo>=</mo><mn>1</mn></mrow><mo>,</mo><mrow><mi>y</mi><mo>=</mo><mn>2</mn></mrow></mrow>',
      );
    });

    it('draws absolute values as bars', () => {
      expect(ml('|x|')).toBe('<mrow><mo>|</mo><mi>x</mi><mo>|</mo></mrow>');
      expect(ml('abs(x)')).toBe(ml('|x|'));
    });
  });

  describe('calls and functions', () => {
    it('applies a letter to its arguments', () => {
      expect(ml('f(x)')).toBe(
        `<mrow><mi>f</mi>${AF('0')}<mrow><mo>(</mo><mi>x</mi><mo>)</mo></mrow></mrow>`,
      );
      expect(ml('f(x, y)')).toBe(
        `<mrow><mi>f</mi>${AF('0')}<mrow><mo>(</mo><mrow><mi>x</mi><mo>,</mo><mi>y</mi></mrow><mo>)</mo></mrow></mrow>`,
      );
    });

    it('draws a derivative as a prime on the letter', () => {
      expect(ml("f'(x)")).toBe(
        `<mrow><msup><mi>f</mi><mo>′</mo></msup>${AF('0')}<mrow><mo>(</mo><mi>x</mi><mo>)</mo></mrow></mrow>`,
      );
      expect(ml("f_1'")).toBe('<msubsup><mi>f</mi><mn>1</mn><mo>′</mo></msubsup>');
    });

    it('draws a function name upright, applied to its argument', () => {
      expect(ml('sin(x)')).toBe(
        `<mrow><mi>sin</mi>${AF('0')}<mrow><mo>(</mo><mi>x</mi><mo>)</mo></mrow></mrow>`,
      );
    });

    it('leaves a thin space when there are no brackets', () => {
      expect(ml('sin x')).toBe(`<mrow><mi>sin</mi>${AF('0.1667em')}<mi>x</mi></mrow>`);
    });

    it('draws a bare function name by itself', () => {
      expect(ml('sin')).toBe('<mi>sin</mi>');
    });

    it('puts a subscript or exponent on the name, not the argument', () => {
      expect(ml('sin^2(x)')).toContain('<msup><mi>sin</mi><mn>2</mn></msup>');
      expect(ml('log_2(x)')).toContain('<msub><mi>log</mi><mn>2</mn></msub>');
      expect(ml('log_2^3 x')).toContain('<msubsup><mi>log</mi><mn>2</mn><mn>3</mn></msubsup>');
    });

    it('draws several arguments', () => {
      expect(ml('max(a, b)')).toBe(
        `<mrow><mi>max</mi>${AF('0')}<mrow><mo>(</mo><mrow><mi>a</mi><mo>,</mo><mi>b</mi></mrow><mo>)</mo></mrow></mrow>`,
      );
    });
  });

  describe('postfix', () => {
    it('draws a factorial and an angle tight against the operand', () => {
      expect(ml('n!')).toBe('<mrow><mi>n</mi><mo lspace="0" rspace="0">!</mo></mrow>');
      expect(ml('90°')).toBe('<mrow><mn>90</mn><mo lspace="0" rspace="0">°</mo></mrow>');
    });

    it('sets a percent sign off by a thin space', () => {
      expect(ml('5%')).toBe('<mrow><mn>5</mn><mo lspace="0.1667em" rspace="0">%</mo></mrow>');
    });

    it('draws a prime as a superscript', () => {
      expect(ml("f'")).toBe('<msup><mi>f</mi><mo>′</mo></msup>');
    });

    it('draws a prime on a letter that has an exponent beside it', () => {
      expect(ml("f^2'")).toBe('<msup><msup><mi>f</mi><mn>2</mn></msup><mo>′</mo></msup>');
    });
  });

  describe('sums, products and integrals', () => {
    it('puts the limits of a sum above and below', () => {
      expect(ml('sum(i=1..n) i')).toBe(
        '<mrow><munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover><mi>i</mi></mrow>',
      );
      expect(ml('prod(i=1..n) i')).toContain('<munderover><mo>∏</mo>');
    });

    it('handles a sum with one limit or none', () => {
      expect(ml('sum_(i=1) i')).toBe(
        '<mrow><munder><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow></munder><mi>i</mi></mrow>',
      );
      expect(ml('sum^n i')).toBe('<mrow><mover><mo>∑</mo><mi>n</mi></mover><mi>i</mi></mrow>');
      expect(ml('sum i')).toBe('<mrow><mo>∑</mo><mi>i</mi></mrow>');
    });

    it('draws a sum without a body', () => {
      expect(ml('sum')).toBe('<mrow><mo>∑</mo></mrow>');
    });

    it('puts the limits of an integral beside the sign', () => {
      expect(ml('int(0..1) x dx')).toBe(
        '<mrow><msubsup><mo>∫</mo><mn>0</mn><mn>1</mn></msubsup>' +
          '<mspace width="0.1667em"></mspace><mi>x</mi>' +
          '<mspace width="0.1667em"></mspace><mi mathvariant="normal">d</mi><mi>x</mi></mrow>',
      );
    });

    it('handles an integral with one limit or none', () => {
      expect(ml('int_0 x')).toContain('<msub><mo>∫</mo><mn>0</mn></msub>');
      expect(ml('int^1 x')).toContain('<msup><mo>∫</mo><mn>1</mn></msup>');
      expect(ml('int x')).toContain('<mo>∫</mo>');
    });

    it('sets the d upright, and a greek differential in the same way', () => {
      expect(ml('int x dtheta')).toContain('<mi mathvariant="normal">d</mi><mi>θ</mi>');
    });

    it('draws an integral without a body', () => {
      expect(ml('int dx')).toBe(
        '<mrow><mo>∫</mo><mspace width="0.1667em"></mspace><mi mathvariant="normal">d</mi><mi>x</mi></mrow>',
      );
    });
  });

  describe('limits', () => {
    it('puts the condition beneath, as a movable limit', () => {
      expect(ml('lim(x->0) x')).toBe(
        '<mrow><munder><mo movablelimits="true" lspace="0" rspace="0.1667em">lim</mo>' +
          '<mrow><mi>x</mi><mo>→</mo><mn>0</mn></mrow></munder><mi>x</mi></mrow>',
      );
    });

    it('handles a limit without a condition or a body', () => {
      expect(ml('lim x')).toBe('<mrow><mi>lim</mi><mi>x</mi></mrow>');
      expect(ml('lim')).toBe('<mi>lim</mi>');
      expect(ml('lim(x->0)')).toContain('<munder>');
      expect(ml('lim(x->0)')).not.toContain('<mrow><munder>');
    });
  });

  describe('binomials, vectors and matrices', () => {
    it('draws a binomial as a fraction without a line', () => {
      expect(ml('binom(n, k)')).toBe(
        '<mrow><mo>(</mo><mfrac linethickness="0"><mi>n</mi><mi>k</mi></mfrac><mo>)</mo></mrow>',
      );
    });

    it('draws a vector with an arrow above', () => {
      expect(ml('vec(v)')).toBe(
        '<mover accent="true"><mi>v</mi><mo stretchy="true">→</mo></mover>',
      );
    });

    it('draws a matrix as a table inside brackets', () => {
      expect(ml('mat(1, 2; 3, 4)')).toBe(
        '<mrow><mo>(</mo><mtable>' +
          '<mtr><mtd><mn>1</mn></mtd><mtd><mn>2</mn></mtd></mtr>' +
          '<mtr><mtd><mn>3</mn></mtd><mtd><mn>4</mn></mtd></mtr>' +
          '</mtable><mo>)</mo></mrow>',
      );
    });

    it('draws a matrix in square brackets', () => {
      expect(ml('mat[1; 2]')).toBe(
        '<mrow><mo>[</mo><mtable>' +
          '<mtr><mtd><mn>1</mn></mtd></mtr><mtr><mtd><mn>2</mn></mtd></mtr>' +
          '</mtable><mo>]</mo></mrow>',
      );
    });
  });

  describe('marks', () => {
    it('wraps the content in one row that carries the id', () => {
      expect(ml('@a(x)')).toBe('<mrow class="mark" data-mark="a"><mi>x</mi></mrow>');
      expect(ml('@disc(b^2 - 4ac)')).toBe(
        `<mrow class="mark" data-mark="disc"><mrow><msup><mi>b</mi><mn>2</mn></msup><mo>−</mo><mrow><mn>4</mn>${IT}<mi>a</mi>${IT}<mi>c</mi></mrow></mrow></mrow>`,
      );
    });

    it('draws nested marks and repeated ids', () => {
      expect(ml('@a(x + @b(y))')).toBe(
        '<mrow class="mark" data-mark="a"><mrow><mi>x</mi><mo>+</mo><mrow class="mark" data-mark="b"><mi>y</mi></mrow></mrow></mrow>',
      );
      expect(ml('@x(a) + @x(b)').match(/data-mark="x"/g)).toHaveLength(2);
    });

    it('escapes the id', () => {
      // The tokenizer only allows letters, digits, `_` and `-`; the renderer must not rely on it.
      const out = toMathML({
        type: 'mark',
        id: 'a"><b',
        content: { type: 'variable', name: 'x' },
        source: 'x',
      });
      expect(out).toContain('data-mark="a&quot;&gt;&lt;b"');
    });

    // A mark must change nothing about how the formula is laid out, so the markup of a marked formula
    // is the one of the plain formula plus the wrapper rows. (Checked in real browsers with the
    // widths of the rendered formulas; see the end-to-end suite.)
    it.each([
      ['@a(x) + y', 'x + y'],
      ['x + @a(y)', 'x + y'],
      ['x - @a(-y)', 'x - -y'],
      ['@a(-x) + y', '-x + y'],
      ['@a(n!) + 1', 'n! + 1'],
      ['@a(50%) + 1', '50% + 1'],
      ['x = (-b +- sqrt(@d(b^2 - 4ac))) / (2a)', 'x = (-b +- sqrt(b^2 - 4ac)) / (2a)'],
      ['@n(-b +- sqrt(b^2 - 4ac)) / @den(2a)', '(-b +- sqrt(b^2 - 4ac)) / (2a)'],
      ['@m(x)^@e(2) + @i(sum(i=1..n) a_i)', 'x^2 + sum(i=1..n) a_i'],
      ['@a(x) @b(y) + 2@c(z)', 'x y + 2z'],
      ['sin @m(x) + @f(f(x))', 'sin x + f(x)'],
      ['@l(1) * @r(2) mod @q(3)', '1 * 2 mod 3'],
      ['@v(vec(v)) + @mm(mat(1,2;3,4))', 'vec(v) + mat(1,2;3,4)'],
      ['@a(|x|) + |@b(y)|', '|x| + |y|'],
    ])('draws %j as %j with wrappers', (marked, plain) => {
      expect(withoutMarks(ml(marked))).toBe(ml(plain));
    });
  });

  describe('well-formedness', () => {
    const formulas = [
      'f(x) = 0.5x^2 + 2x - 1/2',
      'x = (-b +- sqrt(b^2 - 4ac)) / (2a)',
      'E = m c^2',
      'a^2 + b^2 = c^2',
      'sin^2(x) + cos^2(x) = 1',
      'n! / (k! (n-k)!)',
      'sum(i=1..n) i^2 = n(n+1)(2n+1)/6',
      'int(0..1) x^2 dx = 1/3',
      'lim(x->0) sin(x)/x = 1',
      'A = mat(a, b; c, d)',
      'det(mat(1, 2; 3, 4)) = 1*4 - 2*3',
      "f'(x) = lim(h->0) (f(x+h) - f(x)) / h",
      '|x - 1| <= 2',
      'vec(F) = m vec(a)',
      'binom(n, k) = n! / (k! (n-k)!)',
      'x = (-b +- sqrt(@d(b^2 - 4ac))) / (2a)',
      'root(3, 27) = 3',
      'x = [0, 1)',
      '50% + 90° mod 360',
    ];

    it.each(formulas)('%s', (input) => {
      const out = toMathML(parse(input), { display: 'block' });
      expect(isBalanced(out)).toBe(true);
    });
  });
});
