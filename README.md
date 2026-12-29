# LearnKit

Building blocks for interactive learning applications in mathematics: accessible, themeable web components and an
engine that reads, speaks and checks math expressions. Everything here is open source (MIT) and published to npm.

The components are framework-agnostic [Stencil](https://stenciljs.com/) web components, so they work inside React, Vue,
plain HTML, or any other environment without change; React 19 gets typed wrappers.

---

## Packages

| Package                                            | Description                                                                                                          |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [`@uxf8/learn.ui`](packages/learn.ui/)             | Design system and web components (`lk-*`): design tokens, forms, layout, math display, math keyboard and input       |
| [`@uxf8/learn.ui-react`](packages/learn.ui-react/) | The components as React 19 wrappers, written by hand and tested against `learn.ui`; no runtime dependency            |
| [`@uxf8/learn.expr`](packages/learn.expr/)         | Math expression engine: parser, speech, exact evaluation, answer checking. Plain TypeScript, bundled into `learn.ui` |

Each is on [npm](https://www.npmjs.com/org/uxf8) with its source, tests and release workflow in this repository, and the
npm page shows where and how a version was built (provenance). The components are documented, with every variant as a
story, in the Storybook: <https://uxf8-net.github.io/learnkit-foundation/>.

Private workspace packages that support this repository: `learn.storybook` (the documentation site, not published) and
`learn.brand` (the logo and icons for it; see its README for their licence).

---

## Tech Stack

| Concern                 | Choice                                                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| Package manager         | [pnpm](https://pnpm.io/) with workspaces + catalog                                        |
| Monorepo orchestration  | [Turborepo](https://turbo.build/)                                                         |
| Component authoring     | [Stencil 4](https://stenciljs.com/)                                                       |
| Styling                 | Sass + CSS custom properties                                                              |
| Testing                 | [@stencil/vitest](https://github.com/stenciljs/vitest) + [Vitest](https://vitest.dev/)    |
| End-to-end & a11y tests | [Playwright](https://playwright.dev/) + [axe-core](https://github.com/dequelabs/axe-core) |
| Component documentation | [Storybook](https://storybook.js.org/)                                                    |
| Versioning & changelog  | [Changesets](https://github.com/changesets/changesets)                                    |
| Linting & formatting    | [Biome](https://biomejs.dev/)                                                             |
| Language                | TypeScript (strict mode)                                                                  |

---

## Getting Started

**Prerequisites:** Node.js ≥ 24 and pnpm ≥ 11.28.4. The repo pins pnpm 12 via `packageManager`, and pnpm switches to it
automatically; older pnpm versions (e.g. 10.x) fail with `Failed to switch pnpm to v12…` — run `pnpm self-update` outside the
repo to fix that.

```bash
# Install all dependencies
pnpm install

# Build all packages
pnpm build

# Run all tests
pnpm test

# Run the unit tests with coverage (fails below the thresholds; HTML report in packages/learn.ui/coverage)
pnpm test:coverage

# Pack the libraries as npm would and check them as a consumer (exports, types, a real browser); publishes nothing
pnpm verify:package

# Run every story as a test in a real Chromium (the results also show in Storybook: `pnpm storybook`, then "Run tests" in the sidebar)
pnpm test:storybook

# End-to-end tests (Playwright, Chromium; builds Storybook first). One-time: pnpm --filter @uxf8/learn.ui exec playwright install chromium
pnpm test:e2e

# Lint + format check
pnpm check

# Auto-fix formatting
pnpm format
```

### Per-package commands

```bash
# Start learn.ui dev server
pnpm --filter @uxf8/learn.ui start

# Start the Storybook of all packages on http://localhost:6006
pnpm storybook

# Test a single package
pnpm --filter @uxf8/learn.ui test

# Type-check a single package
pnpm --filter @uxf8/learn.ui type-check

# The expression engine (plain TypeScript, no browser needed)
pnpm --filter @uxf8/learn.expr test
```

---

## Repository Structure

```
learnkit-foundation/
├── .changeset/                # Changesets config and pending changelog entries
├── .github/
│   ├── dependabot.yml         # weekly updates of the dependencies and the actions
│   └── workflows/
│       ├── ci.yml             # check → type-check → test → build → Storybook build; the guard and the secret scan
│       ├── e2e.yml            # story tests and Playwright end-to-end tests, run manually for any branch or tag
│       ├── publish.yml        # checks, dry run and, if asked, publishes one package to npm from main, with provenance (manual)
│       └── storybook-pages.yml # builds Storybook and, if asked, deploys it to GitHub Pages (manual)
├── docs/
│   ├── ACCESSIBILITY.md       # WCAG 2.1 AA conformance by criterion, how it is tested, known gaps
│   ├── PLAN.md                # Roadmap of the libraries and the development conventions
│   └── RELEASING.md           # How a version reaches npm (Changesets, trusted publishing, provenance) and the Storybook reaches Pages
├── packages/
│   ├── learn.brand/           # @uxf8/learn.brand — private: logo, app icon, tab icons (for the Storybook)
│   ├── learn.expr/            # @uxf8/learn.expr — the math expression engine, bundled into learn.ui
│   ├── learn.storybook/       # @uxf8/learn.storybook — private: the one Storybook for all packages
│   ├── learn.ui/              # @uxf8/learn.ui — Stencil web components
│   └── learn.ui-react/        # @uxf8/learn.ui-react — the components as React 19 wrappers
├── tooling/
│   └── tsconfig/              # Shared TypeScript configs (base, stencil)
├── AGENTS.md                  # Conventions and commands for AI assistants (and a good map for people)
├── CLAUDE.md                  # Short entry point for Claude Code: points to AGENTS.md and repeats the key rules
├── CONTRIBUTING.md            # How to propose a change
├── SECURITY.md                # How to report a vulnerability
├── biome.json                 # Shared linter + formatter config
├── LICENSE                    # MIT license (the code only; see packages/learn.brand/README.md for the brand)
├── package.json               # Workspace root — scripts delegate to Turborepo
├── pnpm-workspace.yaml        # Workspace + dependency catalog
└── turbo.json                 # Task pipeline
```

---

## Documentation

- [`docs/PLAN.md`](docs/PLAN.md): the roadmap of the libraries and the development conventions
- [`docs/RELEASING.md`](docs/RELEASING.md): how a version reaches npm, with provenance, and how the Storybook reaches GitHub Pages
- [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md): what the components do for WCAG 2.1 AA, how each criterion is verified, and what has not been verified
- Package READMEs: [`learn.ui`](packages/learn.ui/README.md), [`learn.ui-react`](packages/learn.ui-react/README.md), [`learn.expr`](packages/learn.expr/README.md)

## Contributing

Issues are welcome, pull requests are by invitation: see [`CONTRIBUTING.md`](CONTRIBUTING.md). [`AGENTS.md`](AGENTS.md) has the commands,
the architecture decisions and the gotchas. To report a vulnerability, see [`SECURITY.md`](SECURITY.md).

Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): description`
Allowed scopes: `learn.ui`, `learn.ui-react`, `learn.expr`, `learn.brand`, `learn.storybook`, `tooling`

## License

[MIT](LICENSE) for the code. The LearnKit name, logo and icons are not covered: see [`packages/learn.brand`](packages/learn.brand/README.md).
