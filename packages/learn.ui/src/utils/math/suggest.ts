// The smart row of the math keyboard: a few keys that fit what comes next, worked out from the text
// before the caret. Plain rules in one table, so they can be tuned without touching the engine.

import { tokenize } from '@uxf8/learn.expr';

const MAX = 5;

type Context = 'start' | 'number' | 'variable' | 'close' | 'power' | 'operator';

function contextOf(before: string): { context: Context; depth: number } {
  let list: { type: string; value: string }[];
  try {
    list = tokenize(before).filter((t) => t.type !== 'eof');
  } catch {
    // Something the tokenizer doesn't read (`2.`): go by the last character.
    const last = before.trimEnd().slice(-1);
    return { context: /\d|\./.test(last) ? 'number' : 'start', depth: 0 };
  }
  const depth = list.reduce((n, t) => n + (t.type === 'open' ? 1 : t.type === 'close' ? -1 : 0), 0);
  const last = list[list.length - 1];
  if (!last || before.endsWith(' ')) return { context: last ? 'operator' : 'start', depth };
  switch (last.type) {
    case 'number':
      return { context: 'number', depth };
    case 'variable':
    case 'greek':
    case 'constant':
      return { context: 'variable', depth };
    case 'close':
    case 'postfix':
      return { context: 'close', depth };
    case 'operator':
      return { context: last.value === '^' || last.value === '_' ? 'power' : 'operator', depth };
    default:
      return { context: 'operator', depth };
  }
}

const AFTER: Readonly<Record<Context, readonly string[]>> = {
  start: ['parens', 'sqrt', 'letter-x', 'minus', 'fraction'],
  number: ['letter-x', 'fraction', 'power2', 'plus', 'times'],
  variable: ['power2', 'subscript', 'parens', 'equals', 'plus'],
  close: ['power2', 'fraction', 'times', 'equals', 'plus'],
  power: ['digit-2', 'letter-n', 'parens', 'minus'],
  operator: ['parens', 'sqrt', 'letter-x', 'minus', 'fraction'],
};

/**
 * Key ids that fit the caret's place in `value`, at most five, best first. Where a bracket is open and
 * something has just been written, the closing bracket comes first. `available` limits the answer to the
 * keys of the current layout.
 */
export function suggest(value: string, caret: number, available?: ReadonlySet<string>): string[] {
  const { context, depth } = contextOf(value.slice(0, caret));
  const closing =
    depth > 0 && (context === 'number' || context === 'variable' || context === 'close');
  const ids = [...(closing ? ['close-paren'] : []), ...AFTER[context]];
  return ids.filter((id) => available === undefined || available.has(id)).slice(0, MAX);
}
