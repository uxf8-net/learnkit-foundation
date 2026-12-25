import { describe, expect, it } from 'vitest';
import { elementLocale } from './locale';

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
