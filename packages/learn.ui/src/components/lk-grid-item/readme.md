# lk-grid-item



<!-- Auto Generated Below -->


## Overview

A cell of an `lk-grid` that spans a number of the grid's 12 columns.

Spans are mobile first: `span` applies at every width, and `sm`, `md`, `lg` and `xl` override it
from that breakpoint upwards (see the `--lk-breakpoint-*` tokens). With no props the item is
full width. Purely a layout helper with no semantics of its own.

## Properties

| Property | Attribute | Description                                       | Type                                                                       | Default     |
| -------- | --------- | ------------------------------------------------- | -------------------------------------------------------------------------- | ----------- |
| `lg`     | `lg`      | Columns to span from the `lg` breakpoint upwards. | `1 \| 10 \| 11 \| 12 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9 \| undefined` | `undefined` |
| `md`     | `md`      | Columns to span from the `md` breakpoint upwards. | `1 \| 10 \| 11 \| 12 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9 \| undefined` | `undefined` |
| `sm`     | `sm`      | Columns to span from the `sm` breakpoint upwards. | `1 \| 10 \| 11 \| 12 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9 \| undefined` | `undefined` |
| `span`   | `span`    | Columns to span at every width, 1 to 12.          | `1 \| 10 \| 11 \| 12 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9`              | `12`        |
| `xl`     | `xl`      | Columns to span from the `xl` breakpoint upwards. | `1 \| 10 \| 11 \| 12 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9 \| undefined` | `undefined` |


## Slots

| Slot | Description   |
| ---- | ------------- |
|      | Cell content. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
