# Plan for this repository

## Vision

**A framework for creating interactive learning applications in the field of mathematics and physics.**

The framework enables developers and educators to build engaging, curriculum-aligned learning experiences. It is
framework-agnostic by design: all UI primitives are web components (Stencil), so they work inside React, Vue, plain
HTML, or any other environment without change.

---

## Goals

**Phase 1** established the foundation: a design system and component library (`@uxf8/learn.ui`) as Stencil web
components, together with the full monorepo tooling and CI pipeline.

**Phase 2** added what an exercise needs beyond components: the math expression engine (`@uxf8/learn.expr`: parse,
speak, evaluate exactly, check an answer) and typed React wrappers for the components (`@uxf8/learn.ui-react`).

Applications built on these libraries live elsewhere; this repository is the libraries, their tests, their
documentation and their release pipeline.

---

## Repository Structure

```
learnkit-foundation/
├── .changeset/            # Changesets config and pending changelog entries
├── .github/
│   ├── dependabot.yml     # weekly updates of the dependencies and the actions
│   └── workflows/         # CI, end-to-end tests, publishing to npm, Storybook on Pages
├── docs/
│   ├── ACCESSIBILITY.md   # WCAG 2.1 AA conformance by criterion, how it is tested, known gaps
│   ├── PLAN.md            # This file — roadmap and conventions
│   ├── RELEASING.md       # How a version reaches npm (Changesets, trusted publishing, provenance) and the Storybook reaches Pages
│   └── archive/           # Design documents of finished milestones: 1.4 Storybook, 1.5 and 1.6 math display and input
├── packages/
│   ├── learn.brand/       # @uxf8/learn.brand — private: app icon, logo, tab icons (Storybook serves them)
│   ├── learn.expr/        # @uxf8/learn.expr — the math expression engine (on npm), bundled into learn.ui
│   ├── learn.storybook/   # @uxf8/learn.storybook — private: the one Storybook for all packages (stories stay in each package)
│   ├── learn.ui/          # @uxf8/learn.ui — design system & web components
│   └── learn.ui-react/    # @uxf8/learn.ui-react — the components as React 19 wrappers, written by hand and tested against learn.ui
├── tooling/
│   └── tsconfig/          # Shared TypeScript configs (base, stencil)
├── AGENTS.md              # AI assistant instructions (commands, arch decisions, gotchas)
├── CLAUDE.md              # Short entry point for Claude Code, points to AGENTS.md
├── CONTRIBUTING.md        # How to propose a change
├── SECURITY.md            # How to report a vulnerability
├── biome.json             # Shared linter + formatter config
├── LICENSE                # MIT license (the code, not the brand)
├── package.json           # Workspace root (no source code here)
├── pnpm-workspace.yaml    # Workspace + dependency catalog
└── turbo.json             # Task pipeline
```

Each package under `../packages` that is not private is independently publishable to npm under the `@uxf8` scope.

---

## Tech Stack

| Concern                 | Choice                       | Rationale                                                     |
| ----------------------- | ---------------------------- | ------------------------------------------------------------- |
| Package manager         | pnpm                         | Fast, strict hoisting, native workspace support               |
| Monorepo orchestration  | Turborepo                    | Incremental builds, remote caching, task pipelines            |
| Component authoring     | Stencil                      | Outputs standard web components; works in any framework       |
| Styling                 | Sass + CSS custom properties | Sass for authoring; custom properties for runtime tokens      |
| Linting & formatting    | Biome                        | One fast tool replaces ESLint + Prettier; single root config  |
| Unit tests              | Vitest + `@stencil/vitest`   | Vite-native, fast, Stencil-aware component testing            |
| End-to-end & a11y tests | Playwright + axe-core        | Real-browser form, keyboard and WCAG checks against Storybook |
| Component documentation | Storybook                    | Visual library, interaction tests, design review              |
| Versioning & changelog  | Changesets                   | Semver management per package, auto-generated changelogs      |
| Language                | TypeScript (strict mode)     | Type safety across all packages; no implicit `any`            |

---

## Packages

### `@uxf8/learn.ui`

