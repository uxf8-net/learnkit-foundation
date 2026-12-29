# CLAUDE.md

Guidance for Claude Code (claude.ai/code) in this repository.

**Read [`AGENTS.md`](AGENTS.md) first.** It holds the commands, the architecture decisions and the gotchas, and it is the source of truth. This file only points to it and repeats the rules that matter most.

## Where things are

- [`AGENTS.md`](AGENTS.md): commands, repository structure, architecture decisions, gotchas, publishing. Long: read the section you need.
- [`docs/PLAN.md`](docs/PLAN.md): roadmap, branching and commit conventions, Definition of Done.
- [`docs/RELEASING.md`](docs/RELEASING.md): npm and GitHub Pages releases (all manual).
- [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md): WCAG 2.1 AA conformance; never claim more than a test shows.
- [`CONTRIBUTING.md`](CONTRIBUTING.md): how to propose a change.

## Rules that matter most

- Never push to `main` (protected). Use `feat/`, `fix/` or `chore/` branches and PRs.
- Commits: Conventional Commits, `type(scope): description`. Scopes: `learn.ui`, `learn.ui-react`, `learn.expr`, `learn.brand`, `learn.storybook`, `tooling`.
- A public API change of a published package needs a changeset (`pnpm changeset`). Don't run `pnpm version-packages` outside a release branch.
- A change to a `learn.ui` component, form field or event also needs the matching `learn.ui-react` wrapper.
- Nothing publishes by itself. Don't run or trigger `publish.yml` or `storybook-pages.yml` unless asked.
- Components use tokens only (no hard-coded colors, sizes or durations), no `any` without a comment, and `.mdx` tables are HTML tables.
- This is a public repository: no private names or personal details in code or docs.
- Update `AGENTS.md` when you establish a new convention.

## Before you finish

`pnpm check`, `pnpm type-check` and `pnpm test:coverage` (every file at 90%). For components also `pnpm test:storybook` and `pnpm test:e2e`; for `package.json` `files`/`exports` or the Stencil config, `pnpm verify:package`.

Requires Node ≥ 24 and pnpm 12 (pinned in `packageManager`; an older host pnpm fails with `Failed to switch pnpm to v12`: run `pnpm self-update` outside the repo).
