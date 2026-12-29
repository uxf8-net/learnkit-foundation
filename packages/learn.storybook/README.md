# @uxf8/learn.storybook

The one Storybook of the LearnKit monorepo. It documents every `@uxf8/learn.*` package in a single
site (one URL, one sidebar, one theme toolbar). The package is private and not published, and it holds
no stories: they stay in the package they document, next to the code (`src/**/__stories__/*.stories.ts`,
package-wide pages in `src/stories`). The design is in `docs/archive/1.4-storybook.md`.

```bash
pnpm storybook          # dev server on http://localhost:6006 (builds learn.ui first)
pnpm build-storybook    # static build into packages/learn.storybook/storybook-static
pnpm test:storybook     # every story of every package, rendered and its play function run, in Chromium
```

Run them from the repository root: turbo builds the packages the Storybook needs first.
The Playwright e2e specs of `@uxf8/learn.ui` run against `storybook-static` (`pnpm test:e2e`).

## Adding a package to the Storybook

1. Put the stories under the package's `src/`, with a `title:` in the package's own sidebar group
   (`Math/…`). `Components/…` belongs to `learn.ui` (grouped as `Components/Layout`, `Typography`, `Forms`,
   `Math display`, `Math input`); the title gives the story id the e2e specs use. Add the group to `storySorts` in
   `.storybook/main.ts` to place it in the sidebar.
2. Add the package's directory name to `packages` in `.storybook/main.ts`, and the package to this
   package's `devDependencies` (`workspace:*`) so turbo builds it first.
3. If it ships custom elements, add a static dir for its bundle in `main.ts` and a glob in
   `.storybook/vitest.setup.ts`.
4. A component's stories carry `tags: ['autodocs']`: the documentation page is generated from its JSDoc
   (see `stencil.config.ts` in `learn.ui`). A package with custom elements needs the same kind of manifest
   (`setCustomElementsManifest` in `.storybook/preview.ts` takes one manifest; merge the `modules`).
5. The package keeps `storybook`, `@storybook/addon-docs` and `@storybook/web-components-vite` as
   devDependencies: its stories import them.
