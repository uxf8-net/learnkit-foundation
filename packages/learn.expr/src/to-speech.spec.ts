import { describe, expect, it } from 'vitest';
import { LEXICONS, MATH_LOCALES } from './locales/index.ts';
import { parse } from './parser.ts';
import { toSpeech } from './to-speech.ts';
import { FUNCTIONS, GREEK_LETTERS } from './tokenizer.ts';

const say = (input: string, locale: 'en' | 'de') => toSpeech(parse(input), locale);

// Each row: the input, then what's said in English and in German. The rows were read through by
// hand, not just recorded: they are the spec for the wording and for where end cues go.
describe('toSpeech', () => {
  describe('numbers, letters and constants', () => {
    it.each([
      ['2.5', '2.5', '2,5'],
      ['x', 'x', 'x'],
      ['alpha', 'alpha', 'Alpha'],
      ['Delta', 'delta', 'Delta'],
      ['Omega', 'omega', 'Omega'],
      ['inf', 'infinity', 'unendlich'],
      ['x -> inf', 'x goes to infinity', 'x geht gegen unendlich'],
      ['-inf < x', 'minus infinity is less than x', 'minus unendlich kleiner x'],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('operators and relations', () => {
    it.each([
      ['-x', 'minus x', 'minus x'],
      ['+-x', 'plus or minus x', 'plus minus x'],
      ['a - -b', 'a minus minus b', 'a minus minus b'],
      ['a * b', 'a times b', 'a mal b'],
      ['a times b', 'a times b', 'a mal b'],
      ['a div b', 'a divided by b', 'a geteilt durch b'],
      ['a mod n', 'a mod n', 'a modulo n'],
      ['a = b', 'a equals b', 'a gleich b'],
      ['a != b', 'a does not equal b', 'a ungleich b'],
      ['a < b', 'a is less than b', 'a kleiner b'],
      ['a > b', 'a is greater than b', 'a größer b'],
      ['a <= b', 'a is less than or equal to b', 'a kleiner gleich b'],
      ['a >= b', 'a is greater than or equal to b', 'a größer gleich b'],
      ['a ~= b', 'a is approximately equal to b', 'a ungefähr gleich b'],
      ['x -> 0', 'x goes to 0', 'x geht gegen 0'],
      ['p => q', 'p implies q', 'p impliziert q'],
      ['p <=> q', 'p if and only if q', 'p genau dann wenn q'],
      ['x := 3', 'x is defined as 3', 'x ist definiert als 3'],
      ['x = 1, y = 2', 'x equals 1 comma y equals 2', 'x gleich 1 Komma y gleich 2'],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('the reference equations', () => {
    it.each([
      [
        'f(x) = 0.5x^2 + 2x - 1/2',
        'f of x equals 0.5 x squared plus 2 x minus 1 over 2',
        'f von x gleich 0,5 x zum Quadrat plus 2 x minus 1 durch 2',
      ],
      [
        'x = (-b +- sqrt(b^2 - 4ac)) / (2a)',
        'x equals fraction with numerator minus b plus or minus the square root of b squared minus 4 a c, end root and denominator 2 a',
        'x gleich Bruch mit Zähler minus b plus minus Quadratwurzel aus b zum Quadrat minus 4 a c, Ende Wurzel und Nenner 2 a',
      ],
      [
        'E = 1/2 m v^2',
        'E equals 1 over 2 times m v squared',
        'E gleich 1 durch 2 mal m v zum Quadrat',
      ],
      [
        'a^2 + b^2 = c^2',
        'a squared plus b squared equals c squared',
        'a zum Quadrat plus b zum Quadrat gleich c zum Quadrat',
      ],
      ['omega = 2 pi f', 'omega equals 2 pi f', 'Omega gleich 2 Pi f'],
      [
        'Delta s / Delta t',
        'fraction with numerator delta s and denominator delta t',
        'Bruch mit Zähler Delta s und Nenner Delta t',
      ],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('products', () => {
    it.each([
      ['2x', '2 x', '2 x'],
      ['2 pi r', '2 pi r', '2 Pi r'],
      ['2(3)', '2 times 3', '2 mal 3'],
      [
        '(a+b)(c+d)',
        'open parenthesis a plus b close parenthesis times open parenthesis c plus d close parenthesis',
        'Klammer auf a plus b Klammer zu mal Klammer auf c plus d Klammer zu',
      ],
      [
        'x(x+1)',
        'x times open parenthesis x plus 1 close parenthesis',
        'x mal Klammer auf x plus 1 Klammer zu',
      ],
      ['1/2 x', '1 over 2 times x', '1 durch 2 mal x'],
      ['3 x/2', '3 times x over 2', '3 mal x durch 2'],
      ['a/b c', 'a over b times c', 'a durch b mal c'],
      ['x^2 y', 'x squared y', 'x zum Quadrat y'],
      ['binom(n, k) x', 'n choose k times x', 'n über k mal x'],
      ['sin x cos x', 'sine of x times cosine of x', 'Sinus von x mal Kosinus von x'],
      ['2 sin(x)', '2 sine of x', '2 Sinus von x'],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('fractions', () => {
    it.each([
      ['1/2', '1 over 2', '1 durch 2'],
      ['x^2/2', 'x squared over 2', 'x zum Quadrat durch 2'],
      ['x^3/2', 'x cubed over 2', 'Bruch mit Zähler x hoch 3 und Nenner 2'],
      [
        '(a+b)/c',
        'fraction with numerator a plus b and denominator c',
        'Bruch mit Zähler a plus b und Nenner c',
      ],
      [
        'a/b/c',
        'fraction with numerator a over b and denominator c',
        'Bruch mit Zähler a durch b und Nenner c',
      ],
      [
        'frac(a+1, b+1) + 1',
        'fraction with numerator a plus 1 and denominator b plus 1, end fraction plus 1',
        'Bruch mit Zähler a plus 1 und Nenner b plus 1, Ende Bruch plus 1',
      ],
      [
        'sqrt(2)/2',
        'fraction with numerator the square root of 2, end root and denominator 2',
        'Bruch mit Zähler Quadratwurzel aus 2, Ende Wurzel und Nenner 2',
      ],
      ['1/2 + 1/3', '1 over 2 plus 1 over 3', '1 durch 2 plus 1 durch 3'],
      [
        'n! / (k! (n-k)!)',
        'fraction with numerator n factorial and denominator k factorial times open parenthesis n minus k close parenthesis factorial',
        'Bruch mit Zähler n Fakultät und Nenner k Fakultät mal Klammer auf n minus k Klammer zu Fakultät',
      ],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('powers and subscripts', () => {
    it.each([
      ['a^2 + b^2', 'a squared plus b squared', 'a zum Quadrat plus b zum Quadrat'],
      ['x^3', 'x cubed', 'x hoch 3'],
      ['x^-1', 'x to the power of minus 1', 'x hoch minus 1'],
      ['e^-x', 'e to the power of minus x', 'e hoch minus x'],
      ['10^-3', '10 to the power of minus 3', '10 hoch minus 3'],
      ['a^(1/2)', 'a to the power of 1 over 2', 'a hoch 1 durch 2'],
      ['x^(n+1)', 'x to the power of n plus 1', 'x hoch n plus 1'],
      ['x^n + 1', 'x to the power of n, end power plus 1', 'x hoch n, Ende Hochzahl plus 1'],
      ['x^(n+1) y', 'x to the power of n plus 1, end power y', 'x hoch n plus 1, Ende Hochzahl y'],
      ['x_1 + x_2', 'x sub 1 plus x sub 2', 'x Index 1 plus x Index 2'],
      ['a_(i,j)', 'a sub i comma j', 'a Index i Komma j'],
      ['x_n^2', 'x sub n squared', 'x Index n zum Quadrat'],
      ['x_(n+1)^2', 'x sub n plus 1, end sub squared', 'x Index n plus 1, Ende Index zum Quadrat'],
      ['x_(n+1) y', 'x sub n plus 1, end sub y', 'x Index n plus 1, Ende Index y'],
      ['f(x)^2', 'f of x, squared', 'f von x, zum Quadrat'],
      ['(x)^2', 'x squared', 'x zum Quadrat'],
      [
        '(x+1)^2',
        'open parenthesis x plus 1 close parenthesis squared',
        'Klammer auf x plus 1 Klammer zu zum Quadrat',
      ],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('roots', () => {
    it.each([
      ['sqrt(x)', 'the square root of x', 'Quadratwurzel aus x'],
      [
        'sqrt(x+1) + 1',
        'the square root of x plus 1, end root plus 1',
        'Quadratwurzel aus x plus 1, Ende Wurzel plus 1',
      ],
      ['sqrt x y', 'the square root of x, end root y', 'Quadratwurzel aus x, Ende Wurzel y'],
      ['root(2, x)', 'the square root of x', 'Quadratwurzel aus x'],
      ['root(3, x)', 'the cube root of x', 'dritte Wurzel aus x'],
      ['root(4, x)', 'the 4th root of x', '4-te Wurzel aus x'],
      ['root(11, x)', 'the 11th root of x', '11-te Wurzel aus x'],
      ['root(22, x)', 'the 22nd root of x', '22-te Wurzel aus x'],
      ['root(23, x)', 'the 23rd root of x', '23-te Wurzel aus x'],
      ['root(n, x)', 'the root with index n of x', 'Wurzel mit Index n aus x'],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('marks', () => {
    // A mark never changes how a formula reads: the spoken form is the one of the unmarked formula.
    it.each([
      ['x = (-b +- sqrt(@d(b^2 - 4ac))) / (2a)', 'x = (-b +- sqrt(b^2 - 4ac)) / (2a)'],
      ['@lhs(f(x)) = @rhs(0.5x^2 + 2x - 1/2)', 'f(x) = 0.5x^2 + 2x - 1/2'],
      ['@a(x)^2 + @b(y)/2', 'x^2 + y/2'],
      ['@a(1)/@b(2) + 3@c(x)', '1/2 + 3x'],
      ['f(@m(x, y)) + sin @m(x)', 'f(x, y) + sin x'],
      ['@m(x)(x + 1)', 'x(x + 1)'],
      ['sum(i=1..n) @t(a_i)', 'sum(i=1..n) a_i'],
      ['@a(sqrt(2))/2 + sqrt(@b(2))/2', 'sqrt(2)/2 + sqrt(2)/2'],
    ])('reads %j like %j', (marked, plain) => {
      expect(say(marked, 'en')).toBe(say(plain, 'en'));
      expect(say(marked, 'de')).toBe(say(plain, 'de'));
    });

    const sayLit = (input: string, locale: 'en' | 'de', ...ids: string[]) =>
      toSpeech(parse(input), locale, new Set(ids));

    it('announces a highlighted mark, and only that one', () => {
      const input = 'x = (-b +- sqrt(@d(b^2 - 4ac))) / @den(2a)';
      expect(sayLit(input, 'en', 'd')).toBe(
        say('x = (-b +- sqrt(b^2 - 4ac)) / (2a)', 'en').replace(
          'b squared minus 4 a c',
          'highlighted: b squared minus 4 a c, end highlighted',
        ),
      );
      expect(sayLit(input, 'en', 'nobody')).toBe(sayLit(input, 'en'));
      expect(sayLit(input, 'en', 'den')).toContain('highlighted: 2 a, end highlighted');
      expect(sayLit(input, 'en', 'den')).not.toContain('b squared minus 4 a c, end highlighted');
    });

    it.each([
      ['en', 'x equals highlighted: 2 a, end highlighted'],
      ['de', 'x gleich hervorgehoben: 2 a, Ende hervorgehoben'],
    ] as const)('says the cues in %s', (locale, expected) => {
      expect(sayLit('x = @m(2a)', locale, 'm')).toBe(expected);
    });

    it('says the end cue also when the highlight is last', () => {
      expect(sayLit('@m(x)', 'en', 'm')).toBe('highlighted: x, end highlighted');
    });

    it('says a highlighted exponent in the long form, as the short "squared" would hide the cue', () => {
      expect(sayLit('x^@e(2)', 'en', 'e')).toBe(
        'x to the power of highlighted: 2, end highlighted',
      );
      expect(sayLit('x^@e(2)', 'en')).toBe('x squared');
    });

    it('announces nested highlights and repeated ids', () => {
      expect(sayLit('@a(x + @b(y))', 'en', 'a', 'b')).toBe(
        'highlighted: x plus highlighted: y, end highlighted, end highlighted',
      );
      expect(sayLit('@x(a) + @x(b)', 'en', 'x')).toBe(
        'highlighted: a, end highlighted plus highlighted: b, end highlighted',
      );
    });

    // With the cues taken out, a highlighted formula reads like the formula without marks: the
    // wording of what is around a highlight does not change.
    it.each([
      ['x = (-b +- sqrt(@d(b^2 - 4ac))) / (2a)', 'x = (-b +- sqrt(b^2 - 4ac)) / (2a)'],
      ['@lhs(f(x)) = @rhs(0.5x^2 + 2x - 1/2)', 'f(x) = 0.5x^2 + 2x - 1/2'],
      ['@a(x)^2 + @b(y)/2', 'x^2 + y/2'],
      ['@a(1)/@b(2) + 3@c(x)', '1/2 + 3x'],
      ['y_@s(i) + sin @m(x)', 'y_i + sin x'],
      ['@m(x)(x + 1)', 'x(x + 1)'],
      ['2 @m(x) y', '2 x y'],
      ['@f(f(x))^2', 'f(x)^2'],
      ['sum(i=1..n) @t(a_i)', 'sum(i=1..n) a_i'],
    ])('keeps the wording around highlights in %j', (marked, plain) => {
      const ids = [...marked.matchAll(/@([A-Za-z][\w-]*)\(/g)].map((m) => m[1] as string);
      for (const locale of ['en', 'de'] as const) {
        const lex = LEXICONS[locale];
        const lit = sayLit(marked, locale, ...ids)
          .split(`${lex.highlighted}: `)
          .join('')
          .split(`, ${lex.end.highlighted}`)
          .join('');
        expect(lit).toBe(say(plain, locale));
      }
    });
  });

  describe('absolute values', () => {
    it.each([
      ['|x|', 'the absolute value of x', 'Betrag von x'],
      [
        '|x - 1| <= 2',
        'the absolute value of x minus 1 is less than or equal to 2',
        'Betrag von x minus 1 kleiner gleich 2',
      ],
      [
        '|x| + |y|',
        'the absolute value of x, end absolute value plus the absolute value of y',
        'Betrag von x, Ende Betrag plus Betrag von y',
      ],
      ['abs(x)', 'the absolute value of x', 'Betrag von x'],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('brackets and lists', () => {
    it.each([
      ['(x)', 'x', 'x'],
      [
        '{1, 2, 3}',
        'open brace 1 comma 2 comma 3 close brace',
        'geschweifte Klammer auf 1 Komma 2 Komma 3 geschweifte Klammer zu',
      ],
      [
        'x = [0, 1)',
        'x equals open bracket 0 comma 1 close parenthesis',
        'x gleich eckige Klammer auf 0 Komma 1 Klammer zu',
      ],
      ['n!', 'n factorial', 'n Fakultät'],
      [
        '(n+1)!',
        'open parenthesis n plus 1 close parenthesis factorial',
        'Klammer auf n plus 1 Klammer zu Fakultät',
      ],
      ["f'", 'f prime', 'f Strich'],
      ['90°', '90 degrees', '90 Grad'],
      ['50% + 90°', '50 percent plus 90 degrees', '50 Prozent plus 90 Grad'],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('calls', () => {
    it.each([
      ['f(x)', 'f of x', 'f von x'],
      ["f'(x) = 2x", 'f prime of x equals 2 x', 'f Strich von x gleich 2 x'],
      ["f''(x)", 'f prime prime of x', 'f Strich Strich von x'],
      ['f_1(x)', 'f sub 1 of x', 'f Index 1 von x'],
      ['f(x, y) = x y', 'f of x comma y equals x y', 'f von x Komma y gleich x y'],
      [
        'g(a+1)',
        'g of open parenthesis a plus 1 close parenthesis',
        'g von Klammer auf a plus 1 Klammer zu',
      ],
      ['theta(t)', 'theta of t', 'Theta von t'],
      [
        'a(b+c)',
        'a times open parenthesis b plus c close parenthesis',
        'a mal Klammer auf b plus c Klammer zu',
      ],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('functions', () => {
    it.each([
      [
        'sin^2(x) + cos^2(x) = 1',
        'sine squared of x plus cosine squared of x equals 1',
        'Sinus zum Quadrat von x plus Kosinus zum Quadrat von x gleich 1',
      ],
      ['sin x', 'sine of x', 'Sinus von x'],
      ['sin x^2', 'sine of x squared', 'Sinus von x zum Quadrat'],
      [
        'sin sqrt(x) + 1',
        'sine of the square root of x, end root plus 1',
        'Sinus von Quadratwurzel aus x, Ende Wurzel plus 1',
      ],
      [
        'sin^(n+1)(x)',
        'sine to the power of n plus 1, end power of x',
        'Sinus hoch n plus 1, Ende Hochzahl von x',
      ],
      ['log_2(x) = 3', 'log base 2 of x equals 3', 'Logarithmus zur Basis 2 von x gleich 3'],
      ['log_2^3 x', 'log base 2 cubed of x', 'Logarithmus zur Basis 2 hoch 3 von x'],
      ['arcsin(x)', 'arc sine of x', 'Arkussinus von x'],
      ['sinh x', 'hyperbolic sine of x', 'Sinus hyperbolicus von x'],
      ['ln(x)', 'natural log of x', 'natürlicher Logarithmus von x'],
      ['lg x', 'log base 10 of x', 'Zehnerlogarithmus von x'],
      ['max(a, b)', 'maximum of a comma b', 'Maximum von a Komma b'],
      [
        'max(a+1, b)',
        'maximum of open parenthesis a plus 1 comma b close parenthesis',
        'Maximum von Klammer auf a plus 1 Komma b Klammer zu',
      ],
      [
        'det(mat(1, 2; 3, 4))',
        'determinant of open parenthesis the 2 by 2 matrix with row 1: 1 comma 2; row 2: 3 comma 4 close parenthesis',
        'Determinante von Klammer auf 2 mal 2 Matrix mit Zeile 1: 1 Komma 2; Zeile 2: 3 Komma 4 Klammer zu',
      ],
      ['sin', 'sine', 'Sinus'],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('sums and products', () => {
    it.each([
      [
        'sum(i=1..n) i^2',
        'the sum from i equals 1 to n of i squared',
        'Summe von i gleich 1 bis n über i zum Quadrat',
      ],
      [
        'sum(i=1..n) i + 1',
        'the sum from i equals 1 to n of i, end sum plus 1',
        'Summe von i gleich 1 bis n über i, Ende Summe plus 1',
      ],
      ['sum', 'the sum', 'Summe'],
      ['sum^n i', 'the sum to n of i', 'Summe bis n über i'],
      ['sum_(i=1) i', 'the sum from i equals 1 of i', 'Summe von i gleich 1 über i'],
      [
        'prod(i=1..n) i',
        'the product from i equals 1 to n of i',
        'Produkt von i gleich 1 bis n über i',
      ],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('integrals', () => {
    it.each([
      [
        'int(0..1) x^2 dx = 1/3',
        'the integral from 0 to 1 of x squared d x equals 1 over 3',
        'Integral von 0 bis 1 über x zum Quadrat d x gleich 1 durch 3',
      ],
      ['int x dx', 'the integral of x d x', 'Integral über x d x'],
      ['int(0..1) x', 'the integral from 0 to 1 of x', 'Integral von 0 bis 1 über x'],
      ['int dx', 'the integral d x', 'Integral d x'],
      [
        'int(0..1) x + 1',
        'the integral from 0 to 1 of x plus 1',
        'Integral von 0 bis 1 über x plus 1',
      ],
      ['int x dtheta', 'the integral of x d theta', 'Integral über x d Theta'],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('limits', () => {
    it.each([
      [
        'lim(x->0) sin(x)/x = 1',
        'the limit as x goes to 0 of fraction with numerator sine of x and denominator x equals 1',
        'Limes für x geht gegen 0 von Bruch mit Zähler Sinus von x und Nenner x gleich 1',
      ],
      [
        'lim(x->0) x + 1',
        'the limit as x goes to 0 of x, end limit plus 1',
        'Limes für x geht gegen 0 von x, Ende Limes plus 1',
      ],
      ['lim(x->0)', 'the limit as x goes to 0', 'Limes für x geht gegen 0'],
      ['lim x', 'the limit of x', 'Limes von x'],
      ['lim', 'the limit', 'Limes'],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  describe('binomials, vectors and matrices', () => {
    it.each([
      ['binom(n, k)', 'n choose k', 'n über k'],
      [
        'binom(n+1, k)',
        'binomial coefficient n plus 1 choose k',
        'Binomialkoeffizient n plus 1 über k',
      ],
      ['vec(F) = m vec(a)', 'vector F equals m times vector a', 'Vektor F gleich m mal Vektor a'],
      ['vec(AB) + 1', 'vector A B, end vector plus 1', 'Vektor A B, Ende Vektor plus 1'],
      [
        'A = mat(a, b; c, d)',
        'A equals the 2 by 2 matrix with row 1: a comma b; row 2: c comma d',
        'A gleich 2 mal 2 Matrix mit Zeile 1: a Komma b; Zeile 2: c Komma d',
      ],
      [
        'mat(1; 2; 3)',
        'the 3 by 1 matrix with row 1: 1; row 2: 2; row 3: 3',
        '3 mal 1 Matrix mit Zeile 1: 1; Zeile 2: 2; Zeile 3: 3',
      ],
      [
        'mat(a/b, 2; 3, 4) x',
        'the 2 by 2 matrix with row 1: a over b comma 2; row 2: 3 comma 4, end matrix x',
        '2 mal 2 Matrix mit Zeile 1: a durch b Komma 2; Zeile 2: 3 Komma 4, Ende Matrix x',
      ],
    ])('%s', (input, en, de) => {
      expect(say(input, 'en')).toBe(en);
      expect(say(input, 'de')).toBe(de);
    });
  });

  it('speaks English unless told otherwise', () => {
    expect(toSpeech(parse('x = 2.5'))).toBe('x equals 2.5');
  });

  it('writes the decimal separator of the language', () => {
    expect(say('0.5', 'en')).toBe('0.5');
    expect(say('0.5', 'de')).toBe('0,5');
  });

  it('collapses whitespace into single spaces', () => {
    for (const locale of MATH_LOCALES) {
      expect(say('  a   +   b ', locale)).not.toMatch(/\s{2}|^\s|\s$/);
    }
  });

  describe('end cues', () => {
    it('are said where something follows that the phrase could swallow', () => {
      expect(say('sqrt(2) + 1', 'en')).toBe('the square root of 2, end root plus 1');
    });

    it('are left out at the end of the phrase', () => {
      expect(say('1 + sqrt(2)', 'en')).toBe('1 plus the square root of 2');
    });

    it('are left out on either side of a relation, which ends both', () => {
      expect(say('sqrt(2) = 1 + sqrt(2)', 'en')).toBe(
        'the square root of 2 equals 1 plus the square root of 2',
      );
    });

    it('are left out before a closing bracket, but not for what follows inside it', () => {
      expect(say('(sqrt(2)) + 1', 'en')).toBe(
        'open parenthesis the square root of 2 close parenthesis plus 1',
      );
      expect(say('(sqrt(2) + 1)^2', 'en')).toBe(
        'open parenthesis the square root of 2, end root plus 1 close parenthesis squared',
      );
    });

    it('nest, when a construct that needs one is the last part of another', () => {
      expect(say('1/sqrt(x) + 1', 'en')).toBe(
        'fraction with numerator 1 and denominator the square root of x, end root, end fraction plus 1',
      );
    });
  });

  describe('lexicons', () => {
    it.each(MATH_LOCALES)('%s covers every function name', (locale) => {
      for (const name of FUNCTIONS) expect(LEXICONS[locale].functions[name]).toBeTruthy();
    });

    it.each(MATH_LOCALES)('%s covers every greek letter', (locale) => {
      for (const name of Object.keys(GREEK_LETTERS))
        expect(LEXICONS[locale].greek[name]).toBeTruthy();
    });

    it.each(MATH_LOCALES)('%s covers every operator and relation', (locale) => {
      const lex = LEXICONS[locale];
      for (const op of ['+', '-', '±', '∓', '·', '×', '÷', 'mod'])
        expect(lex.operators[op]).toBeTruthy();
      for (const op of ['=', '≠', '≤', '≥', '<', '>', '≈', '→', '⇒', '⇔', ':=']) {
        expect(lex.relations[op]).toBeTruthy();
      }
    });

    it.each(MATH_LOCALES)('%s has an end cue for everything that needs one', (locale) => {
      for (const cue of Object.values(LEXICONS[locale].end)) expect(cue).toBeTruthy();
    });

    it.each(MATH_LOCALES)(
      '%s has the words for highlights and for the group of parts',
      (locale) => {
        const lex = LEXICONS[locale];
        expect(lex.highlighted).toBeTruthy();
        expect(lex.end.highlighted).toContain(lex.highlighted);
        expect(lex.marksGroup).toBeTruthy();
      },
    );

    it('has no leading article before the German phrases that follow "von" or "aus"', () => {
      // "Sinus von die Quadratwurzel" would be a case error.
      expect(say('sin sqrt(x)', 'de')).toBe('Sinus von Quadratwurzel aus x');
    });
  });
});
