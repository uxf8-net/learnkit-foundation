# lk-radio



<!-- Auto Generated Below -->


## Overview

One option of a single-choice question. Use it inside `lk-radio-group`.

Form-associated: while selected, `value` is submitted under `name` with the surrounding `<form>`;
it follows `form.reset()` and `<fieldset disabled>`. The label is the `label` prop, or the slotted
content for rich labels.

The browser only groups native radios that share a tree, and each `lk-radio` has its own shadow
root, so `lk-radio-group` provides what the browser would otherwise: one selected option at a
time, arrow-key navigation, and a single tab stop. On its own an `lk-radio` can be selected but
not deselected, and does not exclude other radios.

Events: the native `input` event bubbles out as usual; `change` is re-dispatched from the host
with `true` as `detail` when the user selects it (inside a group, the group's `change` replaces it).

## Properties

| Property   | Attribute  | Description                                                                                                                                                                                                                                | Type      | Default |
| ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------- |
| `checked`  | `checked`  | Whether this option is selected.                                                                                                                                                                                                           | `boolean` | `false` |
| `disabled` | `disabled` | Disables the option: not focusable, not selectable, and not submitted.                                                                                                                                                                     | `boolean` | `false` |
| `hint`     | `hint`     | Helper text shown below this option.                                                                                                                                                                                                       | `string`  | `''`    |
| `invalid`  | `invalid`  | Marks the option invalid. Set by `lk-radio-group` when the group has an error.                                                                                                                                                             | `boolean` | `false` |
| `label`    | `label`    | Visible label. Slotted content is shown after it.                                                                                                                                                                                          | `string`  | `''`    |
| `name`     | `name`     | Name under which `value` is submitted with the form, while selected. Reflected, because the browser reads the `name` attribute of a form-associated element, so setting the property from code (as `lk-radio-group` does) must set it.     | `string`  | `''`    |
| `readonly` | `readonly` | Prevents changes. It stays focusable and is still submitted. ARIA has no read-only state for a single radio (only for a radiogroup), so assistive technology is told by `lk-radio-group`'s own `readonly`, which sets this on every radio. | `boolean` | `false` |
| `required` | `required` | Requires an option to be selected before the form can be submitted. Set by `lk-radio-group`.                                                                                                                                               | `boolean` | `false` |
| `tabbable` | `tabbable` | Whether the option is in the tab order. `lk-radio-group` sets it so that only one radio of a group is a tab stop (the selected one) and the arrow keys move between the others.                                                            | `boolean` | `true`  |
| `value`    | `value`    | Value submitted with the form while selected. Identifies the option in a group.                                                                                                                                                            | `string`  | `'on'`  |


## Methods

### `setFocus() => Promise<void>`

Moves keyboard focus to the option.

#### Returns

Type: `Promise<void>`




## Slots

| Slot | Description                                                                 |
| ---- | --------------------------------------------------------------------------- |
|      | Label content, for labels that need markup. Combined with the `label` prop. |


## Shadow Parts

| Part        | Description                                                                      |
| ----------- | -------------------------------------------------------------------------------- |
| `"box"`     | The visible circle. Its `color` is the color of the dot.                         |
| `"control"` | The inner `<input type="radio">` element (visually hidden; style `box` instead). |
| `"hint"`    | The hint below this option.                                                      |
| `"label"`   | The label text.                                                                  |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
