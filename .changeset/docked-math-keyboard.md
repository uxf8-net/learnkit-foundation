---
"@uxf8/learn.ui": minor
"@uxf8/learn.ui-react": patch
---

`lk-math-input` has a new `keyboard-placement` property. With `docked` the on-screen keyboard lies over the bottom of the viewport instead of in the page's flow: with a mouse an icon button in the field opens and closes it (new `keyboard` and `keyboard_hide` icons, Escape closes it), with a finger it is there while the field has focus. New part `dock` and property `--lk-math-input-dock-width`. The default, `inline`, is unchanged.
