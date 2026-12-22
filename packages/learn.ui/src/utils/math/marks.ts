// Helpers for the `mark` nodes of a syntax tree (see ast.ts).

import type { MathNode } from './ast';

const isNode = (value: unknown): value is MathNode =>
  typeof value === 'object' && value !== null && 'type' in value;

/**
 * The same tree without its marks. A mark draws and reads like its content, so the speech
 * heuristics, which look at what kind of node they are next to, run on this tree and can't be
 * thrown off by a mark. A mark whose content is a list or a product, inside the list or product
 * it stands in, is spliced into it: `f(@m(x, y))` has two arguments, as `f(x, y)` does.
 */
export function stripMarks(node: MathNode): MathNode {
  if (node.type === 'mark') return stripMarks(node.content);
  const copy: Record<string, unknown> = { ...node };
  for (const [key, value] of Object.entries(node)) {
    if (isNode(value)) copy[key] = stripMarks(value);
    else if (Array.isArray(value)) copy[key] = stripAll(value, key);
  }
  return copy as unknown as MathNode;
}

function stripAll(values: unknown[], key: string): unknown[] {
  // The splice rules need a list of nodes; a matrix's rows are lists of lists and are not spliced.
  return values.flatMap((value) => {
    if (Array.isArray(value)) return [stripAll(value, '')];
    if (!isNode(value)) return [value];
    const stripped = stripMarks(value);
    if (key === 'factors' && stripped.type === 'product') return stripped.factors;
    if ((key === 'items' || key === 'args') && stripped.type === 'list') return stripped.items;
    return [stripped];
  });
}
