# @uxf8/learn.expr

**Read, speak, evaluate and check school-level math written as plain text.** The engine behind
[`lk-math`](https://github.com/uxf8-net/learnkit-foundation) and for checking answers in learning applications, as a small library in TypeScript:
no DOM, no dependencies, ESM only. It runs in browsers, Node and workers.

```ts
import { check, parse, ratio, toSpeech } from '@uxf8/learn.expr';

toSpeech(parse('(a+b)/(c+d)'), 'en');
// 'fraction with numerator a plus b and denominator c plus d'

check('2x + 2', { kind: 'expression', value: '2(x+1)' });
// { ok: true }: a different way of writing the same expression
check('3/6', { kind: 'number', value: ratio(1, 2), form: 'lowestTerms' });
// { ok: false, reason: 'not-simplified' }: the value is right, the fraction can be reduced
```

```bash
npm install @uxf8/learn.expr
```

It is for things like exercises with automatic feedback, accessible math (a spoken form for screen readers) and
editors that need to tokenize a formula. It is **not** a computer algebra system and not a LaTeX parser: it
does not simplify, differentiate or integrate, and it reads one plain-text syntax (below).

## The syntax

You write a formula the way you would type it in a message. No markup to learn.

| You write                                                   | It means                                                                                           |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `1/2`, `(a+b)/(c+d)`, `3x/2`                                | fractions; spaces decide what goes in (`1/2 x` is ½·x, `1/2x` is 1 over 2x)                        |
| `x^2`, `x_1`, `x^(n+1)`, `e^-x`                             | powers and subscripts apply to the next atom only; use brackets for more                           |
| `2x`, `2(x+1)`, `x y`                                       | implicit multiplication (`x(x+1)` is a product, not a function call)                               |
| `sqrt(x)`, `root(3, x)`, `abs(x)`                           | roots and absolute values (`\|x\|` works too)                                                      |
| `sin x`, `ln(x)`, `log_2(x)`                                | functions: sin, cos, tan, cot, sec, csc, arcsin…, sinh…, log, ln, lg, exp, min, max, gcd, lcm, det |
| `pi`, `alpha`, `Delta`, `inf`                               | constants and Greek letters by name                                                                |
| `<=`, `>=`, `!=`, `+-`, `->`, `=`                           | relations and operators, or the glyphs themselves (`≤`, `±`, `·`)                                  |
| `sum(i=1..n) i^2`, `int(0..1) x^2 dx`, `lim(x->0) sin(x)/x` | big operators: parsed and spoken, but not evaluated                                                |
| `@disc(b^2 - 4ac)`                                          | a **mark**: a named part of a formula (see [Marks](#marks))                                        |

The full list, with each form typeset, is the **Syntax** page of the
[LearnKit Storybook](https://uxf8-net.github.io/learnkit-foundation/) (Components → Math display → Syntax).

## Parsing

```ts
import { MathSyntaxError, parse, tokenize } from '@uxf8/learn.expr';

const tree = parse('1/2 + x^2'); // a MathNode: { type: 'binary', op: '+', left: …, right: … }

try {
  parse('2 +');
} catch (error) {
  if (error instanceof MathSyntaxError) error.position; // 3, the index in the input
}

tokenize('2x + 1'); // [{ type: 'number', value: '2', start: 0, end: 1 }, { type: 'variable', … }, …]
```

`parse` returns a tree of **what was written**: it does not evaluate. `2/4` stays a fraction with numerator 2 and
denominator 4, which is what lets the checker tell "right value, not reduced" from "right". The node types
(`MathNode` and its members) are exported as types. `tokenize` gives the tokens with positions, for editors and
keyboards, and also throws a `MathSyntaxError` for input it cannot read.

## Speech

```ts
import { parse, toSpeech } from '@uxf8/learn.expr';

toSpeech(parse('x = (-b +- sqrt(b^2 - 4ac)) / (2a)'), 'en');
// 'x equals fraction with numerator minus b plus or minus the square root of b squared minus 4 a c,
//  end root and denominator 2 a'
toSpeech(parse('(a+b)/(c+d)'), 'de');
// 'Bruch mit Zähler a plus b und Nenner c plus d'
```

The spoken form is built for a screen reader: it says how the formula is grouped, so that `1/2x` and `(1/2)x`
sound different. Languages: `'en'` and `'de'` (`MATH_LOCALES`, with the words in `LEXICONS`).
`resolveMathLocale('de-AT')` is `'de'` and falls back to `'en'` for anything else.

## Marks

A mark gives a part of a formula a name and changes neither how it reads nor what it means. A page can then point at
the part (highlight it, make it clickable).

```ts
import { collectMarks, parse, parseHighlights, toSpeech } from '@uxf8/learn.expr';

const tree = parse('x = (-b +- sqrt(@disc(b^2 - 4ac))) / (2a)');
collectMarks(tree).map((mark) => mark.id); // ['disc']
parseHighlights('disc:warning'); // which marks are highlighted, and in which tone
toSpeech(tree, 'en', new Set(['disc']));
// '… the square root of highlighted: b squared minus 4 a c, end highlighted, end root …'
```

`stripMarks(tree)` returns the tree without marks. Tones: `accent`, `success`, `warning`, `error`, `info`, `muted`
(`MARK_TONES`). A highlighted mark is announced in the speech, so that what is emphasised on the screen is not lost
to someone who cannot see it.

## Evaluating

```ts
import { evaluate, formatValue, parse, ratio } from '@uxf8/learn.expr';

const result = evaluate(parse('3/6 + 1/3'), {});
// { ok: true, value: { kind: 'rational', n: 5n, d: 6n } }
if (result.ok) formatValue(result.value); // '5/6'

evaluate(parse('x^2 + 1'), { x: ratio(3) }); // letters get values through the environment: 10
evaluate(parse('sqrt(2)'), {}); // { ok: true, value: { kind: 'float', value: 1.4142… } }
evaluate(parse('1/0'), {}); // { ok: false, reason: 'undefined', what: 'division by zero' }
evaluate(parse('x + 1'), {}); // { ok: false, reason: 'unsupported', what: 'free-variable', variable: 'x' }
```

- **Exact where it can be.** Whole numbers, decimals and fractions are `BigInt` fractions (`kind: 'rational'`), so
  `0.1 + 0.2` is exactly `0.3` and `1/3 + 1/3 + 1/3` is exactly `1`. Roots, trigonometric functions and
  non-integer powers are floats (`kind: 'float'`).
- **No guessing.** A formula with no value says why: `undefined` (division by zero, an even root of a negative
  number, `0^0`) or `unsupported` (a sum, limit, integral, matrix, vector, subscripted letter, prime, or a letter
  that has no value in the environment). Numbers beyond 2048 bits and exponents beyond 64 are refused.
- Value helpers: `ratio`, `fromDecimal`, `float`, `add`, `subtract`, `multiply`, `divide`, `negate`, `same`,
  `toNumber`, `formatValue`. `log` is the logarithm to base 10; `log_2(x)` has a base.

## Are two formulas the same?

```ts
import { equivalent, parse } from '@uxf8/learn.expr';

equivalent(parse('2(x+1)'), parse('2x+2'));
// { verdict: 'equal', compared: 12, skipped: 0, domainsDiffer: false }
equivalent(parse('x^2'), parse('2x'));
// { verdict: 'different', at: { x: … } }: a value of x where they disagree
equivalent(parse('x/x'), parse('1'));
// { verdict: 'equal', compared: 10, skipped: 2, domainsDiffer: true }
```

Two formulas are equivalent when they are the same function of their letters. The engine decides by **sampling**: it
evaluates both at 12 seeded points (0, 1, −1, 2, ½, then seeded random fractions) and compares exactly where it can.
That is not a proof, but for polynomials of school degree it does not fail in practice, and it is deterministic. A
point where one side has no value is skipped and counted (`skipped`; `domainsDiffer` says whether the other side had
one), and fewer than 6 comparable points is `cannot-decide`, never "equal". `variablesOf(tree)` lists the letters.

## Checking an answer

`check(text, spec, { locale })` judges what a learner typed against an `AnswerSpec` and, if it is wrong, says why.

```ts
import { check, ratio } from '@uxf8/learn.expr';

check('0,5', { kind: 'number', value: ratio(1, 2) }, { locale: 'de' });
// { ok: true, readAs: '0.5' }: in a German interface the decimal comma is understood, and said so
check('0,5', { kind: 'number', value: ratio(1, 2) }, { locale: 'en' });
// { ok: false, reason: 'not-a-number' }
check('x = 4', { kind: 'equation-solution', variable: 'x', value: 4 }); // { ok: true }
check('(x+1)^2', { kind: 'expression', value: 'x^2 + 2x + 1', form: 'expanded' });
// { ok: false, reason: 'wrong-form' }: the right expression, but not multiplied out
```

**What can be asked** (`AnswerSpec`):

| `kind`              | The answer is…                                                           | Options                                                                                            |
| ------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `number`            | a number: `3`, `1/2`, `0.5`, `2 sqrt(2)`                                 | `value`; `form`; `decimals` (round to this many places); `tolerance`                               |
| `equation-solution` | the solution of an equation: `x = 3` or just `3`                         | `variable`, `value`, `form`, `decimals`, `tolerance`                                               |
| `expression`        | an expression in letters, equal to `value`                               | `value` (a string); `variables` (the letters allowed); `form`; `upToConstant`, `constant`          |
| `solutions`         | all solutions, in any order: `1, -2`, `x = 1, x = -2`, `{1, -2}`         | `values` (empty: "no solution"); `variable`; `form`; `tolerance`                                   |
| `tuple`             | a point or tuple, in order: `(3, 2)`, `P(3, 2)`, or `x = 3, y = 2`       | `values` (or `'none'`, `'infinite'`); `variables` (for the named form); `label`; `tolerance`       |
| `interval`          | an interval `(2, 5]`, `]2; 5]`, `[2, inf)` or an inequality `2 < x <= 5` | `from`, `to` (`null`: unbounded), `fromClosed`, `toClosed`; `variable`; `notation`                 |
| `limit`             | a number, `inf`, `-inf` (or `∞`), or "does not exist"                    | `value` (a number, `'inf'`, `'-inf'` or `'none'`)                                                  |
| `quantity`          | a number and a unit: `12 cm`, `3.5 m^2`, `80 km/h`, `12,50 €`            | `value`, `unit`; `convert` (accept another unit of the same kind); `form`, `decimals`, `tolerance` |
| `comparison`        | one of `<`, `=`, `>`                                                     | `value`                                                                                            |

The forms: for a number, `any`, `integer`, `decimal`, `lowestTerms`, `primeFactors` (`2^2 * 3 * 5`) and `periodic`
(`0.8(3)`: the digits in brackets repeat, and a finite decimal is fine; for `number` and `quantity`). For an
expression, `any`, `expanded`, `factored` (`x(x+1)`, `(x+1)^2`), `standard` (expanded and collected, `x^2 - 3x + 2`)
and `vertex` (`a(x-d)^2 + e`).

```ts
import { check, ratio } from '@uxf8/learn.expr';

check('-2, 1', { kind: 'solutions', values: [1, -2] }); // { ok: true }
check('1', { kind: 'solutions', values: [1, -2] }); // { ok: false, reason: 'incomplete', detail: '1 missing' }
check('x = 3, y = 2', { kind: 'tuple', values: [3, 2], variables: ['x', 'y'] }); // { ok: true }
check(']2; 5]', { kind: 'interval', from: 2, to: 5, toClosed: true }); // { ok: true }: German brackets
check('2 < x <= 5', { kind: 'interval', from: 2, to: 5, toClosed: true }); // { ok: true }
check('-inf', { kind: 'limit', value: '-inf' }); // { ok: true }
check('0.12 m', { kind: 'quantity', value: 12, unit: 'cm', convert: true }); // { ok: true }
check('0.12 m', { kind: 'quantity', value: 12, unit: 'cm' });
// { ok: false, reason: 'wrong-unit', detail: 'another unit' }
check('3.1416', { kind: 'number', value: Math.PI, decimals: 2 }); // { ok: false, reason: 'not-rounded' }
check('x^3/3 + C', { kind: 'expression', value: 'x^3/3', upToConstant: true }); // { ok: true }
```

Several answers in one text are separated by a comma or, in a German interface, by a semicolon (`1,5; 2`, which
leaves the comma free as a decimal comma). `∅`, `{}`, `none`, `no solution` and `keine Lösung` are read as "no
solution". What none of these cover yet: a union of intervals, a domain written as a set (ℝ without a point), a
list of pairs.

**What comes back** (`Verdict`): `{ ok: true, readAs? }` or `{ ok: false, reason, detail? }`, where `reason` is one of:

| `reason`         | Meaning                                                                               |
| ---------------- | ------------------------------------------------------------------------------------- |
| `empty`          | nothing was entered                                                                   |
| `unreadable`     | not a formula (`detail` has the parser's message and position)                        |
| `not-a-number`   | a formula, but not a number where one was asked (`x`, `1, 2`)                         |
| `unsupported`    | uses something the evaluator does not do (`detail` says what)                         |
| `wrong-value`    | readable, evaluates, and is wrong (`detail` may say which item, or "open or closed")  |
| `not-simplified` | the value is right and a fraction can be reduced                                      |
| `wrong-form`     | the value is right and it is not in the requested form                                |
| `incomplete`     | every item is right and some are missing (`solutions`)                                |
| `not-rounded`    | right up to rounding, and not rounded as asked (too many places, or a fraction)       |
| `missing-unit`   | a number without the unit that was asked for                                          |
| `wrong-unit`     | an unknown unit, one that measures something else, or another one than asked for      |
| `cannot-decide`  | the checker could not decide: a problem of the exercise, not a mistake of the learner |

The first five are about _reading_ the answer and the rest about _judging_ it; an application usually treats the
reading problems as "try again" and counts only a judged answer. The helpers are exported too: the form predicates
`isInteger`, `isDecimal`, `isLowestTerms`, `isReducible`, `isExpanded`, `isFactored`, `isCollected`, `isVertexForm`,
`isPrimeFactorisation` (they judge the tree the learner wrote), `equivalentUpToConstant`, `roundTo`,
`parsePeriodic`, and `parseUnit` with `sameDimension` for units.

## Good to know

- **A letter in front of brackets is a product:** `x(x+1)` is x·(x+1), as it is meant in school math. `x3` reads as
  `x·3`, and `2^3^2` is a syntax error (use brackets).
- **Letters match known words first, from the left:** `xi` is ξ and `pi` is π. Write `x i` or `x*i` for a product
  of the letters.
- **`parse` is not a validator of meaning.** `1/0` parses; `evaluate` says it has no value.
- **Determinism:** nothing here uses the clock or `Math.random`; sampling uses a fixed seed, so a verdict is
  repeatable.

## TypeScript

The package ships its types. Everything above is typed: `MathNode` and the node interfaces, `Token`, `Value`,
`Rational`, `Float`, `EvalResult`, `Environment`, `Equivalence`, `AnswerSpec`, `Verdict`, `Reason`, `NumberForm`,
`MathLocale`, `Lexicon`, `Highlights`, `MarkTone`.

## Stability

Version `0.x`: the API may change in a minor version until `1.0.0`; every change is in the
[changelog](CHANGELOG.md). Languages today are English and German.

## Development

This package lives in the [LearnKit monorepo](https://github.com/uxf8-net/learnkit-foundation) (`packages/learn.expr`).

```bash
pnpm --filter @uxf8/learn.expr build          # tsc to dist/ (what learn.ui reads; build it before learn.ui's tests)
pnpm --filter @uxf8/learn.expr test           # Vitest, Node
pnpm --filter @uxf8/learn.expr test:coverage  # with the 90 % per-file gate
pnpm --filter @uxf8/learn.expr type-check
pnpm --filter @uxf8/learn.expr verify:package # pack, install into an empty project, use it
```

Sources import each other as `./parser.ts`; the build rewrites that to `./parser.js`, so the emitted package loads in
Node. **Adding a language:** a file like `src/locales/en.ts`, a `MATH_LOCALES` entry and the value in `MathLocale`
(`locales/types.ts`); the lexicon spec checks that no word is missing. `@uxf8/learn.ui` needs its keyboard words and
its `MathLocale` union extended too (see the repository's `AGENTS.md`).

## License

[MIT](LICENSE)
