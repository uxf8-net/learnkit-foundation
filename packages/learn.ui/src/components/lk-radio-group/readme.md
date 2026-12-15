# lk-radio-group



<!-- Auto Generated Below -->


## Overview

A group of `lk-radio` options of which exactly one can be selected, under a shared label, hint
and error message.

Renders a native `fieldset` with a `legend` and `role="radiogroup"`. Native radios only group
within one tree, and each `lk-radio` has its own shadow root, so the group provides the radio
behavior itself: one selected option at a time, a single tab stop (the selected option, or the
first one while none is selected), and arrow keys that move the selection between the options and
wrap around, skipping disabled ones.

The group is not form-associated itself: the selected radio submits its `value` under the group's
`name`. `disabled`, `name`, `required` and the invalid state are applied to the radios by the
group, which undoes only what it applied.

Events: inside a group, the radios' own `change` events don't reach anything (the group stops
them while they travel down to the radio). Instead the group emits a single `change`, with the
selected value as `detail`. Listen on the group, not on its radios.

## Properties

| Property    | Attribute   | Description                                                                                                                                    | Type                         | Default      |
| ----------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------ |
| `direction` | `direction` | Lay the options out in a column or a wrapping row.                                                                                             | `"horizontal" \| "vertical"` | `'vertical'` |
| `disabled`  | `disabled`  | Disables every radio in the group.                                                                                                             | `boolean`                    | `false`      |
| `error`     | `error`     | Error message. Setting it marks the radios invalid and shows the message.                                                                      | `string`                     | `''`         |
| `hint`      | `hint`      | Helper text shown below the options.                                                                                                           | `string`                     | `''`         |
| `invalid`   | `invalid`   | Marks the radios invalid without a message, e.g. when the message is shown elsewhere.                                                          | `boolean`                    | `false`      |
| `label`     | `label`     | Visible label of the group (the fieldset legend).                                                                                              | `string`                     | `''`         |
| `name`      | `name`      | Name applied to every radio that has none of its own.                                                                                          | `string`                     | `''`         |
| `readonly`  | `readonly`  | Prevents changes to the selection: the radios stay focusable and the value is still submitted. Announced as read-only by assistive technology. | `boolean`                    | `false`      |
| `required`  | `required`  | Requires an option to be selected before the form can be submitted.                                                                            | `boolean`                    | `false`      |
| `value`     | `value`     | Value of the selected radio, or an empty string when none is selected.                                                                         | `string`                     | `''`         |


## Slots

| Slot | Description                                        |
| ---- | -------------------------------------------------- |
|      | `lk-radio` elements. Give each a distinct `value`. |


## Shadow Parts

| Part              | Description                                                |
| ----------------- | ---------------------------------------------------------- |
| `"error"`         | The error message below the options.                       |
| `"hint"`          | The hint below the options.                                |
| `"legend"`        | The group label.                                           |
| `"options"`       | The wrapper around the radios.                             |
| `"required-mark"` | The "*" shown after the legend when the group is required. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
