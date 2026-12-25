import { describe, expect, it } from 'vitest';
import { elementLocale, LEXICONS, MATH_LOCALES, resolveMathLocale } from './index';

describe('resolveMathLocale', () => {
  it.each([
    ['en', 'en'],
    ['de', 'de'],
    ['EN', 'en'],
    ['De', 'de'],
    ['de-AT', 'de'],
    ['de_CH', 'de'],
    ['en-US', 'en'],
    [' de ', 'de'],
  ])('reads %j as %s', (lang, expected) => {
    expect(resolveMathLocale(lang)).toBe(expected);
  });

  it.each([['fr'], ['fr-DE'], ['zh-Hans'], ['xyz'], [''], ['  '], [undefined], [null]])(
    'falls back to English for %j',
    (lang) => {
      expect(resolveMathLocale(lang)).toBe('en');
    },
  );
});

describe('locales', () => {
  it('has a lexicon for every locale, and no others', () => {
    expect(Object.keys(LEXICONS).sort()).toEqual([...MATH_LOCALES].sort());
  });
});

describe('keyboard words', () => {
  it.each(MATH_LOCALES)('are complete in %s', (locale) => {
    const { keyboard } = LEXICONS[locale];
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

describe('elementLocale', () => {
  const el = (lang?: string) => {
    const host = document.createElement('div');
    if (lang !== undefined) host.setAttribute('lang', lang);
    return host;
  };

  it('prefers its own locale', () => {
    expect(elementLocale(el('en'), 'de')).toBe('de');
  });

  it('reads lang when the locale is empty, unknown or missing', () => {
    for (const locale of [undefined, '', 'xx'])
      expect(elementLocale(el('de-AT'), locale)).toBe('de');
  });

  it('falls back to English', () => {
    expect(elementLocale(el('fr'))).toBe('en');
  });
});
