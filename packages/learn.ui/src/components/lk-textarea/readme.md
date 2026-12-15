# lk-textarea



<!-- Auto Generated Below -->


## Overview

A multi-line text field with a label, an optional hint and an error message.

Form-associated like `lk-input`: the value is submitted with the surrounding `<form>`, the field
takes part in constraint validation (`required`, `minlength`, ...), and it follows `form.reset()`
and `<fieldset disabled>`. Provide a `label` so the field has an accessible name.

Events: the native `input` event bubbles out of the field as usual; `change` is re-dispatched
from the host with the new value as `detail`, when the field loses focus after being edited.

## Properties

| Property       | Attribute      | Description                                                                                                                                                                                   | Type                   | Default      |
| -------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------ |
| `autocomplete` | `autocomplete` | Browser autofill hint.                                                                                                                                                                        | `string \| undefined`  | `undefined`  |
| `disabled`     | `disabled`     | Disables the field: not focusable, not editable, and not submitted.                                                                                                                           | `boolean`              | `false`      |
| `error`        | `error`        | Error message. Setting it marks the field invalid and shows the message.                                                                                                                      | `string`               | `''`         |
| `hint`         | `hint`         | Helper text shown below the field.                                                                                                                                                            | `string`               | `''`         |
| `invalid`      | `invalid`      | Marks the field invalid without a message, e.g. when the message is shown elsewhere.                                                                                                          | `boolean`              | `false`      |
| `label`        | `label`        | Visible label. Also the accessible name, so it should always be set.                                                                                                                          | `string`               | `''`         |
| `maxlength`    | `maxlength`    | Maximum number of characters.                                                                                                                                                                 | `number \| undefined`  | `undefined`  |
| `minlength`    | `minlength`    | Minimum number of characters.                                                                                                                                                                 | `number \| undefined`  | `undefined`  |
| `name`         | `name`         | Name under which the value is submitted with the form. Reflected, because the browser reads the `name` attribute of a form-associated element, so setting the property from code must set it. | `string`               | `''`         |
| `placeholder`  | `placeholder`  | Hint shown while the field is empty. Doesn't replace the label.                                                                                                                               | `string`               | `''`         |
| `readonly`     | `readonly`     | Makes the value read-only. It stays focusable and is still submitted.                                                                                                                         | `boolean`              | `false`      |
| `required`     | `required`     | Requires a value before the form can be submitted. Adds an indicator to the label.                                                                                                            | `boolean`              | `false`      |
| `resize`       | `resize`       | Whether the user can resize the field: `vertical` or `none`.                                                                                                                                  | `"none" \| "vertical"` | `'vertical'` |
| `rows`         | `rows`         | Number of visible text lines.                                                                                                                                                                 | `number`               | `3`          |
| `value`        | `value`        | Current value.                                                                                                                                                                                | `string`               | `''`         |


## Shadow Parts

| Part              | Description                                               |
| ----------------- | --------------------------------------------------------- |
| `"control"`       | The inner `<textarea>` element.                           |
| `"error"`         | The error message below the field.                        |
| `"hint"`          | The hint below the field.                                 |
| `"label"`         | The label.                                                |
| `"required-mark"` | The "*" shown after the label when the field is required. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
