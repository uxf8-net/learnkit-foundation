# lk-checkbox



<!-- Auto Generated Below -->


## Overview

A checkbox with a label, an optional hint and an error message, and an indeterminate state.

Form-associated: when checked, `value` is submitted under `name` with the surrounding `<form>`;
`required` blocks submission until it is checked; it follows `form.reset()` and
`<fieldset disabled>`. The label is the `label` prop, or the slotted content for rich labels.
Several checkboxes can be wrapped in `lk-checkbox-group`.

Events: the native `input` event bubbles out as usual; `change` is re-dispatched from the host
with the new `checked` state (a boolean) as `detail`.

## Properties

| Property        | Attribute       | Description                                                                                                                                                                                                                              | Type      | Default |
| --------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------- |
| `checked`       | `checked`       | Whether the checkbox is checked.                                                                                                                                                                                                         | `boolean` | `false` |
| `disabled`      | `disabled`      | Disables the checkbox: not focusable, not changeable, and not submitted.                                                                                                                                                                 | `boolean` | `false` |
| `error`         | `error`         | Error message. Setting it marks the checkbox invalid and shows the message.                                                                                                                                                              | `string`  | `''`    |
| `hint`          | `hint`          | Helper text shown below the checkbox.                                                                                                                                                                                                    | `string`  | `''`    |
| `indeterminate` | `indeterminate` | Shows a mixed state, e.g. for a "select all" checkbox when only some options are checked. Purely visual: it is cleared when the user toggles the checkbox, and `checked` decides what is submitted.                                      | `boolean` | `false` |
| `invalid`       | `invalid`       | Marks the checkbox invalid without a message, e.g. when the message is shown elsewhere.                                                                                                                                                  | `boolean` | `false` |
| `label`         | `label`         | Visible label. Slotted content is shown after it.                                                                                                                                                                                        | `string`  | `''`    |
| `name`          | `name`          | Name under which `value` is submitted with the form, while checked. Reflected, because the browser reads the `name` attribute of a form-associated element, so setting the property from code (as `lk-checkbox-group` does) must set it. | `string`  | `''`    |
| `readonly`      | `readonly`      | Prevents changes. It stays focusable and is still submitted.                                                                                                                                                                             | `boolean` | `false` |
| `required`      | `required`      | Requires the checkbox to be checked before the form can be submitted.                                                                                                                                                                    | `boolean` | `false` |
| `value`         | `value`         | Value submitted with the form while checked. Also identifies the option in a group.                                                                                                                                                      | `string`  | `'on'`  |


## Slots

| Slot | Description                                                                 |
| ---- | --------------------------------------------------------------------------- |
|      | Label content, for labels that need markup. Combined with the `label` prop. |


## Shadow Parts

| Part              | Description                                                                         |
| ----------------- | ----------------------------------------------------------------------------------- |
| `"box"`           | The visible box. Its `color` is the color of the tick or dash.                      |
| `"control"`       | The inner `<input type="checkbox">` element (visually hidden; style `box` instead). |
| `"error"`         | The error message below the checkbox.                                               |
| `"hint"`          | The hint below the checkbox.                                                        |
| `"label"`         | The label text.                                                                     |
| `"required-mark"` | The "*" shown after the label when the checkbox is required.                        |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
