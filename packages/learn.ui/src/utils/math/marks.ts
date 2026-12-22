// Helpers for the `mark` nodes of a syntax tree (see ast.ts).

import type { MarkNode, MathNode } from './ast';

const NONE: ReadonlySet<string> = new Set();

const isNode = (value: unknown): value is MathNode =>
  typeof value === 'object' && value !== null && 'type' in value;

/**
 * The same tree without its marks. A mark draws and reads like its content, so the speech
 * heuristics, which look at what kind of node they are next to, run on this tree and can't be
 * thrown off by a mark. A mark whose content is a list or a product, inside the list or product
 * it stands in, is spliced into it: `f(@m(x, y))` has two arguments, as `f(x, y)` does.
 *
 * The marks whose ids are in `keep` stay, with their content stripped in turn.
 */
export function stripMarks(node: MathNode, keep: ReadonlySet<string> = NONE): MathNode {
  if (node.type === 'mark' && !keep.has(node.id)) return stripMarks(node.content, keep);
  const copy: Record<string, unknown> = { ...node };
  for (const [key, value] of Object.entries(node)) {
    if (isNode(value)) copy[key] = stripMarks(value, keep);
    else if (Array.isArray(value)) copy[key] = stripAll(value, key, keep);
  }
  return copy as unknown as MathNode;
}

function stripAll(values: unknown[], key: string, keep: ReadonlySet<string>): unknown[] {
  // The splice rules need a list of nodes; a matrix's rows are lists of lists and are not spliced.
  return values.flatMap((value) => {
    if (Array.isArray(value)) return [stripAll(value, '', keep)];
    if (!isNode(value)) return [value];
    const stripped = stripMarks(value, keep);
    if (key === 'factors' && stripped.type === 'product') return stripped.factors;
    if ((key === 'items' || key === 'args') && stripped.type === 'list') return stripped.items;
    return [stripped];
  });
}

/** The colors a highlight can have: the status roles of the theme, the accent, and a quiet one. */
export const MARK_TONES = ['accent', 'success', 'warning', 'error', 'info', 'muted'] as const;
export type MarkTone = (typeof MARK_TONES)[number];

/** Every mark in the tree, outer before inner, in the order they are written: the order they are drawn. */
export function collectMarks(node: MathNode): MarkNode[] {
  const found: MarkNode[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
    } else if (isNode(value)) {
      if (value.type === 'mark') found.push(value);
      for (const child of Object.values(value)) walk(child);
    }
  };
  walk(node);
  return found;
}

export interface Highlights {
  /** Id to tone. */
  tones: ReadonlyMap<string, MarkTone>;
  /** Entries that were not understood, as written, for a warning. */
  rejected: string[];
}

/**
 * Reads the `highlight` value: a string of entries separated by spaces or commas, or an array of
 * entries. An entry is an id, or `id:tone`; a repeated id keeps the last tone.
 */
export function parseHighlights(value: string | readonly string[] | undefined): Highlights {
  const entries = (typeof value === 'string' ? [value] : [...(value ?? [])]).flatMap((text) =>
    text.split(/[\s,]+/).filter(Boolean),
  );
  const tones = new Map<string, MarkTone>();
  const rejected: string[] = [];
  for (const entry of entries) {
    const [id = '', tone = 'accent', ...rest] = entry.split(':');
    if (!/^[A-Za-z](?:[\w-]*[A-Za-z0-9])?$/.test(id) || rest.length > 0) rejected.push(entry);
    else if (!(MARK_TONES as readonly string[]).includes(tone)) rejected.push(entry);
    else tones.set(id, tone as MarkTone);
  }
  return { tones, rejected };
}

/** What `lk-mark-activate` carries. */
export interface MarkActivateDetail {
  /** The id of the mark, as in `@id(...)`. */
  id: string;
  /** The content of the mark as written: `b^2 - 4ac`. */
  source: string;
  /** The content of the mark in words, in the language of the formula: "b squared minus 4 a c". */
  spoken: string;
  /** `pointer` for a click on the formula, `keyboard` for a button of the list of parts (keyboard, switch or screen reader). */
  origin: 'pointer' | 'keyboard';
}
