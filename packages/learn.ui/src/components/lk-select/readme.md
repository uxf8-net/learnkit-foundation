# lk-select



<!-- Auto Generated Below -->


## Overview

A drop-down for choosing one option from a list, with a label, an optional hint and an error
message.

Author the options as `<option>` (and `<optgroup>`) children, as for a native select. The
component renders a native `<select>` in its shadow root, so the platform's keyboard handling,
type-ahead, accessibility semantics and mobile pickers all apply. It keeps its options up to date
when the children change.

Form-associated like `lk-input`: the selected value is submitted with the surrounding `<form>`,
`required` takes part in constraint validation, and it follows `form.reset()` and
`<fieldset disabled>`. Provide a `label` so the field has an accessible name. Only single
selection is supported.

Events: the native `input` event bubbles out as usual; `change` is re-dispatched from the host
with the selected value as `detail`.

## Properties

| Property      | Attribute     | Description                                                                                                                                                                                                    | Type      | Default |
| ------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------- |
| `disabled`    | `disabled`    | Disables the field: not focusable, not changeable, and not submitted.                                                                                                                                          | `boolean` | `false` |
| `error`       | `error`       | Error message. Setting it marks the field invalid and shows the message.                                                                                                                                       | `string`  | `''`    |
| `hint`        | `hint`        | Helper text shown below the field.                                                                                                                                                                             | `string`  | `''`    |
| `invalid`     | `invalid`     | Marks the field invalid without a message, e.g. when the message is shown elsewhere.                                                                                                                           | `boolean` | `false` |
| `label`       | `label`       | Visible label. Also the accessible name, so it should always be set.                                                                                                                                           | `string`  | `''`    |
| `name`        | `name`        | Name under which the value is submitted with the form. Reflected, because the browser reads the `name` attribute of a form-associated element, so setting the property from code must set it.                  | `string`  | `''`    |
| `placeholder` | `placeholder` | Text shown while nothing is selected. If there is no option with an empty value, a placeholder option is added in front (blank if this is empty), so a required select blocks the form until the user chooses. | `string`  | `''`    |
| `readonly`    | `readonly`    | Prevents changes. It stays focusable and is still submitted.                                                                                                                                                   | `boolean` | `false` |
| `required`    | `required`    | Requires a selection before the form can be submitted. Adds an indicator to the label.                                                                                                                         | `boolean` | `false` |
| `value`       | `value`       | Value of the selected option, or an empty string when none is selected. A value that matches no option is kept and shows as blank, rather than being cleared: options often load after the value is set.       | `string`  | `''`    |


## Slots

| Slot | Description                           |
| ---- | ------------------------------------- |
|      | `<option>` and `<optgroup>` elements. |


## Shadow Parts

| Part              | Description                                                |
| ----------------- | ---------------------------------------------------------- |
| `"chevron"`       | The arrow that replaces the browser's own.                 |
| `"control"`       | The inner `<select>` element.                              |
| `"error"`         | The error message below the field.                         |
| `"hint"`          | The hint below the field.                                  |
| `"label"`         | The label.                                                 |
| `"required-mark"` | The "*" shown after the label when the select is required. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
