// Renders a syntax tree (see ast.ts) as MathML Core, which every current browser draws natively.
//
// Each node renders to exactly one element, so a parent can drop its children into `mfrac`,
// `msup` and the like without wrapping them. Composite nodes become an `mrow`.
//
// Some details of MathML shape the markup:
//
// - An operator's role comes from where it sits in its `mrow`: first is prefix, last is postfix,
//   anything else infix. Brackets only stretch and get the right spacing as the first and last
//   child of their own row, so they always go through `fenced()`.
// - A mark (`@id(...)`) is one extra `mrow` with `class="mark"` and `data-mark`. It is an operand and
//   the grammar gives it a complete sub-expression, so no operator ends up at the edge of a row it
//   did not stand at before, and the layout is that of the unmarked formula (checked in Chromium,
//   Firefox and WebKit with the widths of the rendered formulas). The operators therefore need no
//   explicit `form`, which the prototype showed would be needed for a mark around `+ b`.
// - Invisible operators carry the meaning that isn't drawn: U+2062 between factors of a product,
//   U+2061 between a function and its argument. Screen readers use them; nothing is painted.

import {
  type BigOpNode,
  type BinaryNode,
  GREEK_LETTERS,
  type MathNode,
  type PostfixNode,
  type RelationNode,
} from '@uxf8/learn.expr';

export interface MathMLOptions {
  /** `block` is for an equation on its own line (larger fractions and sum limits above and below). */
  display?: 'inline' | 'block';
}

const INVISIBLE_TIMES = '⁢';
const APPLY_FUNCTION = '⁡';
/** A thin space, 3/18 em: between an integral sign and its integrand, and before the `d`. */
const THIN_SPACE = '0.1667em';

/** How an operator the parser calls one thing is drawn. The rest are drawn as they are. */
const GLYPHS: Readonly<Record<string, string>> = {
  '-': '−',
  '·': '⋅',
  ':=': '≔',
};

const BIGOP_GLYPHS: Readonly<Record<BigOpNode['op'], string>> = {
  sum: '∑',
  prod: '∏',
  int: '∫',
};

const ADDITIVE: ReadonlySet<string> = new Set(['+', '-', '±', '∓']);

const escapeText = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const attributes = (attrs: Readonly<Record<string, string>>): string =>
  Object.entries(attrs)
    .map(([name, value]) => ` ${name}="${escapeText(value).replace(/"/g, '&quot;')}"`)
    .join('');

const el = (name: string, content: string, attrs: Readonly<Record<string, string>> = {}): string =>
  `<${name}${attributes(attrs)}>${content}</${name}>`;

const mo = (text: string, attrs: Readonly<Record<string, string>> = {}): string =>
  el('mo', escapeText(text), attrs);

const mrow = (...parts: string[]): string => el('mrow', parts.join(''));

/** Brackets around `inner`, as a row of their own so they stretch to fit it. */
const fenced = (open: string, inner: string, close: string): string =>
  mrow(mo(open), inner, mo(close));

const space = (width: string): string => el('mspace', '', { width });

const sameClass = (a: string, b: string): boolean => ADDITIVE.has(a) === ADDITIVE.has(b);

/** Comma separated items as one element. */
function items(nodes: MathNode[]): string {
  const [only] = nodes;
  if (nodes.length === 1 && only) return render(only);
  return el('mrow', nodes.map(render).join(mo(',')));
}

/** `a + b - c`, `a < b < c`: a left-leaning chain drawn flat rather than as nested rows. */
function chain(node: BinaryNode | RelationNode): string {
  const spine: Array<typeof node> = [];
  let current: MathNode = node;
  while (
    current.type === node.type &&
    (current.type === 'relation' || (node.type === 'binary' && sameClass(current.op, node.op)))
  ) {
    spine.push(current as typeof node);
    current = current.left;
  }
  const parts = [render(current)];
  for (const link of spine.reverse()) {
    parts.push(operator(link.op), render(link.right));
  }
  return mrow(...parts);
}

function operator(op: string): string {
  // "mod" is a word, so the dictionary has no spacing for it.
  if (op === 'mod') return mo('mod', { lspace: '0.2778em', rspace: '0.2778em' });
  return mo(GLYPHS[op] ?? op);
}

function postfix(node: PostfixNode): string {
  const operand = render(node.operand);
  switch (node.op) {
    case "'": {
      // f' is f with a prime in the superscript; f_1' keeps its subscript beneath it.
      const prime = mo('′');
      if (node.operand.type === 'script' && !node.operand.sup) {
        return el(
          'msubsup',
          render(node.operand.base) + render(node.operand.sub as MathNode) + prime,
        );
      }
      return el('msup', operand + prime);
    }
    case '%':
      // Set off from the number by a thin space, as DIN 5008 asks.
      return mrow(operand, mo('%', { lspace: THIN_SPACE, rspace: '0' }));
    default:
      return mrow(operand, mo(node.op, { lspace: '0', rspace: '0' }));
  }
}

