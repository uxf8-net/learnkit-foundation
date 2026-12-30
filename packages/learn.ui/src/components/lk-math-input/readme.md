# lk-math-input



<!-- Auto Generated Below -->


## Overview

A form field for a formula or a number: a text field in the `lk-math` syntax, a live preview of
what it says, and an on-screen keyboard for phones and tablets that writes valid syntax.

Form-associated like `lk-input`: the value is submitted with the surrounding `<form>`, the field
takes part in constraint validation (`required`, and the formula must be readable) and follows
`form.reset()` and `<fieldset disabled>`. A formula that can't be read is not an error while it is
being typed (`x^` is on the way to `x^2`): the message shows when the field is left, on Enter and
on submit, and the preview then shows the text as typed with the unreadable part marked. Until
then the preview keeps the last formula that could be read, dimmed. The field is described by
what its value reads as, so a screen reader user can check it without hearing it after every key.

`keyboard-placement="docked"` takes the keyboard out of the page's flow: it lies over the bottom of
the viewport, so nothing on the page moves when it opens or closes. With a finger it is there while
the field has focus; with a mouse an icon button in the field opens and closes it (Escape closes it
too). It is away while the field is read-only or disabled, and the field is scrolled clear of it if
the page can scroll that far.

The keyboard is an aid and never a gate: the field always takes a hardware keyboard, paste and
drop. Provide a `label` so the field has an accessible name. The parts of the keyboard
(`keys`, `key`, `status`, ...; see `lk-math-keyboard`) are passed on with `exportparts`.

Events: the native `input` event bubbles out as usual; `change` is re-dispatched from the host
with the new value as `detail` when the field is left or Enter is pressed; `lk-key` bubbles up
from the keyboard.

## Properties

| Property            | Attribute            | Description                                                                                                                                                                                                                                                              | Type                                                      | Default     |
| ------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- | ----------- |
| `disabled`          | `disabled`           | Disables the field: not focusable, not editable, and not submitted.                                                                                                                                                                                                      | `boolean`                                                 | `false`     |
| `disabledKeys`      | `disabled-keys`      | Ids of keys to leave out of the keyboard, as in `lk-math-keyboard`.                                                                                                                                                                                                      | `string \| string[]`                                      | `[]`        |
| `display`           | `display`            | How the preview is typeset, as in `lk-math`.                                                                                                                                                                                                                             | `"block" \| "inline"`                                     | `'inline'`  |
| `enterkeyhint`      | `enterkeyhint`       | What the Enter key of the device's own keyboard says. Enter submits the surrounding form.                                                                                                                                                                                | `"done" \| "go" \| "next" \| "send"`                      | `'done'`    |
| `error`             | `error`              | Error message. Setting it marks the field invalid and shows the message.                                                                                                                                                                                                 | `string`                                                  | `''`        |
| `hint`              | `hint`               | Helper text shown below the field.                                                                                                                                                                                                                                       | `string`                                                  | `''`        |
| `invalid`           | `invalid`            | Marks the field invalid without a message, e.g. when the message is shown elsewhere.                                                                                                                                                                                     | `boolean`                                                 | `false`     |
| `keyboard`          | `keyboard`           | When the on-screen keyboard shows. `auto`: with a touch screen as the main pointer it is shown and the device's own keyboard stays away; with a mouse it is behind a "Keyboard" button. `always` shows it for both, `never` leaves a plain formula field with a preview. | `"always" \| "auto" \| "never"`                           | `'auto'`    |
| `keyboardOpen`      | `keyboard-open`      | Whether the keyboard is open when `keyboard` is `auto` and the pointer is a mouse. The "Keyboard" button changes it.                                                                                                                                                     | `boolean`                                                 | `false`     |
| `keyboardPlacement` | `keyboard-placement` | Where the keyboard is. `inline`: below the field, in the flow of the page. `docked`: over the bottom of the viewport.                                                                                                                                                    | `"docked" \| "inline"`                                    | `'inline'`  |
| `label`             | `label`              | Visible label. Also the accessible name, so it should always be set.                                                                                                                                                                                                     | `string`                                                  | `''`        |
| `layout`            | `layout`             | The keys of the keyboard, as in `lk-math-keyboard`: a preset name, or your own pages as a property.                                                                                                                                                                      | `"algebra" \| "basic" \| "full" \| "numpad" \| KeyPage[]` | `'full'`    |
| `locale`            | `locale`             | Language of the keyboard, the spoken form and the hints. Defaults to the `lang` of the closest element that has one, up to the document's; languages without words use English.                                                                                          | `"de" \| "en" \| undefined`                               | `undefined` |
| `name`              | `name`               | Name under which the value is submitted with the form. Reflected, because the browser reads the `name` attribute of a form-associated element, so setting the property from code must set it.                                                                            | `string`                                                  | `''`        |
| `placeholder`       | `placeholder`        | Hint shown while the field is empty. Doesn't replace the label.                                                                                                                                                                                                          | `string`                                                  | `''`        |
| `preview`           | `preview`            | Shows the typeset formula below the field.                                                                                                                                                                                                                               | `boolean`                                                 | `true`      |
| `readonly`          | `readonly`           | Makes the value read-only. It stays focusable and is still submitted.                                                                                                                                                                                                    | `boolean`                                                 | `false`     |
| `required`          | `required`           | Requires a value before the form can be submitted. Adds an indicator to the label.                                                                                                                                                                                       | `boolean`                                                 | `false`     |
| `suggestions`       | `suggestions`        | Whether the keyboard has its row of suggested keys.                                                                                                                                                                                                                      | `boolean`                                                 | `true`      |
| `value`             | `value`              | Current value: text in the `lk-math` syntax.                                                                                                                                                                                                                             | `string`                                                  | `''`        |


