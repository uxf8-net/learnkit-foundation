import { MATH_LOCALES } from '@uxf8/learn.expr';
import { describe, expect, it } from 'vitest';
import { KEYBOARD_WORDS } from './index';

describe('keyboard words', () => {
  it.each(MATH_LOCALES)('are complete in %s', (locale) => {
    const keyboard = KEYBOARD_WORDS[locale];
    for (const word of [
      keyboard.group,
      keyboard.pagesGroup,
      keyboard.suggestions,
      keyboard.cleared,
      keyboard.bracketsInside,
      keyboard.toggle,
      keyboard.deviceKeyboard,
    ]) {
      expect(word).not.toBe('');
    }
    for (const word of [...Object.values(keyboard.pages), ...Object.values(keyboard.keys)]) {
      expect(word).not.toBe('');
    }
    expect(keyboard.capital('delta')).toContain('delta'.slice(1));
    expect(keyboard.deleted('square root')).toContain('square root');
    expect(keyboard.decimalCommaHint('0.5')).toContain('0.5');
    expect(keyboard.spoken('x squared')).toContain('x squared');
  });
});
