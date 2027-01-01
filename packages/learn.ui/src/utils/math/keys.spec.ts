import { LEXICONS, MATH_LOCALES, parse } from '@uxf8/learn.expr';
import { describe, expect, it } from 'vitest';
import { applyKey } from './edit';
import { keyName, pageLabel } from './key-names';
import { KEYBOARD_WORDS } from './keyboard-words';
import { KEYS, type Key, type KeyPage, LAYOUT_PRESETS, nameWithGlyph, resolveLayout } from './keys';

const k = (id: string): Key => {
  const found = KEYS[id];
  if (!found) throw new Error(`no key ${id}`);
  return found;
};
const ids = (pages: KeyPage[]) => pages.flatMap((p) => p.keys.flat().map((k) => k.id));

describe('the key table', () => {
  it('is keyed by each key own id', () => {
    for (const [id, key] of Object.entries(KEYS)) expect(key.id).toBe(id);
  });

  it('gives every key a glyph and a name in every language', () => {
    for (const locale of MATH_LOCALES) {
      const lexicon = LEXICONS[locale];
      for (const key of Object.values(KEYS)) {
        expect(key.label, key.id).not.toBe('');
        expect(keyName(key, lexicon, KEYBOARD_WORDS[locale]), `${key.id} in ${locale}`).not.toBe(
          '',
        );
      }
    }
  });

  it('names keys in words, not glyphs', () => {
    const en = LEXICONS.en;
    const words = KEYBOARD_WORDS.en;
    expect(keyName(k('sqrt'), en, words)).toBe('square root');
    expect(keyName(k('power2'), en, words)).toBe('squared');
    expect(keyName(k('divide'), en, words)).toBe('divided by');
    expect(keyName(k('backspace'), en, words)).toBe('delete');
    expect(keyName(k('close-paren'), en, words)).toBe('close parenthesis');
    expect(keyName(k('inf'), en, words)).toBe('infinity');
    expect(keyName(k('digit-7'), en, words)).toBe('7');
    expect(keyName(k('greek-pi'), en, words)).toBe('pi');
    expect(keyName(k('greek-Sigma'), en, words)).toBe('capital sigma');
    expect(keyName(k('greek-Sigma'), LEXICONS.de, KEYBOARD_WORDS.de)).toBe('großes Sigma');
    expect(keyName(k('leq'), LEXICONS.de, KEYBOARD_WORDS.de)).toBe('kleiner gleich');
    expect(keyName(k('fn-sin'), LEXICONS.de, KEYBOARD_WORDS.de)).toBe('Sinus');
  });

  it('puts only keys of the table into the presets, with no key twice on a page', () => {
    for (const preset of LAYOUT_PRESETS) {
      for (const page of resolveLayout(preset)) {
        const onPage = page.keys.flat().map((k) => k.id);
        expect(new Set(onPage).size, `${preset}/${page.id}`).toBe(onPage.length);
        for (const id of onPage) expect(KEYS[id], id).toBeDefined();
      }
    }
  });

  it('keeps the names on a page apart, so a screen reader user can tell the keys apart', () => {
    for (const locale of MATH_LOCALES) {
      for (const page of resolveLayout('full')) {
        const names = page.keys
          .flat()
          .map((k) => keyName(k, LEXICONS[locale], KEYBOARD_WORDS[locale]));
        expect(new Set(names).size, `${page.id} in ${locale}: ${names.join(', ')}`).toBe(
          names.length,
        );
      }
    }
  });

  it('has a page label for every preset page, in every language', () => {
    for (const locale of MATH_LOCALES) {
      for (const page of resolveLayout('full')) {
        expect(pageLabel(page, KEYBOARD_WORDS[locale])).not.toBe(page.id);
      }
    }
  });
});

describe('keyName', () => {
  it('falls back to the written form for a key of your own that the lexicon does not know', () => {
    const own = (name: Key['name']): Key => ({
      id: 'own',
      label: '?',
      name,
      action: { type: 'enter' },
      kind: 'control',
    });
    const en = LEXICONS.en;
    const words = KEYBOARD_WORDS.en;
    expect(keyName(own({ operator: '§' }), en, words)).toBe('§');
    expect(keyName(own({ relation: '§' }), en, words)).toBe('§');
    expect(keyName(own({ fn: 'zzz' }), en, words)).toBe('zzz');
    expect(keyName(own({ greek: 'zzz' }), en, words)).toBe('zzz');
  });
});

