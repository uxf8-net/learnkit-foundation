// The words `toSpeech` says, per language. The engine (to-speech.ts) holds the rules for what to say
// and when; everything that differs between languages lives in this folder.
//
// To add a language: add its code to `MathLocale` in types.ts, write a file like en.ts, and
// register it below. The lexicon spec checks that nothing is missing.

import { de } from './de';
import { en } from './en';
import type { Lexicon, MathLocale } from './types';

export type { EndCues, KeyboardWords, KeyPageId, KeyWord, Lexicon, MathLocale } from './types';

export const MATH_LOCALES: readonly MathLocale[] = ['en', 'de'];

export const LEXICONS: Readonly<Record<MathLocale, Lexicon>> = { en, de };

/**
 * The locale for a `lang` value such as "de", "de-AT" or "EN-us": its primary language, if
 * there's a lexicon for it, and English otherwise (also for an empty or missing value).
 */
export function resolveMathLocale(lang: string | null | undefined): MathLocale {
  // `split` always returns at least one element.
  const primary = (lang ?? '').trim().toLowerCase().split(/[-_]/)[0] as string;
  return MATH_LOCALES.find((locale) => locale === primary) ?? 'en';
}

/**
 * The locale of a component: its own `locale` if it is one with a lexicon, else the `lang` of the
 * closest element that has one (up to the document's), else English. An attribute can hold anything
 * (`locale=""`), so a value without words here is read from `lang` too.
 */
export function elementLocale(el: Element, locale?: string): MathLocale {
  const lang = el.closest('[lang]')?.getAttribute('lang') ?? document.documentElement.lang;
  return MATH_LOCALES.find((l) => l === locale) ?? resolveMathLocale(lang);
}