Design system and component library. All components are Stencil web components.

Tech stack: TypeScript, Sass, Stencil, Vitest, Playwright, Storybook.

Component groups planned:

Milestone 1.3 (the first release scope):

- **Foundation**: design tokens (color, typography, spacing, layout, shape, motion) as CSS custom properties
- **Typography**: heading, paragraph
- **Form inputs**: input, textarea, checkbox, radio, select, button
- **Layout**: grid, stack, container, global utility classes

Later additions (not in Phase 1 milestones; to be scheduled before or alongside the Phase 2 apps that need them):

- **Math inputs**: number pad, fraction input, expression input _(Milestone 1.6: `lk-math-keyboard` and `lk-math-input`, concept `archive/1.6-math-keyboard.md`)_
- **Math display**: equation renderer _(`lk-math` is implemented: its own parser, MathML output, no KaTeX and no LaTeX input)_, number line
- **Feedback**: progress bar, score badge, hint tooltip, result card
- **Containers**: card _(`lk-card` already implemented)_, modal, step wizard, exercise shell

### `@uxf8/learn.expr`

The math expression engine: tokenizer, parser, exact evaluation, speech in German and English, equivalence checking and
answer checking with a verdict that says why an answer is wrong. Plain TypeScript, no DOM, no dependencies. `learn.ui`
bundles it for `lk-math`; it is also published on its own.

### `@uxf8/learn.ui-react`

The `learn.ui` components as typed React 19 wrappers, written by hand (no runtime dependency, no code generator), with a
drift guard that fails when a component, a form field or an event of `learn.ui` has no wrapper.

---

## Phase Roadmap

### Phase 1 — Foundation

#### Milestone 1.1 — Monorepo Bootstrap

- [x] pnpm workspaces configured (`../pnpm-workspace.yaml`) with catalog
- [x] Turborepo pipeline (`../turbo.json`): `build`, `test`, `lint`, `type-check`
- [x] Shared `tsconfig/base.json`, `tsconfig/stencil.json` in `../tooling/tsconfig`
- [x] Biome (replaces ESLint + Prettier) — single `../biome.json` at repo root
- [x] Root `../package.json` scripts delegate to `turbo`
- [x] `../.gitignore`, `.node-version` set
- [x] `../AGENTS.md` created with bootstrap commands and conventions
- [x] CI pipeline (GitHub Actions): Biome check, type-check, test, build, and Storybook build on every push and PR to `main`; the Playwright end-to-end tests run in a separate workflow that is triggered manually for a branch or tag

#### Milestone 1.2 — Design Tokens

Conventions

- All tokens are CSS custom properties named `--lk-<category>-<name>` (e.g. `--lk-color-primary-500`,
  `--lk-space-4`); the prefix matches the `lk-` tag prefix.
- Two tiers: **primitive** tokens (raw scales, e.g. `--lk-color-blue-500`) and **semantic** tokens that components
  consume (e.g. `--lk-color-text`, `--lk-color-border-focus`). Components never reference primitives directly.
- Single source of truth: tokens are defined once in Sass partials (`src/styles/tokens/`); the CSS custom property
  output (`tokens.css`) is generated from them, so values are never duplicated by hand.
- Tokens are loaded by consumers via a standalone `tokens.css` (or `learn-ui.css`, which includes it). Components read
  them from the document and never redefine them in their shadow styles, so a theme set on an ancestor
  (`data-theme`) applies to them.

Checklist

- [x] Color palette: primary, neutral, and semantic (success/warning/error/info), each as a 50–900 scale
- [x] Semantic color roles: text, text-muted, surface, border, focus, and on-<semantic> colors; all text/background
      pairs meet WCAG 2.1 AA contrast (4.5:1 text, 3:1 UI components), verified by a script or test
- [x] Color themes: light theme (default) and dark theme via `[data-theme="dark"]` / `prefers-color-scheme`, by
      overriding semantic tokens only
- [x] Typography: font families (sans, mono, and a math font stack for typeset formulas), size scale, weights, line heights,
      letter spacing
