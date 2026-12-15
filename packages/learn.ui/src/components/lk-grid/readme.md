# lk-grid



<!-- Auto Generated Below -->


## Overview

A 12-column grid. Place `lk-grid-item` elements inside it and give them column spans.

Purely a layout helper with no semantics of its own. The gap is one step of the spacing scale:
`gap="4"` is `--lk-space-4`. Grids can be nested by putting an `lk-grid` inside an `lk-grid-item`.

## Properties

| Property | Attribute | Description                                                                           | Type                                                     | Default     |
| -------- | --------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------- |
| `align`  | `align`   | Vertical alignment of items within their row.                                         | `"center" \| "end" \| "start" \| "stretch"`              | `'stretch'` |
| `gap`    | `gap`     | Space between rows and columns: a step of the 4px spacing scale (`--lk-space-<gap>`). | `0 \| 1 \| 10 \| 12 \| 16 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8` | `4`         |


## Slots

| Slot | Description                                                                       |
| ---- | --------------------------------------------------------------------------------- |
|      | `lk-grid-item` elements (any other element is a single-column-span-12 grid item). |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
