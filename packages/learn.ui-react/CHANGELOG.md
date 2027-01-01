# @uxf8/learn.ui-react

## 0.1.3

### Patch Changes

- Updated dependencies [22c1009]
- Updated dependencies [22c1009]
  - @uxf8/learn.ui@0.5.0

## 0.1.2

### Patch Changes

- 332f6eb: `lk-math-input` has a new `keyboard-placement` property. With `docked` the on-screen keyboard lies over the bottom of the viewport instead of in the page's flow: with a mouse an icon button in the field opens and closes it (new `keyboard` and `keyboard_hide` icons, Escape closes it), with a finger it is there while the field has focus. New part `dock` and property `--lk-math-input-dock-width`. The default, `inline`, is unchanged.
- Updated dependencies [332f6eb]
  - @uxf8/learn.ui@0.4.0

## 0.1.1

### Patch Changes

- 394f067: Published from the public repository, with a provenance statement on the npm page that links each version to its source commit and workflow run. No change to the code of the libraries; the `learn.expr` README no longer mentions an application.
- Updated dependencies [394f067]
  - @uxf8/learn.ui@0.3.3

## 0.1.0

### Minor Changes

- 01219cb: First release: the components of `@uxf8/learn.ui` as React components (`LkButton`, `LkMathInput`, …), a thin layer on what React 19 does for custom elements, with no runtime dependency (not `@stencil/react-output-target`). Typed props, refs and events (`onChange` of the form fields, `onLkKey` and the other events of the components), no registration code, server rendering safe, `'use client'` for the Next.js App Router. Requires React 19. `@uxf8/learn.ui` is a peer dependency.

### Patch Changes

- Updated dependencies [01219cb]
  - @uxf8/learn.ui@0.3.2