- [x] Spacing scale on a 4px grid (`--lk-space-1` = 4px, …), also used for sizing
- [x] Layout tokens: breakpoints (sm/md/lg/xl) and container max-widths (shared by components and utility classes;
      note: CSS custom properties cannot be used in media queries, so breakpoints also exist as Sass variables)
- [x] Shape and elevation: border widths, border radius scale, box shadows, z-index scale
- [x] Focus ring token (color, width, offset) used by all interactive components
- [x] Motion tokens: duration, easing, and a `prefers-reduced-motion` override that disables non-essential motion
- [x] Tokens exposed as CSS custom properties (`tokens.css`) plus Sass partials for internal use, generated from one source
- [x] Storybook set up for Stencil web components, with token documentation pages (color swatches with contrast
      info, type specimen, spacing, radius/shadow, motion) and a light/dark theme switcher
- [x] CI builds Storybook (`build-storybook`) and `../AGENTS.md` lists the new Storybook and token commands
- [x] Changesets initialized (`../.changeset`), since the Definition of Done requires entries from this milestone on

#### Milestone 1.3 — Core Component Library

The library must provide at least the following three groups. Everything is built on the Milestone 1.2 tokens
(no hard-coded colors, sizes, or durations).

**Typography**

- [x] `lk-heading` — levels 1–6; visual size is independent of semantic level (`level` vs. `size` props)
- [x] `lk-paragraph` — body, lead, and small variants; consistent line length and vertical rhythm

**Form inputs**

- [x] `lk-input` — text-like types (text, number, email, password, …) with label, hint, and error message
- [x] `lk-textarea`
- [x] `lk-checkbox` (including indeterminate state) and `lk-checkbox-group`
- [x] `lk-radio` and `lk-radio-group`
- [x] `lk-select`
- [x] `lk-button` — variants: primary, secondary, ghost; submit/reset/button types
- [x] Shared form behaviour: `disabled`, `required`, `readonly`, and invalid states; native form participation
      (form-associated custom elements, so values are submitted with the surrounding `<form>`); consistent
      `change`/`input` events

**Layout**

- [x] Grid — `lk-grid` / `lk-grid-item` (or equivalent) with a 12-column system and responsive breakpoints
- [x] Spacing — `lk-stack` (vertical/horizontal gap) and `lk-container` (max-width, page padding), driven by the
      4-point spacing tokens
- [x] Global utility classes shipped as a standalone stylesheet (`learn-ui.css`): spacing (margin/padding),
      display, flex/alignment, text alignment, visually-hidden; documented in Storybook
- [x] Utility classes and grid use the breakpoint tokens from Milestone 1.2 (no separate breakpoint definitions)

**Math display**

- [x] `lk-math` — typesets a plain-text formula (`f(x) = 0.5x^2 + 2x - 1/2`) as MathML with no runtime dependency:
      fractions, powers, roots, sums, integrals, limits, vectors, matrices; spoken form in English and German for
      assistive technology; syntax documented on the "Components / Math display / Syntax" page

**Quality bar (applies to every component)**

