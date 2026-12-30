# Accessibility

`@uxf8/learn.ui` targets **WCAG 2.1 level AA**, and so does `@uxf8/learn.ui-react`, which wraps it. This document says what that means for the components, how
each criterion is verified, what is left to the application that uses them, and what has **not** been
verified yet.

> **Read this first.** The audit below is automated and scripted, and it runs on every story in both
> themes. The maintainer reports (2026-12-27) that the manual screen-reader pass was done and passed; **which
> assistive technology, browsers and devices were used, and the per-item results, are not recorded here yet**, and
> real Windows high-contrast mode is not claimed. Automated tools find only part
> of the accessibility problems a person would meet. Record the details (see
> [Manual pass](#manual-pass)) before relying on this for a conformance statement.

## How it is tested

Everything runs against the built Storybook: every story is a fixture. Run it with `pnpm test:e2e`
(Chromium; `E2E_ALL_BROWSERS=1` adds Firefox and WebKit).

| Suite (`packages/learn.ui/…`)                         | What it proves                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `e2e/a11y.spec.ts`                                    | [axe-core](https://github.com/dequelabs/axe-core) finds no WCAG 2.1 A/AA violation in any story, in the light and the dark theme (it looks into shadow roots).                                                                                                                                                     |
| `src/styles/tokens/color.contrast.spec.ts`            | The contrast of every text/background and UI-component pair of both built-in themes: 4.5:1 for text, 3:1 for borders and focus rings.                                                                                                                                                                              |
| `e2e/aria.spec.ts`                                    | The accessibility tree: roles, accessible names and descriptions, and states (`aria-invalid`, `aria-required`, `aria-readonly`, checked, mixed).                                                                                                                                                                   |
| `e2e/keyboard.spec.ts`                                | Keyboard operation of every control, skipping of disabled controls, and a visible focus ring.                                                                                                                                                                                                                      |
| `e2e/forms.spec.ts`                                   | Validation, error and reset behavior of the form controls in a real `<form>`.                                                                                                                                                                                                                                      |
| `e2e/wcag.spec.ts`                                    | Criteria axe cannot judge, simulated in the browser for every component story: reflow at 320px, text at 200%, user text-spacing overrides, and no keyboard trap.                                                                                                                                                   |
| `e2e/theming.spec.ts`                                 | Forced colors (high contrast), reduced motion and right-to-left keep working.                                                                                                                                                                                                                                      |
| `e2e/math-keyboard.spec.ts`, `e2e/math-input.spec.ts` | `lk-math-keyboard` and `lk-math-input`: a press keeps the focus and caret in the field, one tab stop with arrow keys, Home, End and Escape, key sizes of 44px on a coarse pointer, reflow at 320px and 200% text, forced colors, German key names, errors shown on leaving and on submit, the value in `FormData`. |
| `e2e/math-interaction.spec.ts`                        | `lk-math` marks: the real keyboard (Tab order, Enter, Space), the focus drawn on the formula, hit areas, nested marks, no layout change, contrast of every highlight tone, forced colors and reduced motion.                                                                                                       |

Unit tests (`pnpm test:coverage`) cover the logic behind these behaviors.

Storybook adds two things on top, and neither replaces the suites above. The **Accessibility** panel
(`@storybook/addon-a11y`) shows the axe result of the story you are looking at. It does not fail the story
tests (`pnpm test:storybook`), which only render every story and run its `play` function in Chromium: the
automated gate stays `e2e/a11y.spec.ts`.

### Typeset math (`lk-math`)

`lk-math` gives assistive technology a spoken form of the formula, not the MathML: the wrapper is
`role="math"` with an `aria-label` such as "f of x equals 0.5 x squared plus 2 x minus 1 over 2" (English or
German, from the `locale` prop or the page's `lang`), and the typeset markup inside is `aria-hidden`. This
is deliberate, as screen readers' MathML support differs. `label` replaces the spoken form. A formula that
can't be read is shown as typed, so nothing is lost. The unit tests and the story tests check the roles and
names; whether the spoken forms read naturally is part of the manual pass below.

#### Highlighted and clickable parts

With `@id(...)` marks in the expression, `lk-math` can light parts up (`highlight`) and make them
activatable (`interactive`). The design follows from the one above: the typeset markup stays `aria-hidden`,
and focusable content can't sit in an `aria-hidden` subtree (axe's `aria-hidden-focus`), so **the keyboard and
assistive technology get their own controls**: a visually hidden `fieldset` ("Parts of the formula" / "Teile der
Formel") with one real `button` per mark, in the order of the formula, each named by the spoken form of its
mark. Activating one fires the same `lk-mark-activate` event as a click on the mark (`origin: "keyboard"`). Focus on
a button is drawn as the focus ring on the matching mark, so a sighted keyboard user sees what they are about to
activate. A click goes to the nearest mark within 8 px, so a lone letter is a large enough target.

- A highlight is a tint and the tone's text color, with no line or other shape (an earlier version had a line
  under it, which was removed). The tint is a change of lightness, but which tone it is (`success`, `error`, …) is
  told by color only. The cue that doesn't depend on seeing is the spoken form: a highlight is announced in
  the spoken form ("highlighted: …, end highlighted"), also when it is the last thing said. Under forced colors it
  is a dashed outline and the focus a solid one. The tones are the theme's status roles, whose contrast pairs
  are already in the contrast test; `math-interaction.spec.ts` measures every tone in both themes again, on the
  rendered marks.
- The fade between highlights uses the motion tokens, so it is off under `prefers-reduced-motion`.
- The component announces nothing when `highlight` changes: the label is read on request. An application that
  steps through a solution and wants each step announced uses its own live region.
- A formula with many marks is a long list of buttons. If the manual pass finds that too noisy, the list can become
  a single control with arrow-key navigation.

### Math keyboard and input (`lk-math-keyboard`, `lk-math-input`)

A formula cannot be typed with the device keyboard on a phone, so the keyboard is part of the component, and it is
built so that it is **an aid and never a gate**: the field always takes a hardware keyboard, paste and dictation,
and "Device keyboard" gives the field back to the device.

- **Names, not glyphs.** Every key is a `button` named in words from the language of the keyboard (`√` is "square
  root", `x²` "x² squared", `⌫` "backspace"); the glyph is `aria-hidden`. When the glyph has letters or digits in
  it, it is part of the name too (WCAG 2.5.3, found by axe): `nameWithGlyph` writes it in front of the word.
- **One tab stop.** The keys are a roving-tabindex group: Tab enters at the last key used, the arrow keys, Home and
  End move over the keys, Enter and Space press, Escape gives the focus back to the field. The groups are
  `fieldset`s with names ("Math keyboard", "Numbers", "Suggestions").
- **The focus stays in the field.** A pointer press does not take the focus (the pointer events are not passive and
  are prevented), so the caret, the selection and the undo history stay, and a phone's own keyboard does not flicker
  (`inputmode="none"` while the keys are shown).
- **Docked keyboard** (`keyboard-placement="docked"`). The keys lie over the bottom of the viewport and nothing on
  the page moves. With a mouse, the button in the field has no visible words: its name is "Keyboard" and
  `aria-expanded` says whether it is open; Escape closes it. With a finger it follows the focus. It is a manual
  popover in the field's shadow root, so the tab order goes from the field to it. **Known gap:** it can cover
  content (WCAG 2.2, 2.4.11); the field is scrolled clear of it, but only as far as the page can scroll.
- **What a key did.** A visually hidden polite `output` says the name of the key, "deleted square root", "cleared",
  "brackets, cursor inside". It never reads the whole formula.
- **What the field holds.** The control is described by its hint, its error and a hidden "Reads as: …" with the
  spoken form of the value. It is read when the field is focused and is not a live region, so nothing is read after
  every key. The preview is `lk-math` (`role="math"` with the same spoken form).
- **Errors late.** `x^` is not a formula yet but is on the way to one, so an error shows when the field is left,
  on Enter or on a failed submit, with the parser's message, `aria-invalid` and the error's polite live region, and
  the preview shows the text as typed with the unreadable part underlined (a wavy underline, so not color alone).
  The form is invalid from the first keystroke, so a submit never sends an unreadable formula.
- **Target size.** 40px keys (`--lk-size-control-md`), 48px on a coarse pointer, with gaps from the spacing tokens;
  `math-keyboard.spec.ts` checks the 44px aim under touch emulation.
- **Not by color alone.** The current page has `aria-current` and a bold, filled tab, and a dashed/underlined cue in
  forced colors; a key that does nothing here is `aria-disabled` and dimmed, and also dashed in forced colors.
- The decimal comma hint (`0,5`) is a hint, not an error, so it is not announced as one.

## Conformance by success criterion

**Supported** means the library meets it and a test above shows it. **Your application** means the
criterion concerns page content or structure that the components cannot decide for you.
**Not applicable** means the library has no such content.

### 1. Perceivable

| Criterion                        | Level | Result         | Notes and evidence                                                                                                                                                                                                                                                                                  |
| -------------------------------- | ----- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1.1 Non-text Content           | A     | Supported      | The only graphics (checkbox tick, select arrow, radio dot) are decorative and hidden from assistive technology. axe.                                                                                                                                                                                |
| 1.2.1 – 1.2.5 Time-based media   | A, AA | Not applicable | The library has no audio or video.                                                                                                                                                                                                                                                                  |
| 1.3.1 Info and Relationships     | A     | Supported      | Real `label`, `fieldset`/`legend`, headings (`h1`–`h6`); hints and errors tied with `aria-describedby`. `aria.spec.ts`.                                                                                                                                                                             |
| 1.3.2 Meaningful Sequence        | A     | Supported      | The DOM order is the visual order: no component reorders its content with CSS `order` or reversed flex directions. (The `lk-flex-*-reverse` utility classes exist and can reorder; use them only where the reading order stays meaningful.)                                                         |
| 1.3.3 Sensory Characteristics    | A     | Supported      | No component's instructions rely on shape, size or position alone.                                                                                                                                                                                                                                  |
| 1.3.4 Orientation                | AA    | Supported      | Nothing locks the orientation.                                                                                                                                                                                                                                                                      |
| 1.3.5 Identify Input Purpose     | AA    | Supported      | `lk-input` and `lk-textarea` have an `autocomplete` prop. Set the right token for each field.                                                                                                                                                                                                       |
| 1.4.1 Use of Color               | A     | Supported      | Errors have text and `aria-invalid`; checked states have a tick or dot; required fields have a "\*" and `required`. A highlight in `lk-math` is a tint with no shape, and is announced in the spoken form (an application that needs a visible non-color cue can style `::part(mark-highlighted)`). |
| 1.4.2 Audio Control              | A     | Not applicable | No audio.                                                                                                                                                                                                                                                                                           |
| 1.4.3 Contrast (Minimum)         | AA    | Supported      | All pairs tested in both themes (`color.contrast.spec.ts`) and axe `color-contrast` on every story. **A brand color you set must be re-checked in each theme.**                                                                                                                                     |
| 1.4.4 Resize Text                | AA    | Supported      | Text at 200% loses nothing and nothing is clipped. `wcag.spec.ts`.                                                                                                                                                                                                                                  |
| 1.4.5 Images of Text             | AA    | Supported      | No images of text.                                                                                                                                                                                                                                                                                  |
| 1.4.10 Reflow                    | AA    | Supported      | No horizontal scrolling at 320 CSS pixels. `wcag.spec.ts`. (The "twelve columns" demo is a two-dimensional layout, which the criterion exempts.)                                                                                                                                                    |
| 1.4.11 Non-text Contrast         | AA    | Supported      | Field and box borders (`border-strong`), focus rings and checked marks are all at least 3:1 in both themes.                                                                                                                                                                                         |
| 1.4.12 Text Spacing              | AA    | Supported      | The success criterion's spacing overrides, applied inside every shadow root, lose no content. `wcag.spec.ts`.                                                                                                                                                                                       |
| 1.4.13 Content on Hover or Focus | AA    | Not applicable | No content appears on hover or focus. (The select's list is the browser's own.)                                                                                                                                                                                                                     |

### 2. Operable

| Criterion                       | Level | Result           | Notes and evidence                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | ----- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.1.1 Keyboard                  | A     | Supported        | Every control works from the keyboard; radio groups also with the arrow keys; the marks of an interactive `lk-math` through a list of buttons. `keyboard.spec.ts`, `math-interaction.spec.ts`. The math keyboard is one tab stop with arrow keys, and the field takes the hardware keyboard. `math-keyboard.spec.ts`, `math-input.spec.ts`. |
| 2.1.2 No Keyboard Trap          | A     | Supported        | Tab visits every tab stop of every component story and never gets stuck. `wcag.spec.ts`.                                                                                                                                                                                                                                                    |
| 2.1.4 Character Key Shortcuts   | A     | Not applicable   | No single-key shortcuts. (Type-ahead in the select is the browser's own.)                                                                                                                                                                                                                                                                   |
| 2.2.1 Timing Adjustable         | A     | Not applicable   | Nothing is timed.                                                                                                                                                                                                                                                                                                                           |
| 2.2.2 Pause, Stop, Hide         | A     | Supported        | Nothing moves or updates by itself. Transitions run on interaction only and are switched off under `prefers-reduced-motion`.                                                                                                                                                                                                                |
| 2.3.1 Three Flashes or Below    | A     | Supported        | Nothing flashes.                                                                                                                                                                                                                                                                                                                            |
| 2.4.1 Bypass Blocks             | A     | Your application | `lk-visually-hidden-focusable` provides what a "skip to content" link needs.                                                                                                                                                                                                                                                                |
| 2.4.2 Page Titled               | A     | Your application |                                                                                                                                                                                                                                                                                                                                             |
| 2.4.3 Focus Order               | A     | Supported        | Focus follows the DOM order; a radio group is a single tab stop (roving). `keyboard.spec.ts`. The keys of the math keyboard are a single roving stop between the field and what follows.                                                                                                                                                    |
| 2.4.4 Link Purpose (In Context) | A     | Your application | The components render no links of their own.                                                                                                                                                                                                                                                                                                |
| 2.4.5 Multiple Ways             | AA    | Your application |                                                                                                                                                                                                                                                                                                                                             |
| 2.4.6 Headings and Labels       | AA    | Supported        | `lk-heading` renders a real heading whose level is independent of its size; every field has a label by design.                                                                                                                                                                                                                              |
| 2.4.7 Focus Visible             | AA    | Supported        | A 2px ring (a token) on every interactive component, also in forced colors; on a mark of `lk-math` when its button has the focus. `keyboard.spec.ts`, `math-interaction.spec.ts`.                                                                                                                                                           |
| 2.5.1 Pointer Gestures          | A     | Supported        | Single pointer actions only.                                                                                                                                                                                                                                                                                                                |
| 2.5.2 Pointer Cancellation      | A     | Supported        | Native click semantics: nothing fires on down.                                                                                                                                                                                                                                                                                              |
| 2.5.3 Label in Name             | A     | Supported        | The visible label is the accessible name. `aria.spec.ts`. Keys whose glyph has letters or digits carry it in their name (`nameWithGlyph`); axe `label-content-name-mismatch`.                                                                                                                                                               |
| 2.5.4 Motion Actuation          | A     | Not applicable   | No motion input.                                                                                                                                                                                                                                                                                                                            |

### 3. Understandable

| Criterion                       | Level | Result           | Notes and evidence                                                                                                                                                                                                                                 |
| ------------------------------- | ----- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.1.1 Language of Page          | A     | Your application | Set `lang` on `<html>`.                                                                                                                                                                                                                            |
| 3.1.2 Language of Parts         | AA    | Your application |                                                                                                                                                                                                                                                    |
| 3.2.1 On Focus                  | A     | Supported        | Focusing a component changes nothing.                                                                                                                                                                                                              |
| 3.2.2 On Input                  | A     | Supported        | Changing a value never submits, navigates or moves focus by itself (arrow keys in a radio group move focus within the group, as native radios do).                                                                                                 |
| 3.2.3 Consistent Navigation     | AA    | Your application |                                                                                                                                                                                                                                                    |
| 3.2.4 Consistent Identification | AA    | Supported        | The same component always has the same role, states and behavior.                                                                                                                                                                                  |
| 3.3.1 Error Identification      | A     | Supported        | An `error` is shown as text, marks the field `aria-invalid` and is announced through a live region. `aria.spec.ts`. `lk-math-input` shows the parser's message when the field is left or submitted.                                                |
| 3.3.2 Labels or Instructions    | A     | Supported        | Labels, hints and required markers on every field and group.                                                                                                                                                                                       |
| 3.3.3 Error Suggestion          | AA    | Your application | The components display the message you give them. The browser's own validation messages are not under the library's control. The message of `lk-math-input` is the parser's (what and where); the decimal comma hint says how to write the number. |
| 3.3.4 Error Prevention          | AA    | Your application | Confirmation and review steps for legal or financial submissions.                                                                                                                                                                                  |

### 4. Robust

| Criterion               | Level | Result    | Notes and evidence                                                                                                                                       |
| ----------------------- | ----- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4.1.1 Parsing           | A     | Supported | Valid markup; ids inside a shadow root are unique. axe. (Obsolete in WCAG 2.2.)                                                                          |
| 4.1.2 Name, Role, Value | A     | Supported | Native controls inside, with names, roles and states exposed. `aria.spec.ts`, axe.                                                                       |
| 4.1.3 Status Messages   | AA    | Supported | Error messages are in a polite live region that is always present, so changes are announced. The math keyboard says what a key did in a polite `output`. |

## What is up to your application

- Page-level criteria: language, page titles, landmarks, skip links, consistent navigation.
- **Brand colors.** The built-in themes pass contrast. If you override `--lk-color-*` tokens, check every
  pair again, in both themes (the Storybook **Theming** guide shows how, and **Tokens / Color / Contrast**
  lists the pairs).
- Meaningful label, hint and error text, and heading structure.
- A standalone `lk-radio` outside an `lk-radio-group` can be selected but not deselected and does not
  exclude other radios; use the group.

## Known limitations

- **Target size.** WCAG 2.1 AA has no minimum (2.5.5 is AAA, 44px). The default control height is 40px
  (`--lk-size-control-md`), `sm` buttons are 32px and `lg` 48px. WCAG 2.2 AA (2.5.8) asks for 24px. The keys of the math keyboard are 40px (48px on a coarse pointer). The marks of an interactive `lk-math` can be as small as one letter: a click counts for the
  nearest mark within 8px (inline formulas also reach 8px above and below), which makes even a lone letter at
  least 24px, as far as the element itself reaches (a block formula has no room above and below).
- **Read-only radios and selects.** ARIA has no read-only state for a single radio, so read-only is
  announced on the radiogroup (`lk-radio-group[readonly]`). A read-only `lk-select` is announced with
  `aria-readonly`; a change made to it by any means (including assistive technology) is reverted, which
  `keyboard.spec.ts` and the unit tests verify, but how each screen reader announces that is part of the
  manual pass.
- **Forced colors** was verified through Chromium's emulation, not on Windows.
- The automated audit runs in Chromium; the behavior suites run in Chromium by default and in Firefox and
  WebKit on demand.

## Manual pass

**Status.** Items 1 to 13 (the components) were reported as passed by the maintainer on 2026-12-27 (screen-reader tests). Not recorded: the assistive technology and versions, the devices, and the result per
item. Add them under each item or in a table below when known.

Before a conformance claim, run through this with real assistive technology (at least VoiceOver with
Safari, and NVDA with Firefox or Chrome). Items 1 to 13 are in the **Components** stories:

1. Each form control: is the label read, together with its hint, its required and invalid state, and its
   error when it appears?
2. Checkbox and radio groups: is the group name announced when entering, and is the position ("2 of 3")
   right? In a radio group, do the arrow keys move and announce the selection?
3. `lk-checkbox` with the mixed state: is it announced as "mixed"?
4. `lk-select`: can an option be chosen, and are the groups read?
5. `lk-heading`: does the heading level in the rotor or headings list match the `level`, not the size?
6. Zoom the browser to 400% and switch the OS to high-contrast and dark mode: is everything still usable?
7. On a phone: are the targets easy to hit, and does TalkBack or VoiceOver read the controls correctly?
8. `lk-math`: are the spoken forms of the stories in **Components / Math** read naturally in English and in
   German, and is the order of operations clear (fractions, roots and exponents)?
9. `lk-math` with `interactive` (stories **Interactive** and **Interactive nested**): is the group "Parts of the
   formula" announced, are the buttons reachable and named by what they contain, and does activating one fire the
   event? Does the highlighted part get announced in the formula's label (stories **Highlighted** and **Solution
   steps**), in English and in German, and is "highlighted … end highlighted" clear rather than noisy?
10. The same stories in Windows high-contrast mode (real, not the emulation) and with the OS set to dark: are the
    highlighted parts and the focused mark distinguishable? On a touch device: can the marks be hit?

11. `lk-math-keyboard` and `lk-math-input` (stories **Math input / Math keyboard** and **Math input**), with VoiceOver on
    iOS and macOS, TalkBack on Android, NVDA, voice control and switch access: is each key named by what it writes, is
    the group entered and left as one stop, and is the status line ("square root", "deleted …", "cleared") short
    enough to follow, or too noisy or too quiet? Does Escape return to the field, and does the field keep the
    caret?
12. On a real phone and an iPad: does `inputmode="none"` keep the device keyboard away while the keys are shown,
    does "Device keyboard" bring it back, and does the field stay in view when the keyboard is open (also docked, in landscape and at the end of a page)? Can every key
    be hit with a thumb (44px aim)? Does an iPad with a hardware keyboard type into the same field?
13. `lk-math-input`: after typing a formula and focusing the field again, is "Reads as: …" read, and is it right in
    English and in German? Is the error read when the field is left, and is `0,5` met with the hint?

## Keeping this up to date

A new component or prop that changes behavior must update the stories (they are the test fixtures), pass
`pnpm test:e2e`, and, if it affects a criterion above, this table.
