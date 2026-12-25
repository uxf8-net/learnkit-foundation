// The syntax tree the parser produces and the renderers (MathML, speech) walk.
//
// The tree records what the author wrote, not what it evaluates to: brackets stay as `group`
// nodes, `2x` stays a `product`, `1/2` stays a `fraction`. Renderers decide how to show them.

/** `12`, `0.5`. Kept as text so `1.50` renders as typed. */
export interface NumberNode {
  type: 'number';
  value: string;
}

/** A single letter: `x`, `A`, `ω`. */
export interface VariableNode {
  type: 'variable';
  name: string;
}

/** A greek letter by name (`alpha`, `Omega`); see `GREEK_LETTERS` for the glyphs. */
export interface GreekNode {
  type: 'greek';
  name: string;
}

export interface ConstantNode {
  type: 'constant';
  name: 'inf';
}

export type SignOperator = '+' | '-' | '±' | '∓';

/** A sign in front of a term: `-x`, `+-2`. */
export interface UnaryNode {
  type: 'unary';
  op: SignOperator;
  operand: MathNode;
}

export type BinaryOperator = SignOperator | '·' | '×' | '÷' | 'mod';

/** `a + b`, `a · b`. A chain `a + b + c` nests to the left. */
export interface BinaryNode {
  type: 'binary';
  op: BinaryOperator;
  left: MathNode;
  right: MathNode;
}

export type RelationOperator = '=' | '≠' | '≤' | '≥' | '<' | '>' | '≈' | '→' | '⇒' | '⇔' | ':=';

/** `a = b`, `x → 0`. A chain `a < b < c` nests to the left. */
export interface RelationNode {
  type: 'relation';
  op: RelationOperator;
  left: MathNode;
  right: MathNode;
}

/** Implicit multiplication, flattened: `2ab` has the factors 2, a and b. */
export interface ProductNode {
  type: 'product';
  factors: MathNode[];
}

export interface FractionNode {
  type: 'fraction';
  numerator: MathNode;
  denominator: MathNode;
}

/** A base with a subscript, a superscript, or both: `x^2`, `a_n`, `x_i^2`. */
export interface ScriptNode {
  type: 'script';
  base: MathNode;
  sub?: MathNode;
  sup?: MathNode;
}

/** `sqrt(x)`, or with an `index`, `root(3, x)`. */
export interface SqrtNode {
  type: 'sqrt';
  radicand: MathNode;
  index?: MathNode;
}

/** `|x|` or `abs(x)`. */
export interface AbsNode {
  type: 'abs';
  operand: MathNode;
}

/** Brackets around `content`. Mixed pairs are allowed, for intervals like `[0, 1)`. */
export interface GroupNode {
  type: 'group';
  open: '(' | '[' | '{';
  close: ')' | ']' | '}';
  content: MathNode;
}

/** Comma separated items inside a group, a call or at the top level: `a, b`. */
export interface ListNode {
  type: 'list';
  items: MathNode[];
}

/**
 * A letter directly followed by `(`, as in `f(x)` or `f'(x, y)`.
 *
 * That's purely syntactic: `x(x+1)` is a call too, though it's meant as a product. It renders the
 * same either way; the node exists so that a fraction's numerator `f(x)/2` keeps its brackets.
 * The spoken form decides whether to say "f of x" or "x times".
 */
export interface CallNode {
  type: 'call';
  /** A variable or greek letter, possibly with a subscript or primes. */
  callee: MathNode;
  args: MathNode[];
}

/** A named function, set upright: `sin x`, `sin(x)`, `log_2(x)`, `sin^2(x)`, `max(a, b)`. */
export interface FunctionNode {
  type: 'function';
  name: string;
  sub?: MathNode;
  sup?: MathNode;
  /** Empty for a bare name, one for `sin x`, any number inside brackets. */
  args: MathNode[];
  /** Whether the author wrote the arguments in brackets. */
  parenthesized: boolean;
}

/** `n!`, `f'`, `90°`, `5%`. */
export interface PostfixNode {
  type: 'postfix';
  op: '!' | "'" | '°' | '%';
  operand: MathNode;
}

/** A sum, a product or an integral, with optional limits and body. */
export interface BigOpNode {
  type: 'bigop';
  op: 'sum' | 'prod' | 'int';
  lower?: MathNode;
  upper?: MathNode;
  body?: MathNode;
  /** The variable of integration in `dx`. Only for `int`. */
  differential?: MathNode;
}

/** `lim(x -> 0) sin(x)/x`. */
export interface LimitNode {
  type: 'limit';
  under?: MathNode;
  body?: MathNode;
}

export interface BinomNode {
  type: 'binom';
  top: MathNode;
  bottom: MathNode;
}

/** `vec(v)`, drawn with an arrow. */
export interface VectorNode {
  type: 'vector';
  operand: MathNode;
}

export interface MatrixNode {
  type: 'matrix';
  brackets: '(' | '[';
  /** Rows of cells; every row has the same length. */
  rows: MathNode[][];
}

/**
 * `@disc(b^2 - 4ac)`: a part of the formula with a name, so that it can be highlighted and clicked.
 *
 * A mark draws and reads exactly as its content does and adds no brackets; write them inside
 * (`@m((a + b))`) to show them. It is an operand, like a group.
 */
export interface MarkNode {
  type: 'mark';
  id: string;
  content: MathNode;
  /** The content as written, without the surrounding whitespace: `b^2 - 4ac`. */
  source: string;
}

export type MathNode =
  | NumberNode
  | VariableNode
  | GreekNode
  | ConstantNode
  | UnaryNode
  | BinaryNode
  | RelationNode
  | ProductNode
  | FractionNode
  | ScriptNode
  | SqrtNode
  | AbsNode
  | GroupNode
  | ListNode
  | CallNode
  | FunctionNode
  | PostfixNode
  | BigOpNode
  | LimitNode
  | BinomNode
  | VectorNode
  | MatrixNode
  | MarkNode;
