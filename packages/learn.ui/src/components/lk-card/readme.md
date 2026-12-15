# lk-card

<!-- Auto Generated Below -->


## Overview

A surface that groups related content, with optional header and footer areas.

The card is purely presentational and has no implicit role. Put a heading
element in the `header` slot to give the card a title for assistive technology.
To make a card clickable, place a link or button inside it rather than
attaching click handlers to the card itself.

## Properties

| Property  | Attribute | Description                                                       | Type                             | Default      |
| --------- | --------- | ----------------------------------------------------------------- | -------------------------------- | ------------ |
| `padding` | `padding` | Inner spacing of the header, body and footer.                     | `"lg" \| "md" \| "none" \| "sm"` | `'md'`       |
| `variant` | `variant` | Visual style: `elevated` uses a shadow, `outlined` uses a border. | `"elevated" \| "outlined"`       | `'elevated'` |


## Slots

| Slot       | Description                           |
| ---------- | ------------------------------------- |
|            | Main card content.                    |
| `"footer"` | Optional footer, typically actions.   |
| `"header"` | Optional header, typically a heading. |


## Shadow Parts

| Part       | Description                                                       |
| ---------- | ----------------------------------------------------------------- |
| `"body"`   | The content wrapper.                                              |
| `"footer"` | The footer wrapper, rendered only when the `footer` slot is used. |
| `"header"` | The header wrapper, rendered only when the `header` slot is used. |


## CSS Custom Properties

| Name                | Description                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------- |
| `--lk-card-padding` | Inner spacing of the header, body and footer. Defaults to a step of the spacing scale chosen by `padding`. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
