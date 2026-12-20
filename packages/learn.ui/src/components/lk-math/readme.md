# lk-math



<!-- Auto Generated Below -->


## Overview

A mathematical expression, typeset from a plain-text formula such as `f(x) = 0.5x^2 + 2x - 1/2`.

The formula is drawn as MathML, which every current browser renders natively, so there is nothing
to load. Assistive technology gets a spoken form of the same formula ("f of x equals ...") in the
language of the page; set `label` to replace it with your own wording.

An expression that can't be read is shown as typed, in a monospace font, and a warning naming the
position goes to the console. Text inside the element is hidden once the component has loaded, so
it can hold the same formula as a fallback for before then. The syntax is described on the
"Components / Math display / Syntax" page.

## Properties

| Property     | Attribute    | Description                                                                                                                                                                                                                                    | Type                        | Default     |
| ------------ | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ----------- |
| `display`    | `display`    | `inline` sits in running text; `block` is an equation on its own line, centered, with larger fractions and sum limits above and below.                                                                                                         | `"block" \| "inline"`       | `'inline'`  |
| `expression` | `expression` | The formula in plain text, for example `x = (-b +- sqrt(b^2 - 4ac)) / (2a)`.                                                                                                                                                                   | `string`                    | `''`        |
| `label`      | `label`      | Replaces the generated spoken form as the accessible name of the formula.                                                                                                                                                                      | `string \| undefined`       | `undefined` |
| `locale`     | `locale`     | Language of the spoken form. Defaults to the `lang` of the closest element that has one, up to the document's; languages without a spoken form use English. It is read when the formula renders, so set it explicitly if `lang` changes later. | `"de" \| "en" \| undefined` | `undefined` |


## Shadow Parts

| Part     | Description                                        |
| -------- | -------------------------------------------------- |
| `"math"` | The wrapper around the typeset formula.            |
| `"raw"`  | The formula as typed, shown when it can't be read. |


----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
