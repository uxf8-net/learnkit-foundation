// The words `toSpeech` says, per language. The engine (to-speech.ts) holds the rules for what to say
// and when; everything that differs between languages lives in this folder.
//
// To add a language: add its code to `MathLocale` in types.ts, write a file like en.ts, and
// register it below. The lexicon spec checks that nothing is missing.

import { de } from './de';
import { en } from './en';
import type { Lexicon, MathLocale } from './types';

export type { EndCues, Lexicon, MathLocale } from './types';

export const MATH_LOCALES: readonly MathLocale[] = ['en', 'de'];

export const LEXICONS: Readonly<Record<MathLocale, Lexicon>> = { en, de };