- [x] Storybook story covering all props and states, Vitest unit tests, JSDoc-annotated API
- [x] Keyboard navigation and ARIA roles/labels implemented for all interactive components; visible focus styles
- [x] Theming only via CSS custom properties and `::part`; no framework-specific code
- [x] Story tests: every story is also run as a test in a real Chromium with `@storybook/addon-vitest`, and Storybook
      shows the axe results in an Accessibility panel _(they extend the Playwright suite, they don't replace it)_
- [x] Brand: a gold app icon, a sidebar logo and a tab icon in the private `@uxf8/learn.brand` package, used by Storybook
- [x] Cross-browser smoke tests: Chrome, Firefox, Safari _(the whole Playwright suite passes in Chromium, Firefox and WebKit, Safari's engine; it runs Chromium by default and all three on demand with `E2E_ALL_BROWSERS=1` or the manual e2e workflow's option)_

#### Milestone 1.4 — QA & First Release

- [x] 80%+ unit test coverage across `@uxf8/learn.ui` _(100% statements, functions and lines and 98% branches; CI enforces 90% on every file with `pnpm test:coverage`)_
- [x] WCAG 2.1 AA accessibility audit passed _(automated and scripted audit of every component in both themes, written up criterion by criterion in `docs/ACCESSIBILITY.md`; the pass with real screen readers and devices is still to do and listed there)_
- [x] One Storybook for all `@uxf8/learn.*` packages, in the private `@uxf8/learn.storybook` package; stories stay in each package's `__stories__` folder _(plan: `docs/archive/1.4-storybook.md`)_
- [x] A generated documentation page for every component (description, properties, slots, parts, CSS properties) from the JSDoc, via a Custom Elements Manifest
- [x] Storybook deployed to GitHub Pages _(the manual `storybook-pages` workflow is ready; the first deploy needs Settings → Pages → Source: GitHub Actions)_
- [x] Package published to npm: `@uxf8/learn.ui@0.1.0` _(released 2026-12-22. The first release is 0.x, as the API is still settling. It was published by hand with 2FA, as `--provenance=false`, because a trusted publisher can only be configured for a package that already exists; the next releases go through the manual `publish` workflow, see the comment at the top of `publish.yml`)_
- [x] React 19 wrappers published as `@uxf8/learn.ui-react@0.1.0` _(released 2026-12-29 by hand, without provenance; hand-written, no runtime dependency, tested in Chromium against the components; `0.1.1` followed through `publish.yml`, with provenance)_
- [x] `CHANGELOG.md` generated via Changesets _(`packages/learn.ui/CHANGELOG.md`, from `pnpm version-packages`; `format` is off in `.changeset/config.json` because Changesets runs `pnpm exec @biomejs/biome`, which fails: Biome formats the file in `pnpm check`)_

#### Milestone 1.5 — Math display for solutions and exercises

The apps need to point at parts of a formula and to let learners click them. Plan and decisions:
`archive/1.5-math-interactive.md`. Marks are `@id(...)` in the expression; `highlight` lights them up, `interactive`
makes them activatable.

- [x] Prototype: styled and clickable MathML boxes in Chromium, Firefox and WebKit _(it showed that vertical padding and margins on MathML rows are laid out differently per engine: marks have inline padding only)_
- [x] `lk-math` syntax for marks: `@id(...)`, in the tokenizer, parser, MathML and speech (English and German)
- [x] Highlighting: the `highlight` prop with tones, applied without re-rendering; cues in the spoken form
- [x] Interactive mode: the `interactive` prop, the `lk-mark-activate` event, hidden buttons with the focus mirrored on the formula
- [x] Accessibility: axe, contrast per tone in both themes, forced colors, reduced motion _(`e2e/math-interaction.spec.ts`)_
- [x] Stories, unit and Playwright tests (Chromium, Firefox, WebKit), syntax page and docs
- [x] Manual pass with screen readers, real high-contrast mode and touch (`docs/ACCESSIBILITY.md`, items 9 and 10)
- [x] Released as `@uxf8/learn.ui@0.2.0`, `0.2.1` and `0.2.2` _(both through the manual `publish` workflow. `0.2.0`: release PR #39; its first run skipped the publish job until the npm lookup in `publish.yml` was fixed. `0.2.1` has no code change: it tested trusted publishing, whose first attempts failed with a 403 until an npm setting was corrected. The workflow no longer has a token; `0.2.2` was the first tokenless release and is on npm, confirmed)_

#### Milestone 1.6 — Math input for answers

The apps need learners to enter a formula or a number as an answer, on a phone or tablet as well as with a hardware
keyboard. Plan and decisions: `archive/1.6-math-keyboard.md` (approved). Two components in `@uxf8/learn.ui`, on one pure editing
engine built on the `lk-math` tokenizer and parser: `lk-math-keyboard` reports key presses as events,
`lk-math-input` is the form field with the live preview. Output is text in the `lk-math` syntax. The open questions
of the concept are answered (keypad with `.` only plus a hint for a decimal comma, `keyboard="auto"`, templates for `sum`, `prod`, `int`, `lim` and `frac`, the short status line).

- [x] Step 0, prototype: caret, selection, undo and `inputmode="none"` for an input in a shadow root, in Chromium, Firefox and WebKit _(results are in the concept: `execCommand('insertText')` with focus in the field, `setRangeText` plus `input` when a key has it; a phone was not available, so `inputmode="none"` on devices stays for the manual pass)_
- [x] Editing engine in `src/utils/math/` (`keys.ts`, `edit.ts`, `suggest.ts`): token-aware editing, bracket pairing, fraction and power rules, smart row; key names in English and German _(unit specs as tables; every key's result parses)_
- [x] `lk-math-keyboard`: pages and presets (`numpad`, `basic`, `algebra`, `full`), `disabled-keys`, `lk-key` event, one tab stop with arrow keys, status line, touch-sized keys _(Step 2; with `for` to bind a native field; Playwright in `e2e/math-keyboard.spec.ts`)_
- [x] `lk-math-input`: form-associated field with preview, `keyboard` modes, validation on change and submit, the spoken form as description, a hint for a decimal comma (`0,5`), the enter key _(Step 3; `e2e/math-input.spec.ts`)_
- [x] Accessibility: axe in both themes, contrast pairs for the keys, forced colors, reduced motion, 320 px reflow, key sizes (`e2e/math-keyboard.spec.ts` in Chromium, Firefox and WebKit)
- [x] Stories, unit and Playwright tests, the syntax page (how each part is typed), `docs/ACCESSIBILITY.md`, AGENTS and README
- [ ] Manual pass with VoiceOver, TalkBack, NVDA, voice control, switch access and touch (`docs/ACCESSIBILITY.md`)
- [x] Released as a minor version of `@uxf8/learn.ui` (0.3.0) _(through the manual `publish` workflow, tokenless)_
- [x] Docked keyboard for `lk-math-input` (`keyboard-placement="docked"`) _(released 2026-12-30 as `@uxf8/learn.ui@0.4.0`, with `@uxf8/learn.ui-react@0.1.2`, through `publish.yml`, with provenance)_

---

### Phase 2 — Engine and React wrappers

#### Milestone 2.1 — Math expression engine

There is no design document: the rules are in the sources and specs. Each step was its own PR.

- [x] Step 1: engine moved to `@uxf8/learn.expr`, bundled into `learn.ui`, published as `@uxf8/learn.expr@0.1.0` _(the first version by hand, as for `learn.ui` 0.1.0; `publish.yml` has a package choice for later releases)_
- [x] Step 2: evaluator and answer checker (exact rationals, equivalence by sampling, form predicates, decimal comma), and the answer shapes (lists, tuples, intervals, limits, quantities, comparisons) _(`0.2.0`)_

#### Milestone 2.2 — React wrappers

- [x] `@uxf8/learn.ui-react` 0.1.0: hand-written React 19 wrappers, a drift guard against `learn.ui`, tests in a real browser, `verify:package` as a consumer _(published by hand, without provenance; later versions go through `publish.yml`)_

#### Later additions

Components that the libraries do not have yet (see "Later additions" under `learn.ui`): feedback (progress bar, score
badge, hint tooltip, result card), containers (modal, step wizard, exercise shell) and a number line.

---

## Development Conventions

### Documentation layout

- `docs/*.md` is public documentation only (`ACCESSIBILITY.md`, `RELEASING.md`, this roadmap). No technical concepts or
  implementation plans there.
- A concept for a milestone in progress lives in `docs/concepts/`; a finished one moves to `docs/archive/`.
- Concept file names are lowercase and start with the milestone number of this roadmap, so that they sort in
  roadmap order: `<milestone>-<topic>.md` (`1.5-math-interactive.md`, `1.6-math-keyboard.md`). The first line is the
  milestone's title from this roadmap: `# Milestone 1.6 — Math input for answers`.
- When a milestone is done, move its concept (`git mv`), fix the links in `README.md`, `AGENTS.md`, this file and
  the package READMEs, and say so in the concept's status line.

### Branching Strategy

| Branch           | Purpose                                             |
| ---------------- | --------------------------------------------------- |
| `main`           | Always releasable; protected; direct pushes blocked |
| `feat/<name>`    | New features                                        |
| `fix/<name>`     | Bug fixes                                           |
| `chore/<name>`   | Tooling, dependencies, docs                         |
| `release/<name>` | Release preparation (Changesets), see RELEASING.md  |

### Commit Format

Conventional Commits: `type(scope): short description`

Allowed types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `style`, `ci`

Scope is the package short name: `learn.ui`, `learn.ui-react`, `learn.expr`, `learn.storybook`, `learn.brand`, or `tooling`. It may be omitted for
repo-wide changes (e.g. `docs: update PLAN.md`).

Examples:

```
feat(learn.ui): add lk-stack component
fix(learn.ui): correct lk-button focus ring on Safari
test(learn.expr): add edge cases for division by zero
chore(tooling): upgrade stencil to 4.x
```

### Code Style

- TypeScript strict mode in all packages; no `any` without a comment explaining why
- Biome (lint + format) enforced in CI — `pnpm check` must pass before merge; `pnpm format` auto-fixes
- Component files follow Stencil conventions: one component per file, file named after the tag
- All `@uxf8/learn.ui` custom elements use the `lk-` tag prefix (e.g. `lk-button` in
  `src/components/lk-button/lk-button.tsx`); class names are `Lk<Name>`

### Testing

- Unit tests live in a `__tests__` folder next to the component: `src/components/lk-button/__tests__/lk-button.spec.tsx`
- Storybook stories live in a `__stories__` folder next to the component: `src/components/lk-button/__stories__/lk-button.stories.ts`
- Every public component must have at least one Vitest test covering its core behaviour
- Behavior that the unit-test DOM cannot prove (form association, real keyboard handling, focus, the accessibility
  tree) is covered by Playwright specs in `../packages/learn.ui/e2e`, run against the built Storybook with
  `pnpm test:e2e`; every story is also audited with axe (WCAG 2.1 A/AA) in both themes
- Run all tests from repo root: `pnpm test`
- Run tests for a single package: `pnpm --filter @uxf8/learn.ui test`

### Package Naming

- npm scope: `@uxf8`
- Package directory and npm name: `learn.<topic>` (e.g. `learn.ui`, `learn.expr`)
- Internal tooling packages are not published (marked `"private": true`)

---

## AI-Assisted Development Guidelines

This repository is designed to be developed with Claude Code assistance. The following conventions help AI assistants
(and new human contributors) work effectively:

- **`../AGENTS.md` at repo root**: always up to date with run commands, architecture decisions, and known gotchas. Update
  it whenever a new convention is established.
- **Everything here is a library or a tool** (`packages/`, `tooling/`): no application lives in this repository, and no package depends on one.
- **Small, focused packages**: each package has a single, clear responsibility. Prefer adding a new package over
  expanding an existing one's scope.
- **Explicit component APIs**: all component props, events, and slots documented in the package `../README.md` and via
  JSDoc in source.
- **Task granularity**: scope tasks to a single package or a small set of related files. Avoid cross-package changes in
  a single task unless the dependency relationship requires it.
- **Incremental phases**: the Phase 1 foundation stays stable; later work builds on it and does not change its contracts
  without a changeset.
- **Context hints**: use `// AI: <note>` inline comments to flag non-obvious design decisions so future AI context
  windows can pick them up without reading the full file history.
- **No lock-in**: never introduce a dependency that couples a component to a specific framework. All `@uxf8/learn.ui`
  components must remain plain web components.

---

## Definition of Done

A milestone is considered complete when **all** of the following are true:

1. All checklist items in the milestone are checked
2. CI is green: Biome check, type-check, tests, build, and Storybook build pass on `main`, and the manually triggered
   end-to-end workflow passes on the branch or tag being released
3. Every new or changed public component has a Storybook story (tokens: a documentation page)
4. `../AGENTS.md` reflects any new commands, packages, or conventions introduced
5. A Changesets entry exists for any change to a published package's public API
6. No `TODO` or `FIXME` comments remain in code introduced by the milestone
