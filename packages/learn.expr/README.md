# @uxf8/learn.expr

The math expression engine of LearnKit: the plain-text formula syntax of `lk-math` as a library, in plain
TypeScript without a DOM (it runs in a browser, in Node and in a worker).

**Private, for now.** It is bundled into `@uxf8/learn.ui` (a `devDependency` there), which is why the published
UI package has no runtime dependency on it. It is not on npm. See `docs/TC_MATH_TRAINER.md` (Milestone 2.1).

## What it has

| Export                                          | What it does                                                                           |
| ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| `parse(text)`                                   | The syntax tree (`MathNode`, see `src/ast.ts`), or a `MathSyntaxError` with a position |
| `toSpeech(tree, locale)`                        | The spoken form in `en` or `de`                                                        |
| `tokenize(text)`                                | The tokens, with positions, for editors and keyboards                                  |
| `collectMarks`, `stripMarks`, `parseHighlights` | Named parts of a formula (`@name(...)`) and the `highlight` value                      |
| `LEXICONS`, `MATH_LOCALES`, `resolveMathLocale` | The words per language                                                                 |

The tree records what was written, not what it evaluates to. (An evaluator and an answer checker are Step 2 of
the Math Trainer.)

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
