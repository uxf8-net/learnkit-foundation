# @uxf8/learn.ui

Design system and web component library for LearnKit: design tokens as CSS custom properties and accessible,
themeable web components with the `lk-` prefix, built with [Stencil](https://stenciljs.com). They work in any
framework, or in none.

- **Accessible by design.** Built for WCAG 2.1 AA; see the
  [accessibility statement](https://github.com/uxf8-net/learnkit-foundation/blob/main/docs/ACCESSIBILITY.md) for what is verified, and how.
- **Themeable.** Every color, size and space is a `--lk-*` token, with light and dark themes.
- **Form-ready.** The form controls take part in `<form>` submission, validation and reset.
- **Typed.** Every component's props and events are typed.

> **Status: pre-release (0.x).** The API can still change between minor versions.

## Install

```sh
npm install @uxf8/learn.ui
```

## Use

### In an app with a bundler (Vite, webpack, Rollup, …)

Import the components you use. Each one is tree-shakeable and has no runtime dependencies.

```js
import '@uxf8/learn.ui/tokens.css'; // design tokens (--lk-*), light and dark themes
import { defineCustomElement as defineButton } from '@uxf8/learn.ui/components/lk-button';
import { defineCustomElement as defineInput } from '@uxf8/learn.ui/components/lk-input';

defineButton();
defineInput();
```

Components you do not import cost nothing.

```html
<lk-input label="Email" type="email" required></lk-input>
<lk-button variant="primary" type="submit">Subscribe</lk-button>
```

### With a script tag

For a page without a build step, load the lazy-loading bundle (the components download as they are used) and
the stylesheet. Serve the package's `dist/` folder, or use a CDN that mirrors npm:

```html
<link rel="stylesheet" href="https://unpkg.com/@uxf8/learn.ui/dist/learn-ui/learn-ui.css" />
<script type="module" src="https://unpkg.com/@uxf8/learn.ui/dist/learn-ui/learn-ui.esm.js"></script>
```

`learn-ui.css` is the design tokens plus the global utility classes (spacing, display, flex, text alignment,
visually hidden); `tokens.css` is the tokens alone.

> The lazy loader (`@uxf8/learn.ui` and `@uxf8/learn.ui/loader`) loads its component chunks at runtime, which
> bundlers such as Vite cannot follow: use the per-component entry points there. To register every component
> in a bundled app, call each component's `defineCustomElement()`.

### In a React app

Use [`@uxf8/learn.ui-react`](https://www.npmjs.com/package/@uxf8/learn.ui-react): the same components as typed React
components (`<LkButton variant="primary">`), with no registration code.

## Entry points

| Import                             | What it is                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `@uxf8/learn.ui/components/<name>` | One component, e.g. `lk-button`: `defineCustomElement()` and its class (bundler apps); `<name>.js` works too |
| `@uxf8/learn.ui/tokens.css`        | The design tokens                                                                                            |
| `@uxf8/learn.ui/learn-ui.css`      | The tokens and the utility classes                                                                           |
| `@uxf8/learn.ui`                   | The lazy bundle (script tag), and the TypeScript types                                                       |
| `@uxf8/learn.ui/loader`            | `defineCustomElements()` for the lazy loader                                                                 |

## TypeScript

```ts
import type { Components } from '@uxf8/learn.ui';

const props: Components.LkButton = {
  variant: 'primary',
  size: 'md',
  disabled: false,
  type: 'button',
};
```

The `JSX` namespace is exported for typing the elements in JSX and TSX. The declarations import each other with
explicit extensions, so `moduleResolution: "nodenext"` and `"bundler"` both resolve every type (from the release after 0.3.1).

## Components

`lk-button`, `lk-card`, `lk-checkbox`, `lk-checkbox-group`, `lk-container`, `lk-grid`, `lk-grid-item`,
`lk-heading`, `lk-input`, `lk-math`, `lk-math-input`, `lk-math-keyboard`, `lk-paragraph`, `lk-radio`, `lk-radio-group`, `lk-select`, `lk-stack`, `lk-textarea`.
Each one's props, events, slots, CSS parts and custom properties are documented in its `readme.md` in the
[repository](https://github.com/uxf8-net/learnkit-foundation/tree/main/packages/learn.ui/src/components), and shown in
the Storybook.

## Theming

Set `data-theme="dark"` (or `"light"`) on any element to switch it and everything inside it. Override the
`--lk-*` tokens to make the system your own; the Storybook has guides for tokens, theming and the utility classes.

## License

[MIT](LICENSE)
