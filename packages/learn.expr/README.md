# @uxf8/learn.expr

The math expression engine of LearnKit: the plain-text formula syntax of `lk-math` as a library, in plain
TypeScript without a DOM (it runs in a browser, in Node and in a worker).

The engine behind [`lk-math`](https://github.com/uxf8-net/learnkit) and the LearnKit math trainer. It has no
dependencies, and `@uxf8/learn.ui` bundles it, so the UI package does not depend on it. The API is `0.x`: it may
change in a minor version until `1.0.0`, with an entry in the [changelog](CHANGELOG.md).

```bash
npm install @uxf8/learn.expr
```

## What it has

| Export                                                                 | What it does                                                                                                                |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `parse(text)`                                                          | The syntax tree (`MathNode`, see `src/ast.ts`), or a `MathSyntaxError` with a position                                      |
| `toSpeech(tree, locale)`                                               | The spoken form in `en` or `de`                                                                                             |
| `tokenize(text)`                                                       | The tokens, with positions, for editors and keyboards                                                                       |
| `collectMarks`, `stripMarks`, `parseHighlights`                        | Named parts of a formula (`@name(...)`) and the `highlight` value                                                           |
| `LEXICONS`, `MATH_LOCALES`, `resolveMathLocale`                        | The words per language                                                                                                      |
| `evaluate(tree, env)`                                                  | The value: exact (`BigInt` fractions) where possible, a float where not; or why there is none (`undefined`, `unsupported`)  |
| `equivalent(a, b)`                                                     | Whether two formulas are the same function of their letters, by sampling at 12 seeded points                                |
| `check(text, spec, { locale })`                                        | Whether an answer is right for an `AnswerSpec` (`number`, `equation-solution`, `expression`), and if not, why (a `Verdict`) |
| `isInteger`, `isDecimal`, `isLowestTerms`, `isReducible`, `isExpanded` | The form of an answer, judged on the tree the learner wrote                                                                 |

The tree records what was written, not what it evaluates to; `evaluate` is what turns it into a number.

## Checking an answer

```ts
import { check, ratio } from '@uxf8/learn.expr';

check('3/6', { kind: 'number', value: ratio(1, 2), form: 'lowestTerms' });
// { ok: false, reason: 'not-simplified' }: the value is right, the fraction can be reduced
check('0,5', { kind: 'number', value: ratio(1, 2) }, { locale: 'de' });
// { ok: true, readAs: '0.5' }
check('2x + 2', { kind: 'expression', value: '2(x+1)' });
// { ok: true }
```

What the evaluator does and does not do: whole numbers, decimals and fractions are exact; `sqrt(2)`, `sin` and
powers with a fractional exponent are floats, compared with a relative tolerance (default 1e-9). Division by zero,
an even root of a negative number and `0^0` have no value, and an answer without a value is never right. A letter
in front of brackets (`x(x+1)`) is a product. `log` is the logarithm to base 10 (`log_2(x)` has a base). Sums,
products with limits, integrals, limits, matrices, vectors, subscripted letters and primes are `unsupported`.
Numbers beyond 2048 bits and exponents beyond 64 are refused, not computed.

## Commands

```bash
pnpm --filter @uxf8/learn.expr build          # tsc to dist/ (what learn.ui reads; build it before learn.ui's tests)
pnpm --filter @uxf8/learn.expr test           # Vitest, Node
pnpm --filter @uxf8/learn.expr test:coverage  # with the 90 % per-file gate
pnpm --filter @uxf8/learn.expr type-check
```

Sources import each other as `./parser.ts`; the build rewrites that to `./parser.js`, so the emitted package
loads in Node.

## Adding a language

A file like `src/locales/en.ts`, a `MATH_LOCALES` entry and the value in `MathLocale` (`locales/types.ts`). The
lexicon spec checks that no word is missing. `@uxf8/learn.ui` needs its keyboard words and its `MathLocale` union
extended too (see `AGENTS.md`).
