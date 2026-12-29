# @uxf8/learn.ui-react

The web components of [`@uxf8/learn.ui`](https://www.npmjs.com/package/@uxf8/learn.ui) as React components: typed
props, typed refs, and no registration code. The wrappers are generated from the components by
[`@stencil/react-output-target`](https://stenciljs.com/docs/react), so they cannot drift from them.

## Install

```bash
npm install @uxf8/learn.ui-react @uxf8/learn.ui react react-dom
```

`@uxf8/learn.ui` is a **peer dependency**: one copy of the components per page (a custom element can be defined once),
and you choose its version. This package works with the version range it names. React 18 and 19 are supported.

## Use

```tsx
import '@uxf8/learn.ui/tokens.css';
import '@uxf8/learn.ui/learn-ui.css';
import { LkButton, LkCard, LkMath, LkMathInput, LkSelect } from '@uxf8/learn.ui-react';

export function Question() {
  return (
    <LkCard variant="outlined">
      <LkMath display="block" expression="1/2 + 1/3" locale="en" />
      <LkMathInput label="Your answer" name="answer" locale="en" keyboard="auto" />
      <LkSelect
        label="Questions"
        value="5"
        onChange={(event) => console.log(event.currentTarget.value)}
      >
        <option value="5">5</option>
        <option value="10">10</option>
      </LkSelect>
      <LkButton variant="primary" type="submit">
        Check
      </LkButton>
    </LkCard>
  );
}
```

- Importing a wrapper defines its custom element; nothing else is needed. Import only what you use, and a bundler
  leaves the rest out.
- Props are the properties of the component, typed (`variant="nope"` does not compile). Standard React props
  (`className`, `onClick`, `ref`, `id`, `aria-*`) work as usual.
- A `ref` is the element, with its methods and properties: `useRef<ComponentRef<typeof LkMathInput>>(null)`.
- Form fields send a bubbling `change` event whose value is `event.currentTarget.value`; use `onChange`.
- The components render on the server as their plain tags and become interactive in the browser, so they work in a
  static export or server rendering. Each wrapper file starts with `'use client'` for the Next.js App Router.
- A component draws itself a moment after it is in the page and is then marked with the class `hydrated`. To move
  focus to one right after it was added, wait for that class.

The Storybook has a live React example and a guide (**React** in the sidebar).

## Versions

The wrappers are generated for a version of `@uxf8/learn.ui` and released with it: a new component or property in
`learn.ui` arrives in a new version of this package. Use matching versions.

## Development

The wrappers in `src/components/` are written by `pnpm build` of `learn.ui` (`stencil.config.ts`) and committed, so a
change to a component shows up in review. CI fails if a build changes them. Do not edit them by hand.

```bash
pnpm --filter @uxf8/learn.ui build   # regenerates the wrappers
pnpm --filter @uxf8/learn.ui-react build
pnpm --filter @uxf8/learn.ui-react verify:package   # pack, install into an empty project, render, compile types
```

MIT License.
