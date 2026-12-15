# lk-paragraph



<!-- Auto Generated Below -->


## Overview

A paragraph of text with a consistent line length and vertical rhythm.

Renders a native `<p>`. Consecutive paragraphs are separated by one spacing step, and the last
one has no trailing margin. Override the line length with `--lk-paragraph-measure`.

## Properties

| Property  | Attribute | Description                                                                                | Type                          | Default  |
| --------- | --------- | ------------------------------------------------------------------------------------------ | ----------------------------- | -------- |
| `variant` | `variant` | `body` for running text, `lead` for an introductory paragraph, `small` for secondary text. | `"body" \| "lead" \| "small"` | `'body'` |


## Slots

| Slot | Description     |
| ---- | --------------- |
|      | Paragraph text. |


## Shadow Parts

| Part          | Description              |
| ------------- | ------------------------ |
| `"paragraph"` | The inner `<p>` element. |


## CSS Custom Properties

| Name                     | Description                            |
| ------------------------ | -------------------------------------- |
| `--lk-paragraph-measure` | Maximum line length. Defaults to 65ch. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
