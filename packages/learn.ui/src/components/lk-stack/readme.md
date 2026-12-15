# lk-stack



<!-- Auto Generated Below -->


## Overview

Lays out its children in a row or a column with a consistent gap.

Purely a layout helper with no semantics of its own. The gap is one step of the spacing scale:
`gap="4"` is `--lk-space-4`. Children keep their own semantics and tab order.

## Properties

| Property    | Attribute   | Description                                                                   | Type                                                     | Default      |
| ----------- | ----------- | ----------------------------------------------------------------------------- | -------------------------------------------------------- | ------------ |
| `align`     | `align`     | Alignment across the stack direction.                                         | `"center" \| "end" \| "start" \| "stretch"`              | `'stretch'`  |
| `direction` | `direction` | `vertical` stacks children in a column, `horizontal` places them in a row.    | `"horizontal" \| "vertical"`                             | `'vertical'` |
| `gap`       | `gap`       | Space between children: a step of the 4px spacing scale (`--lk-space-<gap>`). | `0 \| 1 \| 10 \| 12 \| 16 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8` | `4`          |
| `justify`   | `justify`   | Distribution along the stack direction.                                       | `"between" \| "center" \| "end" \| "start"`              | `'start'`    |
| `wrap`      | `wrap`      | Lets children wrap onto further lines when they don't fit.                    | `boolean`                                                | `false`      |


## Slots

| Slot | Description       |
| ---- | ----------------- |
|      | Items to lay out. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
