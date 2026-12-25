# lk-math



<!-- Auto Generated Below -->


## Overview

A mathematical expression, typeset from a plain-text formula such as `f(x) = 0.5x^2 + 2x - 1/2`.

The formula is drawn as MathML, which every current browser renders natively, so there is nothing
to load. Assistive technology gets a spoken form of the same formula ("f of x equals ...") in the
language of the page; set `label` to replace it with your own wording.

Parts of the formula can be named with `@id(...)`, as in `x = (-b +- sqrt(@disc(b^2 - 4ac))) / (2a)`.
A named part, a mark, looks and reads like what is inside it, until it is put to use in one of two
ways. `highlight` lights marks up, for example the part a step of a solution is about, and the
spoken form says which parts are lit. `interactive` lets a mark be activated, by a click on it or
with the keyboard through a list of buttons for the marks that sits next to the formula, which
fires `lk-mark-activate`. What happens then is up to the page.

An expression that can't be read is shown as typed, in a monospace font, and a warning naming the
position goes to the console. Text inside the element is hidden once the component has loaded, so
it can hold the same formula as a fallback for before then. The syntax is described on the
"Components / Math display / Syntax" page.

## Properties

| Property      | Attribute     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                | Type                              | Default     |
| ------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------- |
| `display`     | `display`     | `inline` sits in running text; `block` is an equation on its own line, centered, with larger fractions and sum limits above and below.                                                                                                                                                                                                                                                                                                                     | `"block" \| "inline"`             | `'inline'`  |
| `expression`  | `expression`  | The formula in plain text, for example `x = (-b +- sqrt(b^2 - 4ac)) / (2a)`.                                                                                                                                                                                                                                                                                                                                                                               | `string`                          | `''`        |
| `highlight`   | `highlight`   | The marks to light up, as ids separated by spaces or commas (`"disc rhs"`), or as an array. `id:tone` gives a mark a color: `accent` (the default), `success`, `warning`, `error`, `info` or `muted`, as in `"disc:success rhs:error"`. An id that no mark has is ignored, so a step of a solution can name a part that the next expression doesn't have. It changes what is drawn and announced, not the formula, so setting it again and again is cheap. | `string \| string[] \| undefined` | `undefined` |
| `interactive` | `interactive` | Makes the marks activatable: a click on a mark fires `lk-mark-activate`, and a list of buttons with the same effect, one per mark and named by what it contains, is added for the keyboard and assistive technology. Marks that aren't highlighted show a hover cue only. Without marks in the expression there is nothing to activate.                                                                                                                    | `boolean`                         | `false`     |
| `label`       | `label`       | Replaces the generated spoken form as the accessible name of the formula.                                                                                                                                                                                                                                                                                                                                                                                  | `string \| undefined`             | `undefined` |
| `locale`      | `locale`      | Language of the spoken form. Defaults to the `lang` of the closest element that has one, up to the document's; languages without a spoken form use English. It is read when the formula renders, so set it explicitly if `lang` changes later.                                                                                                                                                                                                             | `"de" \| "en" \| undefined`       | `undefined` |


## Events

| Event              | Description                                                                                                                                                                                                                                                                                                                       | Type                              |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `lk-mark-activate` | Fired when a mark is activated. The detail has the `id` of the mark, its content as written (`source`), its content in words (`spoken`) and the `origin`, `pointer` or `keyboard`. The event bubbles and crosses the shadow boundary; the component keeps no selection of its own, so set `highlight` in the handler to show one. | `CustomEvent<MarkActivateDetail>` |


## Shadow Parts

| Part                 | Description                                        |
| -------------------- | -------------------------------------------------- |
| `"mark"`             | Every marked part of the formula (`@id(...)`).     |
| `"mark-highlighted"` | The marked parts that are highlighted.             |
| `"math"`             | The wrapper around the typeset formula.            |
| `"raw"`              | The formula as typed, shown when it can't be read. |


## Dependencies

### Used by

 - [lk-math-input](../lk-math-input)

### Graph
```mermaid
graph TD;
  lk-math-input --> lk-math
  style lk-math fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
