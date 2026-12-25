// What the keys and pages of the math keyboard are called, in a language. Kept apart from keys.ts so that
// the typings of the layout (`KeyPage`, `Key`) do not name the engine's types.

import type { Lexicon } from '@uxf8/learn.expr';
import type { KeyboardWords, KeyPageId } from './keyboard-words';
import type { Key, KeyPage } from './keys';

/** The label of a page: its own, else the word for a preset page, else its id. */
export function pageLabel(page: KeyPage, words: KeyboardWords): string {
  return page.label ?? words.pages[page.id as KeyPageId] ?? page.id;
}

/** The accessible name of a key in a language: a button is read by this, never by its glyph. */
export function keyName(k: Key, lexicon: Lexicon, words: KeyboardWords): string {
  const { name } = k;
  if ('text' in name) return name.text;
  if ('operator' in name) return lexicon.operators[name.operator] ?? name.operator;
  if ('relation' in name) return lexicon.relations[name.relation] ?? name.relation;
  if ('fn' in name) return lexicon.functions[name.fn] ?? name.fn;
  if ('greek' in name) {
    const spoken = lexicon.greek[name.greek] ?? name.greek;
    return name.capital ? words.capital(spoken) : spoken;
  }
  if ('bracket' in name) return lexicon.brackets[name.bracket];
  if ('word' in name) return words.keys[name.word];
  return lexicon[name.lex];
}
