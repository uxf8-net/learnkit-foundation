# lk-math-keyboard



<!-- Auto Generated Below -->


## Overview

A keyboard for math formulas, for typing in the syntax of `lk-math` without knowing it: digits, the
operators, a square root or a fraction as one key, letters, functions, Greek letters, and the keys every
keyboard has. A row of suggested keys follows what has been typed, and a key that would be a mistake at
the caret (a power after a plus sign) is dimmed.

The keyboard has no text of its own. A press fires `lk-key`, and the detail tells what the text and the
selection become, so a field can apply it: give the keyboard the `value` and the selection the field
has, and set them again after every change. `lk-math-input` does all of this. To type into a native
`input` or `textarea` without writing code, set `for` to its id.

It is one tab stop: Tab enters at the last key used, the arrow keys move over the keys, Home and End
go to the ends of a row, and Escape leaves for the field. A polite status line says what a key did
("deleted square root"). The keys are named in words, in English or German, as the page's `lang` says.

## Properties

| Property         | Attribute         | Description                                                                                                                                                                                                                                                                                                       | Type                                                      | Default     |
| ---------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ----------- |
| `disabled`       | `disabled`        | Makes every key inert.                                                                                                                                                                                                                                                                                            | `boolean`                                                 | `false`     |
| `disabledKeys`   | `disabled-keys`   | Keys to leave out, by id (`"sqrt fraction"`, or an array): they are not shown at all, because a visibly unavailable key would give away that there is something to find. A page left without keys disappears.                                                                                                     | `string \| string[]`                                      | `[]`        |
| `for`            | `for`             | The id of a native `input` or `textarea` (in the same document or shadow tree) to type into. The keyboard then reads its text and selection and writes every key into it, with the same `input` event as typing, unless a handler of `lk-key` calls `preventDefault`. It does not change the field's `inputmode`. | `string \| undefined`                                     | `undefined` |
| `layout`         | `layout`          | Which keys: `numpad` (digits, the point, plus and minus), `basic` (school arithmetic and a few letters), `algebra` (adds functions and relations) or `full` (everything the syntax can say). Set the property to an array of pages (`{ id, label, keys }`, rows of keys) for a layout of your own.                | `"algebra" \| "basic" \| "full" \| "numpad" \| KeyPage[]` | `'full'`    |
| `locale`         | `locale`          | Language of the key names and messages. Defaults to the `lang` of the closest element that has one, up to the document's; languages without words here use English.                                                                                                                                               | `"de" \| "en" \| undefined`                               | `undefined` |
| `page`           | `page`            | The id of the page of keys that is shown (`numbers`, `letters`, ...). The first page by default; it changes when a tab is pressed.                                                                                                                                                                                | `string`                                                  | `''`        |
| `selectionEnd`   | `selection-end`   | Where the selection ends; the same as `selectionStart` if not set. Not needed with `for`.                                                                                                                                                                                                                         | `number \| undefined`                                     | `undefined` |
| `selectionStart` | `selection-start` | Where the caret or the selection starts in `value`; the end of the text if not set. Not needed with `for`.                                                                                                                                                                                                        | `number \| undefined`                                     | `undefined` |
| `suggestions`    | `suggestions`     | Shows the row of suggested keys above the page.                                                                                                                                                                                                                                                                   | `boolean`                                                 | `true`      |
| `value`          | `value`           | The text the keys are judged against: what the field holds now. Not needed with `for`.                                                                                                                                                                                                                            | `string`                                                  | `''`        |


## Events

| Event              | Description                                                                                                                                                                                                                                                                                                                                           | Type                             |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `lk-key`           | Fired when a key is pressed that does something at the caret. The detail has the `id` and `name` of the key, its `action`, and the `result`: the `value` and selection the text becomes, and what was `removed`. The event bubbles, crosses the shadow boundary and can be cancelled, which stops the keyboard writing into the field named by `for`. | `CustomEvent<KeyPressDetail>`    |
| `lk-keyboard-exit` | Fired when Escape is pressed on a key: the keyboard is done and focus belongs to the field.                                                                                                                                                                                                                                                           | `CustomEvent<void>`              |
| `lk-page-change`   | Fired when another page of keys is shown. The detail is the `page` id.                                                                                                                                                                                                                                                                                | `CustomEvent<{ page: string; }>` |


## Methods

### `apply(state: FieldState, keyId: string) => Promise<FieldState & { removed: string; }>`

What a press of `keyId` makes of `state`, without pressing: the text, the selection and what was removed.

#### Parameters

| Name    | Type         | Description |
| ------- | ------------ | ----------- |
| `state` | `FieldState` |             |
| `keyId` | `string`     |             |

#### Returns

Type: `Promise<FieldState & { removed: string; }>`




## Shadow Parts

| Part             | Description                                                 |
| ---------------- | ----------------------------------------------------------- |
| `"key"`          | Every key.                                                  |
| `"key-control"`  | The space, arrow, delete, clear and enter keys.             |
| `"key-digit"`    | Digits and the decimal point.                               |
| `"key-function"` | Functions, sums and integrals.                              |
| `"key-letter"`   | Letters and Greek letters.                                  |
| `"key-operator"` | Operators, relations, powers, brackets and the other signs. |
| `"keys"`         | The group around the whole keyboard.                        |
| `"page"`         | The keys of the current page.                               |
| `"page-tab"`     | A button of that row. The current page has `aria-current`.  |
| `"page-tabs"`    | The row of buttons that switch the page of keys.            |
| `"row"`          | A row of keys, of a page or of the suggestions.             |
| `"status"`       | The visually hidden line that says what a key did.          |
| `"suggestions"`  | The row of suggested keys.                                  |


## CSS Custom Properties

| Name                            | Description                                                                                                                      |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `--lk-math-keyboard-key-height` | Minimum height of a key. Defaults to the control height (`--lk-size-control-md`, and `--lk-size-control-lg` for a touch screen). |


## Dependencies

### Used by

 - [lk-math-input](../lk-math-input)

### Graph
```mermaid
graph TD;
  lk-math-input --> lk-math-keyboard
  style lk-math-keyboard fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