function bigOperator(node: BigOpNode): string {
  const sign = mo(BIGOP_GLYPHS[node.op]);
  const { lower, upper } = node;
  let head = sign;
  if (node.op === 'int') {
    // Limits of an integral sit to the side, not above and below.
    if (lower && upper) head = el('msubsup', sign + render(lower) + render(upper));
    else if (lower) head = el('msub', sign + render(lower));
    else if (upper) head = el('msup', sign + render(upper));
  } else if (lower && upper) {
    head = el('munderover', sign + render(lower) + render(upper));
  } else if (lower) {
    head = el('munder', sign + render(lower));
  } else if (upper) {
    head = el('mover', sign + render(upper));
  }

  const parts = [head];
  if (node.body) {
    if (node.op === 'int') parts.push(space(THIN_SPACE));
    parts.push(render(node.body));
  }
  if (node.differential) {
    parts.push(
      space(THIN_SPACE),
      el('mi', 'd', { mathvariant: 'normal' }),
      render(node.differential),
    );
  }
  return mrow(...parts);
}

function render(node: MathNode): string {
  switch (node.type) {
    case 'number':
      return el('mn', escapeText(node.value));
    case 'variable':
      return el('mi', escapeText(node.name));
    case 'greek':
      return el('mi', GREEK_LETTERS[node.name] ?? node.name);
    case 'constant':
      return el('mi', '∞');
    case 'unary':
      return mrow(operator(node.op), render(node.operand));
    case 'binary':
    case 'relation':
      return chain(node);
    case 'product':
      return el('mrow', node.factors.map(render).join(mo(INVISIBLE_TIMES)));
    case 'fraction':
      return el('mfrac', render(node.numerator) + render(node.denominator));
    case 'script': {
      const base = render(node.base);
      if (node.sub && node.sup) return el('msubsup', base + render(node.sub) + render(node.sup));
      if (node.sub) return el('msub', base + render(node.sub));
      return el('msup', base + render(node.sup as MathNode));
    }
    case 'sqrt':
      return node.index
        ? el('mroot', render(node.radicand) + render(node.index))
        : el('msqrt', render(node.radicand));
    case 'abs':
      return fenced('|', render(node.operand), '|');
    case 'group':
      return fenced(node.open, render(node.content), node.close);
    case 'list':
      return items(node.items);
    case 'call':
      return mrow(
        render(node.callee),
        mo(APPLY_FUNCTION, { lspace: '0', rspace: '0' }),
        fenced('(', items(node.args), ')'),
      );
    case 'function': {
      const name = el('mi', escapeText(node.name));
      let head = name;
      if (node.sub && node.sup) {
        head = el('msubsup', name + render(node.sub) + render(node.sup));
      } else if (node.sub) {
        head = el('msub', name + render(node.sub));
      } else if (node.sup) {
        head = el('msup', name + render(node.sup));
      }
      if (node.args.length === 0) return head;
      const apply = mo(APPLY_FUNCTION, {
        lspace: '0',
        rspace: node.parenthesized ? '0' : THIN_SPACE,
      });
      const args = node.parenthesized ? fenced('(', items(node.args), ')') : items(node.args);
      return mrow(head, apply, args);
    }
    case 'postfix':
      return postfix(node);
    case 'bigop':
      return bigOperator(node);
    case 'limit': {
      // `movablelimits` puts the condition beneath in display math and beside in running text.
      const lim = mo('lim', { movablelimits: 'true', lspace: '0', rspace: THIN_SPACE });
      const head = node.under ? el('munder', lim + render(node.under)) : el('mi', 'lim');
      return node.body ? mrow(head, render(node.body)) : head;
    }
    case 'binom':
      return fenced(
        '(',
        el('mfrac', render(node.top) + render(node.bottom), { linethickness: '0' }),
        ')',
      );
    case 'vector':
      return el('mover', render(node.operand) + mo('→', { stretchy: 'true' }), { accent: 'true' });
    case 'mark':
      // One wrapper row. It adds no brackets and no space: see the header on operator forms.
      return el('mrow', render(node.content), { class: 'mark', 'data-mark': node.id });
    case 'matrix': {
      const rows = node.rows
        .map((row) => el('mtr', row.map((cell) => el('mtd', render(cell))).join('')))
        .join('');
      return fenced(node.brackets, el('mtable', rows), node.brackets === '(' ? ')' : ']');
    }
  }
}

/** The whole `<math>` element for `node`. */
export function toMathML(node: MathNode, options: MathMLOptions = {}): string {
  return el('math', render(node), {
    xmlns: 'http://www.w3.org/1998/Math/MathML',
    display: options.display ?? 'inline',
  });
}
