# lk-container



<!-- Auto Generated Below -->


## Overview

Centers page content with a maximum width and responsive side padding.

The maximum width is one of the container tokens (`--lk-container-<size>`) and includes the
side padding. The padding grows with the viewport using the 4px spacing scale. Purely a layout
helper with no semantics of its own.

## Properties

| Property | Attribute | Description                                                                          | Type                           | Default |
| -------- | --------- | ------------------------------------------------------------------------------------ | ------------------------------ | ------- |
| `fluid`  | `fluid`   | Removes the maximum width so the container always fills its parent. Padding is kept. | `boolean`                      | `false` |
| `size`   | `size`    | Maximum width, one of the container tokens.                                          | `"lg" \| "md" \| "sm" \| "xl"` | `'lg'`  |


## Slots

| Slot | Description   |
| ---- | ------------- |
|      | Page content. |


## CSS Custom Properties

| Name                     | Description                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------- |
| `--lk-container-padding` | Side padding. Defaults to a step of the spacing scale that grows with the viewport. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
