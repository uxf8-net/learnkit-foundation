# lk-heading



<!-- Auto Generated Below -->


## Overview

A heading whose semantic level and visual size are independent.

`level` decides the element (`h1`–`h6`) and therefore the document outline for assistive
technology; `size` only decides how large it looks. Choose the level to match the page
structure, then adjust `size` if the design calls for a different look.

## Properties

| Property | Attribute | Description                                                                                           | Type                                                                  | Default     |
| -------- | --------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------- |
| `level`  | `level`   | Semantic heading level, 1 to 6. Values outside that range are clamped; invalid values fall back to 2. | `1 \| 2 \| 3 \| 4 \| 5 \| 6`                                          | `2`         |
| `size`   | `size`    | Visual size. Defaults to a size matching `level` (1 is largest, 6 smallest).                          | `"2xl" \| "3xl" \| "lg" \| "md" \| "sm" \| "xl" \| "xs" \| undefined` | `undefined` |


## Slots

| Slot | Description   |
| ---- | ------------- |
|      | Heading text. |


## Shadow Parts

| Part        | Description                  |
| ----------- | ---------------------------- |
| `"heading"` | The inner `h1`–`h6` element. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
