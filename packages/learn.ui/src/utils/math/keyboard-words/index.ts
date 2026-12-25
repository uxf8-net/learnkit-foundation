// What the keys, pages and messages of the math keyboard are called, per language.

import type { MathLocale } from '../locale';
import { de } from './de';
import { en } from './en';
import type { KeyboardWords } from './types';

export type { KeyboardWords, KeyPageId, KeyWord } from './types';

export const KEYBOARD_WORDS: Readonly<Record<MathLocale, KeyboardWords>> = { en, de };
