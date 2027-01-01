# @uxf8/learn.ui

## 0.5.0

### Minor Changes

- 22c1009: `lk-math-keyboard` looks more like a calculator: round keys without borders, larger sans-serif labels, and the four operations and the equals sign in the action color. The digits and the decimal point are a shade apart. New color tokens `--lk-color-key`, `--lk-color-key-control` and `--lk-color-key-digit`.
- 22c1009: The number keys of `lk-math-keyboard` (the numbers page and the `numpad` layout) now read in order, 1 top left to 9 bottom right, then 0 and the decimal point. On the numbers page the equals sign joins the other operators in their column.

## 0.4.0

### Minor Changes

- 332f6eb: `lk-math-input` has a new `keyboard-placement` property. With `docked` the on-screen keyboard lies over the bottom of the viewport instead of in the page's flow: with a mouse an icon button in the field opens and closes it (new `keyboard` and `keyboard_hide` icons, Escape closes it), with a finger it is there while the field has focus. New part `dock` and property `--lk-math-input-dock-width`. The default, `inline`, is unchanged.

## 0.3.3

### Patch Changes

- 394f067: Published from the public repository, with a provenance statement on the npm page that links each version to its source commit and workflow run. No change to the code of the libraries; the `learn.expr` README no longer mentions an application.

## 0.3.2

### Patch Changes

- 01219cb: The typings under `dist` now import each other with explicit extensions (`from "../types/components.js"`), so a project with `moduleResolution: node16` or `nodenext` gets the real prop types of `@uxf8/learn.ui/components/*` instead of `any`. `@uxf8/learn.ui/components/<name>.js` resolves too (the form that generated code and many bundlers use), next to the existing `@uxf8/learn.ui/components/<name>`.

## 0.3.1

### Patch Changes

- 871c312: The math engine (parser, spoken form, word lists) now lives in its own package, `@uxf8/learn.expr` (published to npm separately), and is bundled into the build: no change to the components or their API, and still no runtime dependency. The un-bundled `dist/collection` output (for building on top of the components with your own Stencil build) is no longer published, because it would import the engine as a package; use `@uxf8/learn.ui/components` or the loader instead.

## 0.3.0

### Minor Changes

- 7a9ed95: Add `lk-math-keyboard` and `lk-math-input`: an on-screen keyboard for formulas, and a form field that uses it.

  `lk-math-keyboard` has pages of keys (`numpad`, `basic`, `algebra`, `full` presets or your own pages), a row of suggested keys, one tab stop with arrow-key navigation, a short status line for screen readers and key names in English and German. It reports each key as a cancelable `lk-key` event, or, with `for="id"`, types into a native `input` or `textarea` without taking its focus, caret or undo history.

  `lk-math-input` is a form-associated field in the `lk-math` syntax with a live preview, the keyboard built in (`keyboard="auto | always | never"`), validation of the formula on change, Enter and submit, the spoken form as the field's description, a hint for a decimal comma, and `form.requestSubmit()` on Enter.

## 0.2.2

### Patch Changes

- d855a73: `lk-math`: a highlighted part and a hovered part of an interactive formula no longer have a line along their bottom edge; a highlight is the tint and the tone's text color only, and a hover is a light background. A page that wants a line can style `lk-math::part(mark-highlighted)`.

## 0.2.1

### Patch Changes

- No change to the components. This release is published through npm trusted publishing (OIDC) from GitHub Actions, with provenance, instead of with a token.

## 0.2.0

### Minor Changes

- 57db61d: `lk-math`: named parts of a formula can be highlighted and clicked. Write `@id(...)` around a part of the expression (`x = (-b +- sqrt(@disc(b^2 - 4ac))) / (2a)`); the formula looks and reads the same until it is put to use. The new `highlight` prop lights marks up (`"disc"`, or `"disc:success"` with a tone: `accent`, `success`, `warning`, `error`, `info`, `muted`) and the spoken form says which parts are lit. The new `interactive` prop makes the marks activatable: a click fires `lk-mark-activate` (`id`, `source`, `spoken`, `origin`), and a hidden list of buttons, one per mark, does the same for the keyboard and assistive technology, with the focus drawn on the formula. Two new parts, `mark` and `mark-highlighted`.

## 0.1.0

### Minor Changes

