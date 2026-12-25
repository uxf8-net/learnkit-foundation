import { describe, expect, it } from 'vitest';
import type { MathNode } from './ast.ts';
import { MathSyntaxError } from './errors.ts';
import { parse } from './parser.ts';

/** A compact S-expression of a tree, so a case reads as "input → structure". */
function show(node: MathNode | undefined): string {
  if (!node) return '-';
  switch (node.type) {
    case 'number':
      return node.value;
    case 'variable':
      return node.name;
    case 'greek':
      return `$${node.name}`;
    case 'constant':
      return node.name;
    case 'unary':
      return `(u${node.op} ${show(node.operand)})`;
    case 'binary':
    case 'relation':
      return `(${node.op} ${show(node.left)} ${show(node.right)})`;
    case 'product':
      return `(& ${node.factors.map(show).join(' ')})`;
    case 'fraction':
      return `(frac ${show(node.numerator)} ${show(node.denominator)})`;
    case 'script':
      return `(${node.sub && node.sup ? '_^' : node.sub ? '_' : '^'} ${show(node.base)} ${[
        node.sub,
        node.sup,
      ]
        .filter(Boolean)
        .map(show)
        .join(' ')})`;
    case 'sqrt':
      return node.index
        ? `(root ${show(node.index)} ${show(node.radicand)})`
        : `(sqrt ${show(node.radicand)})`;
    case 'abs':
      return `(abs ${show(node.operand)})`;
    case 'group':
      return `(grp ${node.open}${node.close} ${show(node.content)})`;
    case 'list':
      return `(list ${node.items.map(show).join(' ')})`;
    case 'call':
      return `(call ${show(node.callee)} ${node.args.map(show).join(' ')})`;
    case 'function':
      return `(fn${node.parenthesized ? '()' : ''} ${[node.name, `sub=${show(node.sub)}`, `sup=${show(node.sup)}`, ...node.args.map(show)].join(' ')})`;
    case 'postfix':
      return `(post${node.op} ${show(node.operand)})`;
    case 'bigop':
      return `(${node.op} ${show(node.lower)} ${show(node.upper)} ${show(node.body)}${node.differential ? ` d=${show(node.differential)}` : ''})`;
    case 'limit':
      return `(lim ${show(node.under)} ${show(node.body)})`;
    case 'binom':
      return `(binom ${show(node.top)} ${show(node.bottom)})`;
    case 'vector':
      return `(vec ${show(node.operand)})`;
    case 'mark':
      return `(@${node.id} ${show(node.content)})`;
    case 'matrix':
      return `(mat${node.brackets} ${node.rows.map((row) => `[${row.map(show).join(' ')}]`).join(' ')})`;
  }
}

const tree = (input: string) => show(parse(input));

