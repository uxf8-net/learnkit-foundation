# Releasing

How a version of a LearnKit library reaches npm, and how the documentation site reaches GitHub Pages. **Nothing
publishes by itself:** both are manual GitHub Actions workflows that build and check by default and release only when
you turn their switch on. An npm release runs only from `main`, and only after a person approved the `npm` GitHub
environment.

| What                                                                          | Where        | Workflow              | Switch    | Environment (approval)       |
| ----------------------------------------------------------------------------- | ------------ | --------------------- | --------- | ---------------------------- |
| The libraries `@uxf8/learn.ui`, `@uxf8/learn.ui-react` and `@uxf8/learn.expr` | npm          | `publish.yml`         | `publish` | `npm`                        |
| The Storybook (documentation)                                                 | GitHub Pages | `storybook-pages.yml` | `deploy`  | `github-pages` (no approval) |

`@uxf8/learn.brand` and `@uxf8/learn.storybook` are private and are never published.

## How every workflow behaves

- Run it from the **Actions** tab (**Run workflow**). Pick the ref in "Use workflow from".
- With its switch **off** (the default) it installs, checks, tests and builds, and uploads the result as an artifact
  (or, for npm, runs `npm publish --dry-run`). Nothing is released. Use this on any branch.
- With the switch **on** it releases. `publish.yml` stops with an error on any ref but `main` and then waits until a
  required reviewer approves its environment. The Storybook workflow is meant to run on `main` too; GitHub's
  `github-pages` environment may restrict the branches.
- Runs of one channel never overlap (`concurrency`), and a running release is never cancelled by a newer run.

## The libraries on npm (`publish.yml`)

Three packages, one workflow: pick the package in the **package** input. Everything below holds for all of them.

Releases use [Changesets](https://github.com/changesets/changesets) and npm trusted publishing (OIDC): there is
**no npm token** in the repository, and every version gets a **provenance statement**.

1. Every change to the public API or behavior of `@uxf8/learn.ui`, `@uxf8/learn.ui-react` or `@uxf8/learn.expr` comes
   with a changeset (`pnpm changeset`, name the packages it affects). `learn.ui` bundles `learn.expr`: a change in the
   engine that `lk-math` users should get needs a changeset for **both** packages, as it reaches them only with a
   `learn.ui` release. `learn.ui-react` wraps the components of `learn.ui`, so a new component, field or event there
   needs its wrapper (a test fails otherwise).
2. To release, create a release branch, run `pnpm version-packages` (it bumps every package with a pending
   changeset, writes the changelogs and removes the used changesets), and merge that pull request into `main`. Name the
   branch `release/<package>-<version>` (for example `release/learn.expr-0.2.1`) if one package is released, and
   `release/<date>` (`release/2027-01-10`) if one pull request bumps several: a version number alone does not say which
   package it is for.
3. Run **Publish to npm** on `main`. First with `publish` off (checks, `verify:package`, `changeset status`, dry run),
   then with `publish` on. Approve the `npm` environment when asked. If the release pull request bumped several
   packages, run the workflow once for each (publishing checks only the pending changesets of the chosen package). The
   checks depend on the package: `@uxf8/learn.ui` runs everything (Chromium, the whole workspace build and tests);
   `@uxf8/learn.ui-react` builds `learn.ui` first, runs its wrapper tests and verifies the packed wrappers;
   `@uxf8/learn.expr`, which has no DOM and no dependencies, runs Biome, its own type-check, tests with coverage and
   `verify:package` only.
4. Check the package page on npm: the version, and the **provenance** section with a link to the source commit and the
   workflow run. Check the Storybook, if the docs changed.

A published version cannot be replaced. A bad release is fixed by a new patch version (and, if needed,
`npm deprecate` on the bad one).

### Checking provenance

On the npm page of a version, **Provenance** says "Built and signed on GitHub Actions" and links the commit, the
repository and the workflow run that built it. From a project that installs the packages, `npm audit signatures` checks
the registry signatures and the provenance attestations of everything installed.

Provenance exists only for versions published by `publish.yml` from this public repository. Earlier versions were
published from a private repository or by hand; their pages have no provenance, or a statement whose source link does
not open. That is expected, and it does not change what the packages contain.

### One-time setup of the repository (the owner's)

1. GitHub environments: `npm` with required reviewers, and `github-pages` (Settings → Environments).
2. On npm, for **each** of the three packages: Settings → Trusted publisher → GitHub Actions, organization `uxf8-net`,
   repository `learnkit-foundation`, workflow `publish.yml`, environment `npm`, publishing from GitHub Actions allowed. The
   fields must match exactly. With the setting that allows publishing off, npm answers `403 OIDC permission denied`.
3. Settings → Actions → General: workflow permissions read-only by default, approval for workflows of first-time
   contributors. Settings → Code security: secret scanning with push protection, private vulnerability reporting.
4. A ruleset for `main`: changes by pull request, the **CI** job required, no force pushes.
5. Settings → Pages → Build and deployment → Source: **GitHub Actions**.

### The first release of a package (by hand)

A package that is not on npm yet cannot have a trusted publisher, so its first version is published from a
maintainer's machine, without provenance (which only CI can create):

1. On `main`, up to date and clean: `pnpm install`, `pnpm check`, `pnpm test:coverage`, `pnpm verify:package`.
2. Log in to **npmjs.com** (`npm login --registry https://registry.npmjs.org/`; the account that owns the `@uxf8`
   scope). To be sure `npm` and `pnpm` publish to npmjs, create a local, git-ignored `.npmrc` at the repository root
   with the single line `@uxf8:registry=https://registry.npmjs.org/` (no credentials). Delete it after publishing.
3. In the package folder: `pnpm publish --dry-run` (read the file list), then
   `pnpm publish --provenance=false --access public`. npm asks for your one-time password.
4. On npm: add the trusted publisher entry (see above).
5. Tag the release (`git tag @uxf8/<package>@<version> && git push origin @uxf8/<package>@<version>`) and, if you want
   one, create the GitHub release with the changelog section as its notes.
6. From then on, releases of the package go through changesets and the workflow.

## The Storybook on GitHub Pages (`storybook-pages.yml`)

Publishes to <https://uxf8-net.github.io/learnkit-foundation/>. Run it on `main` with `deploy` on after a change to the
components, their stories or the documentation pages. A bad deploy is replaced by running the workflow again on a
fixed `main`.

## Related

- [`PLAN.md`](PLAN.md): the roadmap and the development conventions (branches, commits, releases).
- [`ACCESSIBILITY.md`](ACCESSIBILITY.md): what is verified for WCAG 2.1 AA, and how.
- [`../CONTRIBUTING.md`](../CONTRIBUTING.md) and [`../SECURITY.md`](../SECURITY.md).