- 36e2b6f: Accessibility audit fixes: `lk-radio-group` gains a `readonly` prop that is announced on the radiogroup (ARIA does not allow `aria-readonly` on a single radio, so `lk-radio` no longer sets it), and a required checkbox or radio group is validated correctly immediately after `form.reset()`.
- 31c6505: Add `lk-checkbox` (with an indeterminate state, hint, error and the shared `disabled`, `readonly`, `required` and `invalid` states) and `lk-checkbox-group` (a fieldset that manages a list of checked values, a "pick at least one" requirement and one `change` event). The `name` of `lk-input`, `lk-textarea` and `lk-checkbox` is now reflected as an attribute, so setting it from code submits the value, and changing `required` from code updates validity immediately.
- 2df5483: Add the design system foundation: design tokens as `--lk-*` CSS custom properties (color with light and
  dark themes, typography, spacing, layout, shape, focus and motion) and the first components, `lk-button`
  and `lk-card`.
- 6fdc498: Add the 12-column grid: `lk-grid` (container with a spacing-scale gap and alignment) and `lk-grid-item` (column spans, with mobile-first overrides for the `sm`, `md`, `lg` and `xl` breakpoints).
- 81bd981: Add `lk-input`, a form-associated text field with label, hint, error message and the `disabled`, `readonly`, `required` and `invalid` states. Its value is submitted with the surrounding form, it takes part in constraint validation, and it follows `form.reset()` and `<fieldset disabled>`. `lk-button` now also respects `<fieldset disabled>`.
- 280b685: Add `lk-math`, which typesets a plain-text formula such as `f(x) = 0.5x^2 + 2x - 1/2` as MathML, with no runtime dependency. It reads fractions, powers, subscripts, roots, absolute values, greek letters, functions, sums, products, integrals, limits, vectors, binomials and matrices, and takes `display="inline"` or `"block"`. Assistive technology gets a spoken form of the formula in English or German, following the page's `lang` or the `locale` prop, which `label` can replace. A formula that can't be read is shown as typed, with a console warning naming the position. The syntax is documented on the "Components / Math syntax" page.
- dd882d2: Add `lk-select`, a form-associated drop-down built on a native `<select>`. Author the options as `<option>` and `<optgroup>` children; it supports a placeholder, hint, error and the shared `disabled`, `readonly`, `required` and `invalid` states, submits its value with the surrounding form, and follows `form.reset()` and `<fieldset disabled>`.
- 0694a6c: Add `lk-textarea`, a form-associated multi-line text field with the same label, hint, error and `disabled`, `readonly`, `required` and `invalid` handling as `lk-input`, plus `rows` and `resize`.
- c1ffb2d: Make the package ready to install. A new `exports` map with entry points for the lazy loader (`@uxf8/learn.ui/loader`), each component (`@uxf8/learn.ui/components/lk-button`, and the others alike), the stylesheets (`tokens.css`, `learn-ui.css`) and the TypeScript types (`@uxf8/learn.ui`). The per-component builds now include the Stencil runtime, so they need no other dependency. The shipped types are complete: the prop types of `lk-grid-item` and `lk-heading` (`Span`, `Level`, `Size`) are exported instead of being unresolved names. The package is ESM only, and no longer includes the stories, tests or CommonJS files. It also has a README, repository metadata and an npm provenance setting.
- 3093abd: Add `lk-radio` and `lk-radio-group`: single-choice options with exactly one selected value, a single tab stop, arrow-key navigation that wraps and skips disabled options, a "choose one" requirement, and one group `change` event carrying the selected value. `lk-radio` supports per-option hints and the shared `disabled`, `readonly`, `required` and `invalid` states.
- f734e07: Add the layout components `lk-stack` (vertical or horizontal layout with a spacing-scale gap) and `lk-container` (centered, max-width page container with responsive padding).
- 9c4c17c: Ship the design tokens as a standalone stylesheet, `dist/tokens.css`, that can be loaded with or without the components.
- b6a37c9: Theming review. New size tokens (`--lk-size-control-sm|md|lg`, `--lk-size-choice`) replace the literal sizes in buttons, fields, checkboxes, radios and selects. Labels, required marks, hints, errors, legends and the select arrow are now shadow parts (`label`, `required-mark`, `hint`, `error`, `legend`, `chevron`). The component custom properties (`--lk-button-height`, `--lk-button-padding-inline`, `--lk-card-padding`, `--lk-container-padding`, `--lk-paragraph-measure`) are documented and now apply to every size and variant. `data-theme="light"` re-declares the light theme, so a light element works inside a dark page. Forced-colors (Windows high contrast) mode keeps a checked radio visible, gives elevated cards an edge and emphasises the primary button.
- b96d813: Add the typography components `lk-heading` (semantic level and visual size are independent) and `lk-paragraph` (body, lead and small variants).
- 2aafca4: Add global utility classes to `learn-ui.css` (tokens plus utilities; `tokens.css` is unchanged): spacing (margin and padding), display, flex and gap, text alignment and visually-hidden helpers, with mobile-first breakpoint variants generated from the layout tokens.

### Patch Changes

- 04c1150: License the package under MIT: the `license` field and a `LICENSE` file in the package.
