# @uxf8/learn.ui-react

The web components of [`@uxf8/learn.ui`](https://www.npmjs.com/package/@uxf8/learn.ui) as React components: typed
props, typed refs, typed events and no registration code. It is a thin layer (one small helper, one short file per
component, no runtime dependency) on what React 19 does for custom elements, and a test checks it against the
components, so it cannot drift from them.

## Install

```bash
npm install @uxf8/learn.ui-react @uxf8/learn.ui react react-dom
```

`@uxf8/learn.ui` is a **peer dependency**: one copy of the components per page (a custom element can be defined once),
and you choose its version. This package works with the version range it names. **React 19** is required: it is the version where React sets the
properties of a custom element and passes events to it.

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
- Form fields send a bubbling `change` event: use `onChange`. It is typed: `event.detail` and
  `event.currentTarget.value` are the new value (a `string`, a `boolean` for a checkbox or radio, a `string[]` for a
  checkbox group). The events a component declares are props too, named after the event: `onLkKey` listens to
  `lk-key` of `LkMathKeyboard`, with a typed `event.detail`.
- `className` is added to the classes the component keeps on its own element (`hydrated`), not instead of them.
- The components render on the server as their plain tags and become interactive in the browser, so they work in a
  static export or server rendering. Each wrapper file starts with `'use client'` for the Next.js App Router.
- A component draws itself a moment after it is in the page and is then marked with the class `hydrated`. To move
  focus to one right after it was added, wait for that class.

The Storybook has a live React example and a guide (**React** in the sidebar).

## Versions

The props come from the types of a version of `@uxf8/learn.ui`, and a new component or event in `learn.ui` arrives in a
new version of this package. Use matching versions.

## Development

The wrappers in `src/components/` are written by hand, one file per component, on `createComponent` in
`src/create-component.ts`. When `learn.ui` gets a component, a form field or an `@Event`, add or change the file;
`src/wrappers.node.spec.ts` fails until you do (every tag of the built manifest needs a wrapper, every declared event
a mapping, every field that sends `change` an `onChange`). The browser tests (`src/wrappers.spec.tsx`) run in Chromium
against the real components.

```bash
pnpm --filter @uxf8/learn.ui build   # the tests and the types need the built components
pnpm --filter @uxf8/learn.ui-react test:coverage   # 90% per file, like every package
pnpm --filter @uxf8/learn.ui-react build
pnpm --filter @uxf8/learn.ui-react verify:package   # pack, install into an empty project, render, compile types
```

MIT License.