describe('parse', () => {
  it('reads the reference equation', () => {
    expect(tree('f(x) = 0.5x^2 + 2x - 1/2')).toBe(
      '(= (call f x) (- (+ (& 0.5 (^ x 2)) (& 2 x)) (frac 1 2)))',
    );
  });

  describe('atoms', () => {
    it.each([
      ['42', '42'],
      ['0.5', '0.5'],
      ['x', 'x'],
      ['α', '$alpha'],
      ['Omega', '$Omega'],
      ['inf', 'inf'],
      ['∞', 'inf'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('rejects an empty expression', () => {
      expect(() => parse('')).toThrow('Unexpected end of expression');
      expect(() => parse('  ')).toThrow(MathSyntaxError);
    });
  });

  describe('sums, signs and precedence', () => {
    it.each([
      ['a + b', '(+ a b)'],
      ['a - b', '(- a b)'],
      ['a + b + c', '(+ (+ a b) c)'],
      ['a - b - c', '(- (- a b) c)'],
      ['a +- b', '(± a b)'],
      ['a -+ b', '(∓ a b)'],
      ['-x', '(u- x)'],
      ['+x', '(u+ x)'],
      ['+-x', '(u± x)'],
      ['a - -b', '(- a (u- b))'],
      ['-x^2', '(u- (^ x 2))'],
      ['-2x y', '(u- (& 2 x y))'],
      ['-1/2', '(u- (frac 1 2))'],
      ['a + b * c', '(+ a (· b c))'],
      ['a * b + c', '(+ (· a b) c)'],
      ['a · b × c ÷ d', '(÷ (× (· a b) c) d)'],
      ['a cdot b times c div d', '(÷ (× (· a b) c) d)'],
      ['a mod n', '(mod a n)'],
      ['a * -b', '(· a (u- b))'],
      ['a + b c', '(+ a (& b c))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });
  });

  describe('relations', () => {
    it.each([
      ['a = b + 1', '(= a (+ b 1))'],
      ['a <= b', '(≤ a b)'],
      ['a >= b', '(≥ a b)'],
      ['a != b', '(≠ a b)'],
      ['a ~= b', '(≈ a b)'],
      ['a < b < c', '(< (< a b) c)'],
      ['p => q', '(⇒ p q)'],
      ['p <=> q', '(⇔ p q)'],
      ['x := 3', '(:= x 3)'],
      ['x = -1', '(= x (u- 1))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });
  });

  describe('implicit multiplication', () => {
    it.each([
      ['2x', '(& 2 x)'],
      ['2ab', '(& 2 a b)'],
      ['2 pi r', '(& 2 $pi r)'],
      ['2 ab', '(& 2 a b)'],
      ['2a b c', '(& 2 a b c)'],
      ['2(x+1)', '(& 2 (grp () (+ x 1)))'],
      ['(a+b)(c+d)', '(& (grp () (+ a b)) (grp () (+ c d)))'],
      ['x (x+1)', '(& x (grp () (+ x 1)))'],
      ['2sin x', '(& 2 (fn sin sub=- sup=- x))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('rejects two numbers next to each other', () => {
      expect(() => parse('2 3')).toThrow('Missing operator between numbers at position 2');
      expect(() => parse('1/2 3')).toThrow('Missing operator between numbers');
    });
  });

  describe('fractions', () => {
    it.each([
      ['1/2', '(frac 1 2)'],
      ['a/b/c', '(frac (frac a b) c)'],
      ['(a+b)/(c+d)', '(frac (+ a b) (+ c d))'],
      ['(a+b)/c', '(frac (+ a b) c)'],
      ['1/2x', '(frac 1 (& 2 x))'],
      ['1/2 x', '(& (frac 1 2) x)'],
      ['3x/2', '(frac (& 3 x) 2)'],
      ['3 x/2', '(& 3 (frac x 2))'],
      ['-b/2a', '(u- (frac b (& 2 a)))'],
      ['n(n+1)(2n+1)/6', '(frac (& (call n (+ n 1)) (grp () (+ (& 2 n) 1))) 6)'],
      ['a/b c', '(& (frac a b) c)'],
      ['E = 1/2 m v^2', '(= E (& (frac 1 2) m (^ v 2)))'],
      ['2x/3y', '(frac (& 2 x) (& 3 y))'],
      ['(3x)/2', '(frac (& 3 x) 2)'],
      ['(a+b)(c+d)/2', '(frac (& (grp () (+ a b)) (grp () (+ c d))) 2)'],
      ['1/(2x)', '(frac 1 (& 2 x))'],
      ['1/2^n', '(frac 1 (^ 2 n))'],
      ['x^2/2', '(frac (^ x 2) 2)'],
      ['1/sin x', '(frac 1 (fn sin sub=- sup=- x))'],
      ['f(x)/2', '(frac (call f x) 2)'],
      ['sin(x)/x', '(frac (fn() sin sub=- sup=- x) x)'],
      ['[a]/2', '(frac (grp [] a) 2)'],
      ['(a, b)/2', '(frac (grp () (list a b)) 2)'],
      ['frac(a+1, 2)', '(frac (+ a 1) 2)'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });
  });

  describe('fractions with spaces around the slash', () => {
    it.each([
      ['a / b', '(frac a b)'],
      ['Delta s / Delta t', '(frac (& $Delta s) (& $Delta t))'],
      ['1 / 2x', '(frac 1 (& 2 x))'],
      ['-b / 2a', '(u- (frac b (& 2 a)))'],
      ['m_1 m_2 / r^2', '(frac (& (_ m 1) (_ m 2)) (^ r 2))'],
      ['(a+b) / (c+d)', '(frac (+ a b) (+ c d))'],
      ['a / b / c', '(frac (frac a b) c)'],
      ['a/b / c', '(frac (frac a b) c)'],
      ['a * b / c', '(frac (· a b) c)'],
      ['a / b * c', '(· (frac a b) c)'],
      ['a / -b', '(frac a (u- b))'],
      ['a + b / c', '(+ a (frac b c))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('is tight again with a space on one side only', () => {
      expect(tree('3 x /2')).toBe('(& 3 (frac x 2))');
      expect(tree('3 x/ 2')).toBe('(& 3 (frac x 2))');
    });

    it('needs an operand after the slash', () => {
      expect(() => parse('a / ')).toThrow('Unexpected end of expression');
      expect(() => parse('a /')).toThrow('Unexpected end of expression');
    });
  });

  describe('scripts', () => {
    it.each([
      ['x^2', '(^ x 2)'],
      ['x_1', '(_ x 1)'],
      ['x_1^2', '(_^ x 1 2)'],
      ['x^2_1', '(_^ x 1 2)'],
      ['x^(n+1)', '(^ x (+ n 1))'],
      ['x^-1', '(^ x (u- 1))'],
      ['x^+2', '(^ x (u+ 2))'],
      ['e^-x', '(^ e (u- x))'],
      ['a_(i,j)', '(_ a (list i j))'],
      ['x^2y', '(& (^ x 2) y)'],
      ['x_ij', '(& (_ x i) j)'],
      ['0.5x^2', '(& 0.5 (^ x 2))'],
      ['x^23', '(^ x 23)'],
      ['(x+1)^2', '(^ (grp () (+ x 1)) 2)'],
      ['x^[n]', '(^ x (grp [] n))'],
      ['e^sqrt(x)', '(^ e (sqrt x))'],
      ['e^pi', '(^ e $pi)'],
      ['x^inf', '(^ x inf)'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('rejects a second superscript or subscript, which would be ambiguous', () => {
      expect(() => parse('x^2^3')).toThrow('A superscript can only be given once');
      expect(() => parse('x_1_2')).toThrow('A subscript can only be given once');
    });

    it('rejects a script with nothing after it', () => {
      expect(() => parse('x^')).toThrow('Unexpected end of expression');
      expect(() => parse('x^+')).toThrow(MathSyntaxError);
      expect(() => parse('x^)')).toThrow(MathSyntaxError);
    });
  });

  describe('postfix', () => {
    it.each([
      ['n!', '(post! n)'],
      ['(n+1)!', '(post! (grp () (+ n 1)))'],
      ['90°', '(post° 90)'],
      ['5%', '(post% 5)'],
      ["f'", "(post' f)"],
      ['x^2!', '(post! (^ x 2))'],
      ['x!^2', '(^ (post! x) 2)'],
      ['n!/k!', '(frac (post! n) (post! k))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });
  });

  describe('calls', () => {
    it.each([
      ['f(x)', '(call f x)'],
      ['f(x, y)', '(call f x y)'],
      ['f_1(x)', '(call (_ f 1) x)'],
      ["f'(x)", "(call (post' f) x)"],
      ['θ(t)', '(call $theta t)'],
      ['f(x)^2', '(^ (call f x) 2)'],
      ['2x(x+1)', '(& 2 (call x (+ x 1)))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('needs the bracket right next to the letter', () => {
      expect(tree('f (x)')).toBe('(& f (grp () x))');
    });

    it('does not call a letter with an exponent', () => {
      expect(tree('f^2(x)')).toBe('(& (^ f 2) (grp () x))');
    });

    it('does not call a number or a factorial', () => {
      expect(tree('2(x)')).toBe('(& 2 (grp () x))');
      expect(tree('n!(x)')).toBe('(& (post! n) (grp () x))');
    });
  });

  describe('functions', () => {
    it.each([
      ['sin(x)', '(fn() sin sub=- sup=- x)'],
      ['sin x', '(fn sin sub=- sup=- x)'],
      ['sin', '(fn sin sub=- sup=-)'],
      ['sin^2(x)', '(fn() sin sub=- sup=2 x)'],
      ['sin^2 x', '(fn sin sub=- sup=2 x)'],
      ['sin^-1(x)', '(fn() sin sub=- sup=(u- 1) x)'],
      ['log_2(x)', '(fn() log sub=2 sup=- x)'],
      ['log_2^3 x', '(fn log sub=2 sup=3 x)'],
      ['max(a, b)', '(fn() max sub=- sup=- a b)'],
      ['sin x^2', '(fn sin sub=- sup=- (^ x 2))'],
      ['sin cos x', '(fn sin sub=- sup=- (fn cos sub=- sup=- x))'],
      ['sin x cos x', '(& (fn sin sub=- sup=- x) (fn cos sub=- sup=- x))'],
      ['sin(x)^2', '(^ (fn() sin sub=- sup=- x) 2)'],
      ['sin x + 1', '(+ (fn sin sub=- sup=- x) 1)'],
      ['2 sin(x) cos(x)', '(& 2 (fn() sin sub=- sup=- x) (fn() cos sub=- sup=- x))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('rejects a second superscript or subscript', () => {
      expect(() => parse('sin^2^3 x')).toThrow('A superscript can only be given once');
      expect(() => parse('log_2_3 x')).toThrow('A subscript can only be given once');
    });
  });

  describe('roots, absolute values and other commands', () => {
    it.each([
      ['sqrt(x)', '(sqrt x)'],
      ['sqrt x', '(sqrt x)'],
      ['sqrt 2', '(sqrt 2)'],
      ['sqrt(b^2 - 4ac)', '(sqrt (- (^ b 2) (& 4 a c)))'],
      ['sqrt(2)/2', '(frac (sqrt 2) 2)'],
      ['sqrt(x)^3', '(^ (sqrt x) 3)'],
      ['sqrt 2x', '(& (sqrt 2) x)'],
      ['root(3, x)', '(root 3 x)'],
      ['abs(x)', '(abs x)'],
      ['abs x', '(abs x)'],
      ['vec(v)', '(vec v)'],
      ['vec(AB)', '(vec (& A B))'],
      ['binom(n, k)', '(binom n k)'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('needs the right number of arguments', () => {
      expect(() => parse('root(x)')).toThrow('"root" takes 2 arguments');
      expect(() => parse('frac(1, 2, 3)')).toThrow('"frac" takes 2 arguments');
      expect(() => parse('binom(n)')).toThrow('"binom" takes 2 arguments');
      expect(() => parse('sqrt(1, 2)')).toThrow('Expected one argument');
    });

    it('needs brackets for an argument list', () => {
      expect(() => parse('frac a')).toThrow('Expected "(" but found "a" at position 5');
      expect(() => parse('root')).toThrow('Missing "(" at the end of the expression');
    });

    it('needs an argument', () => {
      expect(() => parse('sqrt')).toThrow('Unexpected end of expression');
      expect(() => parse('sqrt +')).toThrow(MathSyntaxError);
    });
  });

  describe('brackets', () => {
    it.each([
      ['(x)', '(grp () x)'],
      ['[x]', '(grp [] x)'],
      ['{x}', '(grp {} x)'],
      ['[0, 1)', '(grp [) (list 0 1))'],
      ['(0, 1]', '(grp (] (list 0 1))'],
      ['{1, 2, 3}', '(grp {} (list 1 2 3))'],
      ['((x))', '(grp () (grp () x))'],
      ['(a + b) * c', '(· (grp () (+ a b)) c)'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('rejects brackets that do not match', () => {
      expect(() => parse('(x')).toThrow('Missing ")" at the end of the expression');
      expect(() => parse('{x)')).toThrow('Expected "}" but found ")" at position 2');
      expect(() => parse('(x}')).toThrow('Expected ")" but found "}"');
      expect(() => parse('x)')).toThrow('Unexpected ")" at position 1');
    });

    it('rejects empty brackets', () => {
      expect(() => parse('()')).toThrow('Unexpected ")" at position 1');
      expect(() => parse('(a,)')).toThrow(MathSyntaxError);
    });
  });

  describe('bars', () => {
    it.each([
      ['|x|', '(abs x)'],
      ['|x - 1|', '(abs (- x 1))'],
      ['|x| + |y|', '(+ (abs x) (abs y))'],
      ['|x||y|', '(& (abs x) (abs y))'],
      ['||x| - 1|', '(abs (- (abs x) 1))'],
      ['|-x|', '(abs (u- x))'],
      ['2|x|', '(& 2 (abs x))'],
      ['|x|^2', '(^ (abs x) 2)'],
      ['|a|/|b|', '(frac (abs a) (abs b))'],
      ['|(x)|', '(abs (grp () x))'],
      ['|2x|', '(abs (& 2 x))'],
      ['|1/2|', '(abs (frac 1 2))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('rejects an unclosed bar', () => {
      expect(() => parse('|x')).toThrow('Missing "|" at the end of the expression');
      expect(() => parse('|x + ')).toThrow(MathSyntaxError);
      expect(() => parse('|x|y|')).toThrow(MathSyntaxError);
    });
  });

  describe('sums and products', () => {
    it.each([
      ['sum(i=1..n) i^2', '(sum (= i 1) n (^ i 2))'],
      ['prod(i=1..n) i', '(prod (= i 1) n i)'],
      ['sum(i) i', '(sum - - (& (grp () i) i))'],
      ['sum_(i=1)^n i', '(sum (= i 1) n i)'],
      ['sum^n i', '(sum - n i)'],
      ['sum_(i=1) i', '(sum (= i 1) - i)'],
      ['sum', '(sum - - -)'],
      ['sum(i=1..n)', '(sum (= i 1) n -)'],
      ['sum(i=0..n) 1/2^i', '(sum (= i 0) n (frac 1 (^ 2 i)))'],
      ['sum(i=1..n) a_i x^i', '(sum (= i 1) n (& (_ a i) (^ x i)))'],
      ['sum(i=1..inf) 2i', '(sum (= i 1) inf (& 2 i))'],
      ['sum(k=0..n) i + 1', '(+ (sum (= k 0) n i) 1)'],
      ['sum(k=0..n) i * 2', '(sum (= k 0) n (· i 2))'],
      ['sum(i=1..n) -i', '(sum (= i 1) n (u- i))'],
      ['sum(i=1..n) (i+1)', '(sum (= i 1) n (grp () (+ i 1)))'],
      ['sum(i=1..n) i = n', '(= (sum (= i 1) n i) n)'],
      ['2 sum(i=1..n) i', '(& 2 (sum (= i 1) n i))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('rejects a limit given twice', () => {
      expect(() => parse('sum_1_2 i')).toThrow('The lower limit can only be given once');
      expect(() => parse('sum^1^2 i')).toThrow('The upper limit can only be given once');
    });

    it('rejects empty or unclosed limits', () => {
      expect(() => parse('sum() i')).toThrow(MathSyntaxError);
      expect(() => parse('sum(i=1..n i')).toThrow('Missing ")"');
    });
  });

  describe('integrals', () => {
    it.each([
      ['int(0..1) x^2 dx', '(int 0 1 (^ x 2) d=x)'],
      ['int x dx', '(int - - x d=x)'],
      ['int (x+1) dx', '(int - - (grp () (+ x 1)) d=x)'],
      ['int x^2 + 1 dx', '(int - - (+ (^ x 2) 1) d=x)'],
      ['int(a..b) f(x) dx', '(int a b (call f x) d=x)'],
      ['int(0..inf) e^-x dx', '(int 0 inf (^ e (u- x)) d=x)'],
      ['int(0..1) (x+1) dx', '(int 0 1 (grp () (+ x 1)) d=x)'],
      ['int 1/x dx', '(int - - (frac 1 x) d=x)'],
      ['int(0..1) x^2dx', '(int 0 1 (^ x 2) d=x)'],
      ['int x^2 dx/2', '(frac (int - - (^ x 2) d=x) 2)'],
      ['int sin x dx', '(int - - (fn sin sub=- sup=- x) d=x)'],
      ['int sin(x) dx', '(int - - (fn() sin sub=- sup=- x) d=x)'],
      ['int x dt', '(int - - x d=t)'],
      ['int x dθ', '(int - - x d=$theta)'],
      ['int x dtheta', '(int - - x d=$theta)'],
      ['int dx', '(int - - - d=x)'],
      ['int(0..1) dx', '(int 0 1 - d=x)'],
      ['int(0..1) x^2', '(int 0 1 (^ x 2))'],
      ['int', '(int - - -)'],
      ['int_0^1 x dx', '(int 0 1 x d=x)'],
      ['int(0..1) x^2 dx = 1/3', '(= (int 0 1 (^ x 2) d=x) (frac 1 3))'],
      ['int x dx + 3', '(+ (int - - x d=x) 3)'],
      ['int x dx * 2', '(· (int - - x d=x) 2)'],
      ['int -x dx', '(int - - (u- x) d=x)'],
      ['int(0..1) int(0..1) x y dx dy', '(int 0 1 (int 0 1 (& x y) d=x) d=y)'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('keeps a d inside brackets as a variable', () => {
      expect(tree('int (d x) dx')).toBe('(int - - (grp () (& d x)) d=x)');
    });

    it('does not treat d as a differential outside an integral', () => {
      expect(tree('d x')).toBe('(& d x)');
    });

    it('does not treat a d before something other than a letter as a differential', () => {
      expect(tree('int x d 2')).toBe('(int - - (& x d 2))');
    });
  });

  describe('limits', () => {
    it.each([
      ['lim(x->0) sin(x)/x', '(lim (→ x 0) (frac (fn() sin sub=- sup=- x) x))'],
      ['lim_(x->inf) 1/x', '(lim (→ x inf) (frac 1 x))'],
      ['lim(x->0)', '(lim (→ x 0) -)'],
      ['lim', '(lim - -)'],
      ['lim(n->inf) (1 + 1/n)^n', '(lim (→ n inf) (^ (grp () (+ 1 (frac 1 n))) n))'],
      ['lim(x->0) -x', '(lim (→ x 0) (u- x))'],
      ['lim(x->0) x + 1', '(+ (lim (→ x 0) x) 1)'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });
  });

  describe('matrices', () => {
    it.each([
      ['mat(1, 2; 3, 4)', '(mat( [1 2] [3 4])'],
      ['mat[1, 2; 3, 4]', '(mat[ [1 2] [3 4])'],
      ['mat(1, 2, 3)', '(mat( [1 2 3])'],
      ['mat(1; 2; 3)', '(mat( [1] [2] [3])'],
      ['mat(a, -b; c, d/2)', '(mat( [a (u- b)] [c (frac d 2)])'],
      ['det(mat(1, 2; 3, 4))', '(fn() det sub=- sup=- (mat( [1 2] [3 4]))'],
      ['A = mat(1, 0; 0, 1)', '(= A (mat( [1 0] [0 1]))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('rejects rows of different lengths', () => {
      expect(() => parse('mat(1, 2; 3)')).toThrow('Matrix rows have different lengths');
    });

    it('needs round or square brackets', () => {
      expect(() => parse('mat{1}')).toThrow('Expected "(" but found "{"');
      expect(() => parse('mat')).toThrow('Missing "(" at the end of the expression');
    });

    it('rejects mismatched or incomplete matrices', () => {
      expect(() => parse('mat(1, 2]')).toThrow('Expected ")" but found "]"');
      expect(() => parse('mat(1, 2;)')).toThrow(MathSyntaxError);
      expect(() => parse('mat(1, 2')).toThrow('Missing ")"');
    });
  });

  describe('lists', () => {
    it('reads a list at the top level', () => {
      expect(tree('x = 1, y = 2')).toBe('(list (= x 1) (= y 2))');
    });
  });

  describe('real formulas', () => {
    it.each([
      [
        'x = (-b +- sqrt(b^2 - 4ac)) / (2a)',
        '(= x (frac (± (u- b) (sqrt (- (^ b 2) (& 4 a c)))) (& 2 a)))',
      ],
      ['E = m c^2', '(= E (& m (^ c 2)))'],
      ['E = (m v^2)/2', '(= E (frac (& m (^ v 2)) 2))'],
      ['a^2 + b^2 = c^2', '(= (+ (^ a 2) (^ b 2)) (^ c 2))'],
      ['F = G (m_1 m_2)/r^2', '(= F (& G (frac (& (_ m 1) (_ m 2)) (^ r 2))))'],
      ['sin^2(x) + cos^2(x) = 1', '(= (+ (fn() sin sub=- sup=2 x) (fn() cos sub=- sup=2 x)) 1)'],
      ['A = pi r^2', '(= A (& $pi (^ r 2)))'],
      ['v = Delta s / Delta t', '(= v (frac (& $Delta s) (& $Delta t)))'],
      ['n! / (k! (n-k)!)', '(frac (post! n) (& (post! k) (post! (grp () (- n k)))))'],
      ['f(x+h) - f(x)', '(- (call f (+ x h)) (call f x))'],
    ])('%s', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });
  });

  describe('marks', () => {
    it.each([
      ['@a(x)', '(@a x)'],
      ['@disc(b^2 - 4ac)', '(@disc (- (^ b 2) (& 4 a c)))'],
      ['x = @r(1/2)', '(= x (@r (frac 1 2)))'],
      ['@lhs(f(x)) = @rhs(2x)', '(= (@lhs (call f x)) (@rhs (& 2 x)))'],
      // A mark is an operand: it takes part in products, powers, fractions and arguments.
      ['2@m(x)', '(& 2 (@m x))'],
      ['@m(x)^2', '(^ (@m x) 2)'],
      ['x^@m(2)', '(^ x (@m 2))'],
      ['@m(x)/@n(y)', '(frac (@m x) (@n y))'],
      ['sqrt(@d(b^2 - 4ac))', '(sqrt (@d (- (^ b 2) (& 4 a c))))'],
      ['sin @m(x)', '(fn sin sub=- sup=- (@m x))'],
      ['sum(i=1..n) @t(a_i)', '(sum (= i 1) n (@t (_ a i)))'],
      ['f(@m(x), y)', '(call f (@m x) y)'],
      // Several marks, nested marks and one id twice.
      ['@a(x) + @b(y)', '(+ (@a x) (@b y))'],
      ['@a(x + @b(y))', '(@a (+ x (@b y)))'],
      ['@x(a) + @x(b)', '(+ (@x a) (@x b))'],
      // A mark holds anything a bracket holds, a list included.
      ['@m(a, b)', '(@m (list a b))'],
      ['@m(a = b)', '(@m (= a b))'],
      ['@m( x )', '(@m x)'],
    ])('reads %j', (input, expected) => {
      expect(tree(input)).toBe(expected);
    });

    it('adds no brackets: they are written inside', () => {
      expect(tree('@m((a + b))')).toBe('(@m (grp () (+ a b)))');
    });

    it('keeps the content as written', () => {
      const node = parse('x = @d(  b^2 - 4ac )');
      expect(node.type === 'relation' && node.right.type === 'mark' && node.right.source).toBe(
        'b^2 - 4ac',
      );
    });

    it('takes ids with digits, underscores and hyphens', () => {
      expect(tree('@step-2(x) + @a_1(y) + @B(z)')).toBe('(+ (+ (@step-2 x) (@a_1 y)) (@B z))');
    });

    it.each([
      ['@a', 'Expected "(" right after "@a" at position 2'],
      ['@a x', 'Expected "(" right after "@a" at position 2'],
      ['@a (x)', 'Expected "(" right after "@a" at position 2'],
      ['@a[x]', 'Expected "(" right after "@a" at position 2'],
      ['@a()', 'The mark "@a" is empty at position 0'],
      ['x + @a()', 'The mark "@a" is empty at position 4'],
      ['@a(x', 'Missing ")" at the end of the expression'],
      ['@a(x]', 'Expected ")" but found "]" at position 4'],
      ['@a(x))', 'Unexpected ")" at position 5'],
      ['@(x)', 'Expected a name after "@" at position 0'],
      ['@1(x)', 'Expected a name after "@" at position 0'],
      ['x @', 'Expected a name after "@" at position 2'],
      ['@a-(x)', 'Expected "(" right after "@a" at position 2'],
    ])('rejects %j', (input, message) => {
      expect(() => parse(input)).toThrow(message);
    });

    it('reports the position of an empty mark', () => {
      try {
        parse('x + @a()');
        expect.unreachable();
      } catch (error) {
        expect((error as MathSyntaxError).position).toBe(4);
      }
    });

    it('parses a formula without marks to the tree it always did', () => {
      expect(JSON.stringify(parse('f(x) = 0.5x^2 + 2x - 1/2'))).not.toContain('"mark"');
    });
  });

  describe('errors', () => {
    it.each([
      ['+', 'Unexpected end of expression'],
      ['x +', 'Unexpected end of expression'],
      ['* x', 'Unexpected "*" at position 0'],
      ['x * * y', 'Unexpected "*" at position 4'],
      ['= 5', 'Unexpected "=" at position 0'],
      ['x = = 5', 'Unexpected "=" at position 4'],
      ['x ; y', 'Unexpected ";" at position 2'],
      ['x .. y', 'Unexpected ".." at position 2'],
      ['^2', 'Unexpected "^" at position 0'],
      ['x, , y', 'Unexpected "," at position 3'],
      ['x y )', 'Unexpected ")" at position 4'],
    ])('rejects %j', (input, message) => {
      expect(() => parse(input)).toThrow(message);
    });

    it('passes on the tokenizer error for an unknown character', () => {
      expect(() => parse('x $ y')).toThrow('Unexpected character "$" at position 2');
      expect(() => parse('x @ y')).toThrow('Expected a name after "@" at position 2');
    });

    it('reports the position', () => {
      try {
        parse('1 + * 2');
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(MathSyntaxError);
        expect((error as MathSyntaxError).position).toBe(4);
      }
    });
  });
});
