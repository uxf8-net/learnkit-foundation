# @uxf8/learn.expr

## 0.2.1

### Patch Changes

- 394f067: Published from the public repository, with a provenance statement on the npm page that links each version to its source commit and workflow run. No change to the code of the libraries; the `learn.expr` README no longer mentions an application.

## 0.2.0

### Minor Changes

- 51cdb7f: `check` can judge more kinds of answer. New `AnswerSpec` kinds: `solutions` (all solutions of an equation, in any order, or none), `tuple` (a point or tuple, also "no solution" and "infinitely many"), `interval` (as `(2, 5]`, `]2; 5]` or `2 < x <= 5`), `limit` (a number, `inf`, `-inf`, or does not exist), `quantity` (a number with a unit, optionally in another unit of the same kind) and `comparison` (`<`, `=`, `>`). A `number` can ask for a rounding (`decimals`) and the forms `primeFactors` and `periodic` (`0.8(3)`); an `expression` for the forms `factored`, `standard` and `vertex`, or an answer up to an added constant (`upToConstant`, e.g. an antiderivative). New `Reason`s: `incomplete`, `not-rounded`, `missing-unit`, `wrong-unit`. New exports: `isFactored`, `isCollected`, `isVertexForm`, `isPrimeFactorisation`, `equivalentUpToConstant`, `roundTo`, `decimalPlaces`, `parsePeriodic`, `parseUnit`, `sameDimension`, `splitQuantity` and the types `ExpressionForm`, `Num`, `Unit`, `Dimension`. What worked before works unchanged, but the `AnswerSpec` and `Reason` types are wider: code that reads `spec.value` or switches over `Reason` without narrowing needs a case for the new members.

## 0.1.1

### Patch Changes

- A consumer-facing README for the npm page: the plain-text syntax, and parsing, speech, marks, evaluating, equivalence and answer checking, each with a short example, the reasons a check can fail, and the pitfalls. No change to the code or the API.

## 0.1.0

First public release. The math expression engine of LearnKit, which `@uxf8/learn.ui` has always bundled, as a package of its own: plain TypeScript, no DOM, no dependencies.

- `parse` and `tokenize`: the plain-text formula syntax of `lk-math` as a syntax tree and as tokens with positions; `MathSyntaxError` carries a position.
- `toSpeech`: the spoken form in English and German (`LEXICONS`, `resolveMathLocale`).
- Marks: `collectMarks`, `stripMarks`, `parseHighlights`.
- `evaluate`: exact values (`BigInt` fractions) where possible, a float where forced, and the reason when there is no value.
- `equivalent`: whether two formulas are the same function of their letters, by sampling at seeded points.
- `check`: whether an answer is right for an `AnswerSpec` (a number, the solution of an equation or an expression), with a `Verdict` that says why not, and the form predicates `isInteger`, `isDecimal`, `isLowestTerms`, `isReducible`, `isExpanded`.

The API is `0.x`: it may change in a minor version until `1.0.0`.
