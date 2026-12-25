import { type MathLocale as ExprLocale, MATH_LOCALES, resolveMathLocale } from '@uxf8/learn.expr';

/**
 * The languages with words: the same as the engine's, written out here so that the published typings
 * do not name another package (the engine is bundled, not a dependency).
 */
export type MathLocale = 'en' | 'de';

// Fails to compile if the engine gains or loses a language and this type does not follow.
const _sameLocales: [MathLocale] extends [ExprLocale]
  ? [ExprLocale] extends [MathLocale]
    ? true
    : never
  : never = true;
void _sameLocales;

/**
 * The locale of a component: its own `locale` if it is one with a lexicon, else the `lang` of the
 * closest element that has one (up to the document's), else English. An attribute can hold anything
 * (`locale=""`), so a value without words here is read from `lang` too.
 */
export function elementLocale(el: Element, locale?: string): MathLocale {
  const lang = el.closest('[lang]')?.getAttribute('lang') ?? document.documentElement.lang;
  return MATH_LOCALES.find((l) => l === locale) ?? resolveMathLocale(lang);
}
