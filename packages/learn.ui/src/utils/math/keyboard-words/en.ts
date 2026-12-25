// English words of the math keyboard.

import type { KeyboardWords } from './types';

export const en: KeyboardWords = {
  group: 'Math keyboard',
  pagesGroup: 'Keyboard pages',
  suggestions: 'Suggested keys',
  pages: {
    numbers: 'Numbers',
    letters: 'Letters',
    functions: 'Functions',
    greek: 'Greek letters',
    relations: 'Relations',
    calculus: 'Sums and integrals',
  },
  keys: {
    point: 'decimal point',
    space: 'space',
    power: 'to the power of',
    power2: 'squared',
    power3: 'cubed',
    subscript: 'subscript',
    fraction: 'fraction',
    sqrt: 'square root',
    root: 'root',
    abs: 'absolute value',
    parens: 'parentheses',
    sum: 'sum',
    prod: 'product',
    int: 'integral',
    lim: 'limit',
    binom: 'binomial coefficient',
    backspace: 'delete',
    clear: 'clear',
    left: 'move left',
    right: 'move right',
    enter: 'enter',
  },
  capital: (name) => `capital ${name}`,
  deleted: (what) => `deleted ${what}`,
  cleared: 'cleared',
  bracketsInside: 'brackets, cursor inside',
  decimalCommaHint: (example) =>
    `A comma separates items. For a decimal number, use a point: ${example}`,
  toggle: 'Keyboard',
  deviceKeyboard: 'Device keyboard',
  spoken: (text) => `Reads as: ${text}`,
};
