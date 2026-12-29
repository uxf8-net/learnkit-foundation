# Contributing

Thank you for your interest in LearnKit. **Issues are welcome. Pull requests are limited to the maintainers and
invited collaborators**, so a pull request from anyone else cannot be opened. If you would like to change something,
open an issue first: describe the problem or the idea, and if we agree on a direction we will either do it or invite you
to send the change.

## Reporting a problem

Open an issue with the package and version (`@uxf8/learn.ui@0.3.2`), what you did, what you expected, and what happened.
For a component, a link to a [Storybook](https://uxf8-net.github.io/learnkit-foundation/) story that shows it, or a minimal HTML
snippet, helps most. **A security problem is not an issue:** see [`SECURITY.md`](SECURITY.md).

## Changing the code

This section is for maintainers and invited collaborators.

You need Node.js ≥ 24 and pnpm (see [`README.md`](README.md#getting-started)).

```bash
pnpm install
pnpm check          # Biome: lint and format
pnpm type-check
pnpm test:coverage  # unit tests; every file must stay at 90% statements, branches, functions and lines
pnpm build
```

Then, depending on what you changed:

- **A component, its styles or its stories:** `pnpm test:storybook` and `pnpm test:e2e` (Playwright and axe; needs
  `pnpm --filter @uxf8/learn.ui exec playwright install chromium` once). A component needs stories that show every prop
  and state, unit tests, and, for a new form control or keyboard behavior, an end-to-end spec. [`AGENTS.md`](AGENTS.md)
  explains the conventions ("A component is done when …").
- **A public API** (a prop, an event, a token, an export, the formula syntax): add a **changeset** with `pnpm changeset`
  and name the packages it affects. `learn.ui-react` needs a wrapper for every new component, field or event (a test
  fails until it has one).
- **Accessibility:** the components target WCAG 2.1 AA. A change that affects how a criterion is met updates
  [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md); never claim more than a test shows.
- **Packaging** (`package.json` `files` or `exports`, the Stencil config): run `pnpm verify:package`.

## Commits and pull requests

- Work on a branch (`feat/…`, `fix/…`, `chore/…`) and open a pull request against `main`. `main` is protected.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): description`, for
  example `fix(learn.ui): correct lk-button focus ring on Safari`. Scopes are the package short names, or `tooling`.
- Keep a pull request to one change. CI (Biome, type-check, tests with coverage, build, Storybook build) must be green.
- No `any` without a comment that says why, and no new runtime dependency in a library without a reason in the pull
  request: `learn.ui` and `learn.expr` have none, on purpose.

By contributing (an invited pull request) you agree that your contribution is licensed under the [MIT license](LICENSE) of the code. There is no
contributor license agreement. The LearnKit name, logo and icons are not part of that license (see
[`packages/learn.brand`](packages/learn.brand/README.md)).
