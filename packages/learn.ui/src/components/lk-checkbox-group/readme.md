# lk-checkbox-group



<!-- Auto Generated Below -->


## Overview

Groups related `lk-checkbox` elements under a shared label, hint and error message, and
manages them as one value.

Renders a native `fieldset` with a `legend`, so assistive technology announces the group and its
label. The group is not form-associated itself: each checked checkbox submits its own `value`
under the group's `name` (read it with `FormData.getAll`). Checkboxes stay separate tab stops, as
is usual for checkbox groups.

Because a `<fieldset disabled>` inside the shadow root can't reach checkboxes in the light DOM,
the group applies `disabled`, `name`, `required` and the invalid state to its checkboxes itself,
and undoes only what it applied, so a checkbox's own settings are kept.

Events: inside a group, the checkboxes' own `change` events don't reach anything (the group stops
them while they travel down to the checkbox). Instead the group emits a single `change`, with
the array of checked values as `detail`. Listen on the group, not on its checkboxes.

## Properties

| Property    | Attribute   | Description                                                                               | Type                         | Default      |
| ----------- | ----------- | ----------------------------------------------------------------------------------------- | ---------------------------- | ------------ |
| `direction` | `direction` | Lay the checkboxes out in a column or a wrapping row.                                     | `"horizontal" \| "vertical"` | `'vertical'` |
| `disabled`  | `disabled`  | Disables every checkbox in the group.                                                     | `boolean`                    | `false`      |
| `error`     | `error`     | Error message. Setting it marks the checkboxes invalid and shows the message.             | `string`                     | `''`         |
| `hint`      | `hint`      | Helper text shown below the checkboxes.                                                   | `string`                     | `''`         |
| `invalid`   | `invalid`   | Marks the checkboxes invalid without a message, e.g. when the message is shown elsewhere. | `boolean`                    | `false`      |
| `label`     | `label`     | Visible label of the group (the fieldset legend).                                         | `string`                     | `''`         |
| `name`      | `name`      | Name applied to every checkbox that has none of its own.                                  | `string`                     | `''`         |
| `required`  | `required`  | Requires at least one checkbox to be checked before the form can be submitted.            | `boolean`                    | `false`      |
| `value`     | --          | Values of the checked checkboxes. Set it to check checkboxes by value.                    | `string[]`                   | `[]`         |


## Slots

| Slot | Description                                           |
| ---- | ----------------------------------------------------- |
|      | `lk-checkbox` elements. Give each a distinct `value`. |


## Shadow Parts

| Part              | Description                                                |
| ----------------- | ---------------------------------------------------------- |
| `"error"`         | The error message below the checkboxes.                    |
| `"hint"`          | The hint below the checkboxes.                             |
| `"legend"`        | The group label.                                           |
| `"options"`       | The wrapper around the checkboxes.                         |
| `"required-mark"` | The "*" shown after the legend when the group is required. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
