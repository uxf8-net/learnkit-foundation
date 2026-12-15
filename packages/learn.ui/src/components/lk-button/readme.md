# lk-button

<!-- Auto Generated Below -->


## Overview

A button for triggering actions or submitting forms.

Renders a native `<button>` inside its shadow root, so it is keyboard
accessible (Enter / Space) and exposed to assistive technology as a button.
Use `aria-label` on the host for icon-only buttons.

## Properties

| Property   | Attribute  | Description                                                                            | Type                                  | Default     |
| ---------- | ---------- | -------------------------------------------------------------------------------------- | ------------------------------------- | ----------- |
| `disabled` | `disabled` | Disables the button. It cannot be focused or activated.                                | `boolean`                             | `false`     |
| `size`     | `size`     | Size of the button.                                                                    | `"lg" \| "md" \| "sm"`                | `'md'`      |
| `type`     | `type`     | Behavior inside a form: `submit` submits it, `reset` resets it, `button` does nothing. | `"button" \| "reset" \| "submit"`     | `'button'`  |
| `variant`  | `variant`  | Visual style. Use `primary` for the single main action in a view.                      | `"ghost" \| "primary" \| "secondary"` | `'primary'` |


## Slots

| Slot | Description                      |
| ---- | -------------------------------- |
|      | Button label (text and/or icon). |


## Shadow Parts

| Part       | Description                          |
| ---------- | ------------------------------------ |
| `"button"` | The inner native `<button>` element. |


## CSS Custom Properties

| Name                         | Description                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| `--lk-button-height`         | Minimum height of the button. Defaults to the control height of its size (`--lk-size-control-*`). |
| `--lk-button-padding-inline` | Horizontal padding. Defaults to a step of the spacing scale for its size.                         |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
