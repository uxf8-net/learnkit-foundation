// Public API of @uxf8/learn.expr: the plain-text formula syntax of `lk-math`, as a library without a DOM.
//
//   parse('x^2 + 1')            a syntax tree (see ast.ts), or a `MathSyntaxError` with a position
//   toSpeech(parse('x^2'), 'en') the spoken form
//   tokenize(text)               the tokens, for editors and keyboards
//   evaluate(tree, env)          the value of a formula, exact where possible
//   equivalent(a, b)             whether two formulas are the same function of their letters
//   check(text, spec, options)   whether an answer is right, and if not, why: a number, several solutions, a point,
//                                an interval, a limit, a quantity with a unit, an expression in a given form

export type * from './ast.ts';
export type {
  AnswerSpec,
  CheckOptions,
  ExpressionForm,
  Num,
  NumberForm,
  Reason,
  Verdict,
} from './check.ts';
export { check } from './check.ts';
export { decimalPlaces, parsePeriodic, roundTo } from './decimal.ts';
export type { Equivalence, EquivalenceOptions } from './equivalent.ts';
export { equivalent, equivalentUpToConstant, samplePoints, variablesOf } from './equivalent.ts';
export { MathSyntaxError } from './errors.ts';
export type { Environment, EvalResult } from './evaluate.ts';
export { evaluate } from './evaluate.ts';
export {
  isCollected,
  isDecimal,
  isExpanded,
  isFactored,
  isInteger,
  isLowestTerms,
  isPrimeFactorisation,
  isReducible,
  isVertexForm,
} from './form.ts';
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
export type { Dimension, Unit } from './units.ts';
export { parseUnit, sameDimension, splitQuantity } from './units.ts';
export type { Float, Rational, Value } from './value.ts';
export {
  add,
  divide,
  float,
  formatValue,
  fromDecimal,
  multiply,
  negate,
  ratio,
  same,
  subtract,
  toNumber,
} from './value.ts';
