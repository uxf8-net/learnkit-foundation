// Is an answer right? Each exercise says what kind of answer it wants, and `check` applies that rule. There
// is no single "is this right?": `3/6` is the right value for a lowest-terms question and still not the
// right answer, and the verdict says which of the two it is.
//
// The kinds of answer (`AnswerSpec`, in answer.ts): a number, the solution of an equation, an expression, all the
// solutions of an equation, a point, an interval, a limit, a quantity with a unit, a comparison. The ones with more
// than a number are in check-shapes.ts, the judgement of one number in check-number.ts.

import {
  type AnswerSpec,
  type CheckOptions,
  type ExpressionForm,
  fail,
  parseAnswer,
  strip,
  toValue,
  type Verdict,
} from './answer.ts';
import type { MathNode } from './ast.ts';
import { checkNumber, judgeValue, readDecimalComma } from './check-number.ts';
import {
  checkComparison,
  checkInterval,
  checkLimit,
  checkQuantity,
  checkSolutions,
  checkTuple,
} from './check-shapes.ts';
import { parsePeriodic } from './decimal.ts';
import { equivalent, equivalentUpToConstant, variablesOf } from './equivalent.ts';
import { isCollected, isExpanded, isFactored, isVertexForm } from './form.ts';
import { parse } from './parser.ts';

export type {
  AnswerSpec,
  CheckOptions,
  ExpressionForm,
  Num,
  NumberForm,
  Reason,
  Verdict,
} from './answer.ts';

const EXPRESSION_FORMS: Readonly<Record<ExpressionForm, (tree: MathNode) => boolean>> = {
  any: () => true,
  expanded: isExpanded,
  factored: isFactored,
  standard: (tree) => isExpanded(tree) && isCollected(tree),
  vertex: isVertexForm,
};

function checkExpression(
  tree: MathNode,
  spec: Extract<AnswerSpec, { kind: 'expression' }>,
): Verdict {
  if (spec.variables) {
    const allowed = new Set(spec.variables);
    if (spec.upToConstant) allowed.add(spec.constant ?? 'C');
    if (variablesOf(tree).some((name) => !allowed.has(name))) {
      return fail('wrong-value', 'another letter');
    }
  }
  const want = parse(spec.value);
  const outcome = spec.upToConstant
    ? equivalentUpToConstant(
        tree,
        want,
        spec.constant === undefined ? {} : { constant: spec.constant },
      )
    : equivalent(tree, want);
  if (outcome.verdict === 'different') return fail('wrong-value');
  if (outcome.verdict === 'cannot-decide') {
    return outcome.why === 'unsupported'
      ? fail('unsupported', outcome.what)
      : fail('cannot-decide', 'too few points where both are defined');
  }
  if (!EXPRESSION_FORMS[spec.form ?? 'any'](tree)) return fail('wrong-form');
  return { ok: true };
}

/** The answer to `number`, or the number after `x =` for `equation-solution`, as a verdict. */
function checkNumberAnswer(
  source: string,
  spec: Extract<AnswerSpec, { kind: 'number' | 'equation-solution' }>,
  options: CheckOptions,
): Verdict {
  const rules = { form: spec.form, decimals: spec.decimals, tolerance: spec.tolerance };
  let text = source;
  let readAs: string | undefined;
  if (spec.kind === 'number') {
    text = readDecimalComma(source, options.locale);
    if (text !== source) readAs = text;
    const periodic = spec.form === 'periodic' ? parsePeriodic(text) : undefined;
    if (periodic) {
      const verdict = judgeValue(undefined, periodic, toValue(spec.value), rules);
      return verdict.ok && readAs !== undefined ? { ok: true, readAs } : verdict;
    }
  }

  const parsed = parseAnswer(text);
  if ('verdict' in parsed) return parsed.verdict;
  let right = parsed.tree;
  if (spec.kind === 'equation-solution' && right.type === 'relation') {
    const left = strip(right.left);
    if (right.op !== '=' || left.type !== 'variable' || left.name !== spec.variable) {
      return fail('wrong-form');
    }
    right = right.right;
  }
  const verdict = checkNumber(right, toValue(spec.value), rules);
  return verdict.ok && readAs !== undefined ? { ok: true, readAs } : verdict;
}

/** Checks the text of an answer against what the exercise asks for. */
export function check(text: string, spec: AnswerSpec, options: CheckOptions = {}): Verdict {
  const source = text.trim();
  if (source === '') return fail('empty');

  switch (spec.kind) {
    case 'number':
    case 'equation-solution':
      return checkNumberAnswer(source, spec, options);
    case 'expression': {
      const parsed = parseAnswer(source);
      return 'verdict' in parsed ? parsed.verdict : checkExpression(parsed.tree, spec);
    }
    case 'solutions':
      return checkSolutions(source, spec);
    case 'tuple':
      return checkTuple(source, spec);
    case 'interval':
      return checkInterval(source, spec);
    case 'limit':
      return checkLimit(source, spec, options);
    case 'quantity':
      return checkQuantity(source, spec, options);
    case 'comparison':
      return checkComparison(source, spec);
  }
}