describe('what the keys write', () => {
  // Each key in a place where it makes sense, then the text completed the simplest way: it must read.
  const contexts = ['x‸', '3‸', '(x+1)‸'];
  const complete = (value: string, caret: number) => [
    value,
    `${value.slice(0, caret)}1${value.slice(caret)}`,
    `${value.slice(0, caret)}1${value.slice(caret)}`.replace(', )', ', 1)'),
  ];

  it('gives text the parser reads, for every key that writes something', () => {
    for (const key of Object.values(KEYS)) {
      if (key.kind === 'control') continue;
      for (const context of contexts) {
        const caret = context.indexOf('‸');
        const state = { value: context.replace('‸', ''), start: caret, end: caret };
        const result = applyKey(state, key.action);
        if (result.value === state.value) continue;
        const readable = complete(result.value, result.start).some((text) => {
          try {
            parse(text);
            return true;
          } catch {
            return false;
          }
        });
        expect(readable, `${key.id} after ${context}: ${result.value}`).toBe(true);
      }
    }
  });
});

describe('resolveLayout', () => {
  it('has the pages the presets promise', () => {
    expect(resolveLayout('numpad').map((p) => p.id)).toEqual(['numbers']);
    expect(resolveLayout('basic').map((p) => p.id)).toEqual(['numbers', 'letters']);
    expect(resolveLayout('algebra').map((p) => p.id)).toEqual([
      'numbers',
      'letters',
      'functions',
      'relations',
    ]);
    expect(resolveLayout('full').map((p) => p.id)).toEqual([
      'numbers',
      'letters',
      'functions',
      'greek',
      'relations',
      'calculus',
    ]);
    expect(resolveLayout(undefined)).toEqual(resolveLayout('full'));
  });

  it('has the whole alphabet in the full layout and a few letters in the basic one', () => {
    const letters = (preset: 'basic' | 'full') =>
      ids(resolveLayout(preset).filter((p) => p.id === 'letters')).filter((id) =>
        id.startsWith('letter-'),
      );
    expect(letters('full')).toHaveLength(26);
    expect(letters('basic')).toHaveLength(10);
  });

  it('keeps the number pad to what a number needs', () => {
    expect(ids(resolveLayout('numpad'))).toEqual([
      ...['digit-1', 'digit-2', 'digit-3', 'backspace'],
      ...['digit-4', 'digit-5', 'digit-6', 'minus'],
      ...['digit-7', 'digit-8', 'digit-9', 'plus'],
      ...['digit-0', 'point', 'left', 'right'],
      ...['clear', 'enter'],
    ]);
  });

  it('hides keys by id, and drops a row or a page that ends up empty', () => {
    const without = ids(resolveLayout('full', ['sqrt', 'fraction']));
    expect(without).not.toContain('sqrt');
    expect(without).not.toContain('fraction');
    expect(without).toContain('digit-7');
    const noCalculus = resolveLayout('full', [
      'sum',
      'prod',
      'int',
      'lim',
      'fraction',
      'binom',
      'left',
      'right',
      'space',
      'backspace',
      'enter',
    ]);
    expect(noCalculus.map((p) => p.id)).not.toContain('calculus');
    expect(resolveLayout('numpad', ['clear', 'enter']).pop()?.keys).toHaveLength(4);
  });

  it('takes a layout of its own, and shows its label', () => {
    const own: KeyPage[] = [{ id: 'mine', label: 'My keys', keys: [[k('digit-1')]] }];
    expect(resolveLayout(own)).toEqual(own);
    expect(pageLabel(own[0] as KeyPage, KEYBOARD_WORDS.en)).toBe('My keys');
    expect(pageLabel({ id: 'other', keys: [] }, KEYBOARD_WORDS.en)).toBe('other');
  });
});

describe('nameWithGlyph', () => {
  it('leaves the name alone when the glyph is made of symbols', () => {
    expect(nameWithGlyph('√', 'square root')).toBe('square root');
    expect(nameWithGlyph('+', 'plus')).toBe('plus');
  });

  it('leaves the name alone when it already holds what is shown', () => {
    expect(nameWithGlyph('7', '7')).toBe('7');
    expect(nameWithGlyph('sin', 'Sin')).toBe('Sin');
    expect(nameWithGlyph('d x', 'integral of d x')).toBe('integral of d x');
  });

  it('puts a glyph with letters or digits in front of the word', () => {
    expect(nameWithGlyph('x²', 'squared')).toBe('x² squared');
    expect(nameWithGlyph('123', 'numbers')).toBe('123 numbers');
  });
});
