# lk-input



<!-- Auto Generated Below -->


## Overview

A single-line text field with a label, an optional hint and an error message.

Form-associated: the value is submitted with the surrounding `<form>`, the field takes part in
constraint validation (`required`, `type`, `pattern`, ...), and it follows `form.reset()` and
`<fieldset disabled>`. Provide a `label` so the field has an accessible name.

Events: the native `input` event bubbles out of the field as usual; `change` is re-dispatched
from the host (the native one doesn't cross the shadow boundary) with the new value as `detail`.

## Properties

| Property       | Attribute      | Description                                                                                                                                                                                   | Type                                                                        | Default     |
| -------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------- |
| `autocomplete` | `autocomplete` | Browser autofill hint, e.g. `email` or `current-password`.                                                                                                                                    | `string \| undefined`                                                       | `undefined` |
| `disabled`     | `disabled`     | Disables the field: not focusable, not editable, and not submitted.                                                                                                                           | `boolean`                                                                   | `false`     |
| `error`        | `error`        | Error message. Setting it marks the field invalid and shows the message.                                                                                                                      | `string`                                                                    | `''`        |
| `hint`         | `hint`         | Helper text shown below the field.                                                                                                                                                            | `string`                                                                    | `''`        |
| `invalid`      | `invalid`      | Marks the field invalid without a message, e.g. when the message is shown elsewhere.                                                                                                          | `boolean`                                                                   | `false`     |
| `label`        | `label`        | Visible label. Also the accessible name, so it should always be set.                                                                                                                          | `string`                                                                    | `''`        |
| `max`          | `max`          | Maximum value (`number`).                                                                                                                                                                     | `string \| undefined`                                                       | `undefined` |
| `maxlength`    | `maxlength`    | Maximum number of characters.                                                                                                                                                                 | `number \| undefined`                                                       | `undefined` |
| `min`          | `min`          | Minimum value (`number`).                                                                                                                                                                     | `string \| undefined`                                                       | `undefined` |
| `minlength`    | `minlength`    | Minimum number of characters.                                                                                                                                                                 | `number \| undefined`                                                       | `undefined` |
| `name`         | `name`         | Name under which the value is submitted with the form. Reflected, because the browser reads the `name` attribute of a form-associated element, so setting the property from code must set it. | `string`                                                                    | `''`        |
| `pattern`      | `pattern`      | Regular expression the value must match.                                                                                                                                                      | `string \| undefined`                                                       | `undefined` |
| `placeholder`  | `placeholder`  | Hint shown while the field is empty. Doesn't replace the label.                                                                                                                               | `string`                                                                    | `''`        |
| `readonly`     | `readonly`     | Makes the value read-only. It stays focusable and is still submitted.                                                                                                                         | `boolean`                                                                   | `false`     |
| `required`     | `required`     | Requires a value before the form can be submitted. Adds an indicator to the label.                                                                                                            | `boolean`                                                                   | `false`     |
| `step`         | `step`         | Step between valid values (`number`), or `any`.                                                                                                                                               | `string \| undefined`                                                       | `undefined` |
| `type`         | `type`         | Kind of text this field accepts. Changes the keyboard and the built-in validation.                                                                                                            | `"email" \| "number" \| "password" \| "search" \| "tel" \| "text" \| "url"` | `'text'`    |
| `value`        | `value`        | Current value.                                                                                                                                                                                | `string`                                                                    | `''`        |


## Shadow Parts

| Part              | Description                                               |
| ----------------- | --------------------------------------------------------- |
| `"control"`       | The inner `<input>` element.                              |
| `"error"`         | The error message below the field.                        |
| `"hint"`          | The hint below the field.                                 |
| `"label"`         | The label.                                                |
| `"required-mark"` | The "*" shown after the label when the field is required. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
