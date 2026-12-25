import { describe, expect, it } from 'vitest';
import { LEXICONS, MATH_LOCALES, resolveMathLocale } from './index.ts';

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