## Shadow Parts

| Part                | Description                                                                                                                                                 |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"control"`         | The inner `<input>` element.                                                                                                                                |
| `"device-keyboard"` | The button that switches to the device's own keyboard and back.                                                                                             |
| `"dock"`            | With `keyboard-placement="docked"`: the panel at the bottom of the viewport.                                                                                |
| `"error"`           | The error message below the field.                                                                                                                          |
| `"hint"`            | The hint below the field.                                                                                                                                   |
| `"key"`             |                                                                                                                                                             |
| `"key-control"`     |                                                                                                                                                             |
| `"key-digit"`       |                                                                                                                                                             |
| `"key-function"`    |                                                                                                                                                             |
| `"key-letter"`      |                                                                                                                                                             |
| `"key-operator"`    |                                                                                                                                                             |
| `"keyboard-toggle"` | The button that opens and closes the keyboard (`keyboard="auto"` with a mouse). With `keyboard-placement="docked"` it is an icon button inside the control. |
| `"keys"`            |                                                                                                                                                             |
| `"label"`           | The label.                                                                                                                                                  |
| `"page"`            |                                                                                                                                                             |
| `"page-tab"`        |                                                                                                                                                             |
| `"page-tabs"`       |                                                                                                                                                             |
| `"preview"`         | The typeset formula (or the text as typed, when it can't be read) below the field.                                                                          |
| `"required-mark"`   | The "*" shown after the label when the field is required.                                                                                                   |
| `"row"`             |                                                                                                                                                             |
| `"status"`          |                                                                                                                                                             |
| `"suggestions"`     |                                                                                                                                                             |


## CSS Custom Properties

| Name                         | Description                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| `--lk-math-input-dock-width` | Widest the keys of a docked keyboard get. Defaults to the smallest container width (`--lk-container-sm`). |


## Dependencies

### Depends on

- [lk-math](../lk-math)
- [lk-math-keyboard](../lk-math-keyboard)

### Graph
```mermaid
graph TD;
  lk-math-input --> lk-math
  lk-math-input --> lk-math-keyboard
  style lk-math-input fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
