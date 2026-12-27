# @uxf8/learn.expr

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
