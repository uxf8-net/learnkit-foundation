// Setup for the story tests (the `storybook` project in vitest.config.ts).
//
// In Storybook, preview-head.html loads the lazy bundle from learn.ui's dist/learn-ui. The test browser
// doesn't use that page, so the components come from the self-contained dist/components build instead,
// which needs no chunks fetched at runtime. Both come from `stencil build`.
//
// The glob registers every component, so a new one needs no change here. A further package that ships
// custom elements adds its own glob below.
const components = import.meta.glob<{ defineCustomElement: () => void }>(
  '../../../packages/learn.ui/dist/components/lk-*.js',
  { eager: true },
);

for (const component of Object.values(components)) component.defineCustomElement();
