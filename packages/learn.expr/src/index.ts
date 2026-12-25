// Public API of @uxf8/learn.expr: the plain-text formula syntax of `lk-math`, as a library without a DOM.
//
//   parse('x^2 + 1')            a syntax tree (see ast.ts), or a `MathSyntaxError` with a position
//   toSpeech(parse('x^2'), 'en') the spoken form
//   tokenize(text)               the tokens, for editors and keyboards

export type * from './ast.ts';
export { MathSyntaxError } from './errors.ts';
export type {
  EndCues,
  Lexicon,
  MathLocale,
} from './locales/index.ts';
export { LEXICONS, MATH_LOCALES, resolveMathLocale } from './locales/index.ts';
export type { Highlights, MarkTone } from './marks.ts';
export { collectMarks, MARK_TONES, parseHighlights, stripMarks } from './marks.ts';
export { parse } from './parser.ts';
export { toSpeech } from './to-speech.ts';
export type { Token, TokenType } from './tokenizer.ts';
export { COMMANDS, FUNCTIONS, GREEK_LETTERS, tokenize } from './tokenizer.ts';
