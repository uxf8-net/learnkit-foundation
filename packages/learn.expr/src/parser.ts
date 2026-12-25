// Parses a normalized math string into a syntax tree (see ast.ts).
//
// A recursive descent parser, loosest binding first:
//
//   list         relation (',' relation)*
//   relation     additive (RELATION additive)*                   a = b, x -> 0
//   additive     signed(multiplicative) (('+'|'-'|'+-'|'-+') signed(multiplicative))*
//   multiplic.   signed(implicit) (('·'|'×'|'÷'|'mod'|' / ') signed(implicit))*
//   implicit     quotient quotient*                              2 pi r, 1/2 m v^2
//   quotient     cluster ('/' cluster)*                          a/b, 3x/2
//   cluster      factor factor*   (no space between them)        2ab, 3(x+1), n(n+1)
//   factor       primary (('^'|'_') script | POSTFIX | call)*    x^2, a_n, n!, f(x)
//   primary      number, letter, group, |x|, function, command, mark   @disc(b^2 - 4ac)
//
// Two rules decide most of what authors will wonder about:
//
// - `^` and `_` bind to the next atom only: `0.5x^2` is 0.5·x², and `x^2y` is x²·y. A bracketed
//   script is unwrapped: `x^(n+1)`. A sign is allowed: `x^-1`.
// - Spaces group, like they do on paper. A `/` without spaces divides the factors written together
//   on each side: `3x/2` and `n(n+1)(2n+1)/6` are fully stacked, `-b/2a` is -b over 2a. Factors
//   separated by a space are separate: `1/2 m v^2` is (1/2)·m·v². A `/` with a space on both
//   sides divides everything written next to each other: `Delta s / Delta t` is Δs over Δt.
//   Brackets work in all of them: `(a+b)/c`, where the round brackets around an operand are dropped.
//
// Anything it can't read throws a MathSyntaxError naming the position.

import type {
  BigOpNode,
  BinaryNode,
  CallNode,
  FunctionNode,
  GroupNode,
  MarkNode,
  MathNode,
  RelationNode,
  ScriptNode,
  SignOperator,
} from './ast.ts';
import { MathSyntaxError } from './errors.ts';
import { type Token, tokenize } from './tokenizer.ts';

const SIGNS: ReadonlySet<string> = new Set(['+', '-', '±', '∓']);
const MULTIPLICATIVE: ReadonlySet<string> = new Set(['·', '×', '÷', 'mod']);
const NUMERIC_START: ReadonlySet<string> = new Set([
  'number',
  'variable',
  'greek',
  'constant',
  'function',
  'command',
  'mark',
  'open',
]);

class Parser {
  private readonly tokens: Token[];
  private readonly input: string;
  private pos = 0;

  /** Inside `|...|`, where a `|` closes the bars instead of opening a new pair. */
  private inBars = false;
  /** Inside the body of an integral, where `dx` ends the body. */
  private differentialMode = false;
  private differential: MathNode | undefined;

  constructor(tokens: Token[], input: string) {
    this.tokens = tokens;
    this.input = input;
  }

  // ── Token helpers ──────────────────────────────────────────────────────────────────────────

  private peek(offset = 0): Token {
    const index = Math.min(this.pos + offset, this.tokens.length - 1);
    return this.tokens[index] as Token;
  }

  private next(): Token {
    const token = this.peek();
    if (token.type !== 'eof') this.pos += 1;
    return token;
  }

  /** Where the previous token ended, to tell `f(x)` from `f (x)`. */
  private previousEnd(): number {
    return this.tokens[this.pos - 1]?.end ?? -1;
  }

  private isOperator(token: Token, values: ReadonlySet<string> | string): boolean {
    if (token.type !== 'operator') return false;
    return typeof values === 'string' ? token.value === values : values.has(token.value);
  }

  /** A `/` with a space on both sides, which divides whole runs of factors; see the header. */
  private isSpacedSlash(token: Token): boolean {
    return (
      this.isOperator(token, '/') &&
      token.start > this.previousEnd() &&
      this.peek(1).start > token.end
    );
  }

  private fail(token: Token, expected?: string): never {
    if (token.type === 'eof') {
      throw new MathSyntaxError(
        expected
          ? `Missing "${expected}" at the end of the expression`
          : 'Unexpected end of expression',
        token.start,
      );
    }
    const found = this.input.slice(token.start, token.end);
    throw new MathSyntaxError(
      expected
        ? `Expected "${expected}" but found "${found}" at position ${token.start}`
        : `Unexpected "${found}" at position ${token.start}`,
      token.start,
    );
  }

  private expectClose(allowed: string[]): Token {
    const token = this.peek();
    if (token.type !== 'close' || !allowed.includes(token.value)) {
      this.fail(token, allowed[0]);
    }
    return this.next();
  }

  /**
   * Runs `parse` for the inside of a delimited part, where the surrounding context doesn't apply:
   * a `dx` inside brackets doesn't end the integral outside, and a `|` there doesn't close its bars.
   */
  private isolate<T>(parse: () => T, bars = false): T {
    const saved = [this.inBars, this.differentialMode, this.differential] as const;
    this.inBars = bars;
    this.differentialMode = false;
    this.differential = undefined;
    const result = parse();
    [this.inBars, this.differentialMode, this.differential] = saved;
    return result;
  }

  private canStartFactor(token: Token): boolean {
    return NUMERIC_START.has(token.type) || (token.type === 'bar' && !this.inBars);
  }

  private startsOperand(token: Token): boolean {
    return this.canStartFactor(token) || this.isOperator(token, SIGNS);
  }

  /** Consumes the `dx` that ends an integral's body, if that's what comes next. */
  private takeDifferential(): boolean {
    if (!this.differentialMode) return false;
    const d = this.peek();
    const variable = this.peek(1);
    if (d.type !== 'variable' || d.value !== 'd') return false;
    if (variable.type !== 'variable' && variable.type !== 'greek') return false;
    this.next();
    this.next();
    this.differential =
      variable.type === 'variable'
        ? { type: 'variable', name: variable.value }
        : { type: 'greek', name: variable.value };
    return true;
  }

  // ── Grammar ────────────────────────────────────────────────────────────────────────────────

  parseAll(): MathNode {
    const node = this.parseList();
    const token = this.peek();
    if (token.type !== 'eof') this.fail(token);
    return node;
  }

  private parseItems(): MathNode[] {
    const items = [this.parseRelation()];
    while (this.peek().type === 'comma') {
      this.next();
      items.push(this.parseRelation());
    }
    return items;
  }

  private static single(items: MathNode[]): MathNode {
    const [first] = items;
    return items.length === 1 && first ? first : { type: 'list', items };
  }

  private parseList(): MathNode {
    return Parser.single(this.parseItems());
  }

  private parseRelation(): MathNode {
    let left = this.parseAdditive();
    while (!this.differential && this.peek().type === 'relation') {
      const op = this.next().value as RelationNode['op'];
      left = { type: 'relation', op, left, right: this.parseAdditive() };
    }
    return left;
  }

  private parseAdditive(): MathNode {
    let left = this.parseSigned(() => this.parseMultiplicative());
    while (!this.differential && this.isOperator(this.peek(), SIGNS)) {
      const op = this.next().value as BinaryNode['op'];
      left = {
        type: 'binary',
        op,
        left,
        right: this.parseSigned(() => this.parseMultiplicative()),
      };
    }
    return left;
  }

  private parseMultiplicative(): MathNode {
    let left = this.parseImplicit();
    while (!this.differential) {
      const token = this.peek();
      if (this.isSpacedSlash(token)) {
        this.next();
        const right = this.parseSigned(() => this.parseImplicit());
        left = {
          type: 'fraction',
          numerator: Parser.unwrap(left),
          denominator: Parser.unwrap(right),
        };
      } else if (this.isOperator(token, MULTIPLICATIVE)) {
        this.next();
        const op = token.value as BinaryNode['op'];
        left = { type: 'binary', op, left, right: this.parseSigned(() => this.parseImplicit()) };
      } else {
        return left;
      }
    }
    return left;
  }

  /** An optional sign in front of what `parse` reads: `-x`, `+-2`. */
  private parseSigned(parse: () => MathNode): MathNode {
    const token = this.peek();
    if (this.isOperator(token, SIGNS)) {
      this.next();
      return {
        type: 'unary',
        op: token.value as SignOperator,
        operand: this.parseSigned(parse),
      };
    }
    return parse();
  }

  /** Clusters written next to each other, with spaces between: `2 pi r`, `1/2 m v^2`. */
  private parseImplicit(): MathNode {
    const factors: MathNode[] = [];
    const add = (node: MathNode) => {
      if (node.type === 'product') factors.push(...node.factors);
      else factors.push(node);
    };
    add(this.parseQuotient());
    while (!this.differential && this.canStartFactor(this.peek())) {
      if (this.takeDifferential()) break;
      // "2 3" is a typo for something, and rendering it as is would hide that.
      if (this.tokens[this.pos - 1]?.type === 'number' && this.peek().type === 'number') {
        throw new MathSyntaxError(
          `Missing operator between numbers at position ${this.peek().start}`,
          this.peek().start,
        );
      }
      add(this.parseQuotient());
    }
    const [only] = factors;
    return factors.length === 1 && only ? only : { type: 'product', factors };
  }

  /** Factors with no space between them: `3x`, `2(x+1)`, `n(n+1)(2n+1)`. */
  private parseCluster(): MathNode {
    const factors = [this.parseFactor()];
    while (
      !this.differential &&
      this.canStartFactor(this.peek()) &&
      this.peek().start === this.previousEnd()
    ) {
      if (this.takeDifferential()) break;
      factors.push(this.parseFactor());
    }
    const [only] = factors;
    return factors.length === 1 && only ? only : { type: 'product', factors };
  }

  private parseQuotient(): MathNode {
    let left = this.parseCluster();
    while (this.isOperator(this.peek(), '/') && !this.isSpacedSlash(this.peek())) {
      this.next();
      const right = this.parseCluster();
      left = {
        type: 'fraction',
        numerator: Parser.unwrap(left),
        denominator: Parser.unwrap(right),
      };
    }
    return left;
  }

  /** Drops the round brackets around a fraction's operand: `(a+b)/c` is a+b over c. */
  private static unwrap(node: MathNode): MathNode {
    if (node.type === 'group' && node.open === '(' && node.close === ')') {
      if (node.content.type !== 'list') return node.content;
    }
    return node;
  }

  /** An atom with its scripts, primes and, for a letter, a call: `x^2`, `a_n`, `n!`, `f'(x)`. */
  private parseFactor(): MathNode {
    let node = this.parsePrimary();
    // A letter can be called while it has no exponent: `f(x)`, `f_1(x)`, `f'(x)`, not `f^2(x)`.
    let callable = node.type === 'variable' || node.type === 'greek';

    for (;;) {
      const token = this.peek();

      if (this.isOperator(token, '^') || this.isOperator(token, '_')) {
        this.next();
        const slot = token.value === '^' ? 'sup' : 'sub';
        const script = this.parseScriptArg();
        if (node.type === 'script') {
          if (node[slot]) {
            throw new MathSyntaxError(
              `A ${slot === 'sup' ? 'superscript' : 'subscript'} can only be given once; use brackets, at position ${token.start}`,
              token.start,
            );
          }
          node[slot] = script;
        } else {
          node = { type: 'script', base: node, [slot]: script } as ScriptNode;
        }
        if (slot === 'sup') callable = false;
      } else if (token.type === 'postfix') {
        this.next();
        node = { type: 'postfix', op: token.value as '!' | "'" | '°' | '%', operand: node };
        if (token.value !== "'") callable = false;
      } else if (
        callable &&
        token.type === 'open' &&
        token.value === '(' &&
        token.start === this.previousEnd()
      ) {
        const call: CallNode = { type: 'call', callee: node, args: this.parseParenItems() };
        node = call;
        callable = false;
      } else {
        return node;
      }
    }
  }

  /** What follows `^` or `_`: one atom, optionally signed, or brackets which are dropped. */
  private parseScriptArg(): MathNode {
    const token = this.peek();
    if (this.isOperator(token, SIGNS)) {
      this.next();
      return { type: 'unary', op: token.value as SignOperator, operand: this.parseScriptAtom() };
    }
    return this.parseScriptAtom();
  }

  private parseScriptAtom(): MathNode {
    const token = this.peek();
    if (token.type === 'open' && token.value === '(') {
      return Parser.single(this.parseParenItems());
    }
    if (!this.canStartFactor(token)) this.fail(token);
    return this.parsePrimary();
  }

  /** `( a, b, c )`, strictly round, returning the items. */
  private parseParenItems(): MathNode[] {
    this.next();
    const items = this.isolate(() => this.parseItems());
    this.expectClose([')']);
    return items;
  }

  private parsePrimary(): MathNode {
    const token = this.peek();
    switch (token.type) {
      case 'number':
        this.next();
        return { type: 'number', value: token.value };
      case 'variable':
        this.next();
        return { type: 'variable', name: token.value };
      case 'greek':
        this.next();
        return { type: 'greek', name: token.value };
      case 'constant':
        this.next();
        return { type: 'constant', name: 'inf' };
      case 'open':
        return this.parseGroup();
      case 'bar':
        return this.parseBars();
      case 'function':
        return this.parseFunction();
      case 'command':
        return this.parseCommand();
      case 'mark':
        return this.parseMark();
      default:
        return this.fail(token);
    }
  }

  private parseGroup(): GroupNode {
    const open = this.next();
    const content = this.isolate(() => this.parseList());
    const close = this.expectClose(open.value === '{' ? ['}'] : [')', ']']);
    return {
      type: 'group',
      open: open.value as GroupNode['open'],
      close: close.value as GroupNode['close'],
      content,
    };
  }

  /** `@id(...)`: the bracket must follow the id directly, and the content can't be empty. */
  private parseMark(): MarkNode {
    const mark = this.next();
    const open = this.peek();
    if (open.type !== 'open' || open.value !== '(' || open.start !== mark.end) {
      throw new MathSyntaxError(
        `Expected "(" right after "@${mark.value}" at position ${mark.end}`,
        mark.end,
      );
    }
    this.next();
    const first = this.peek();
    if (first.type === 'close' && first.value === ')') {
      throw new MathSyntaxError(
        `The mark "@${mark.value}" is empty at position ${mark.start}`,
        mark.start,
      );
    }
    const content = this.isolate(() => this.parseList());
    const close = this.expectClose([')']);
    return {
      type: 'mark',
      id: mark.value,
      content,
      source: this.input.slice(open.end, close.start).trim(),
    };
  }

  private parseBars(): MathNode {
    this.next();
    const operand = this.isolate(() => this.parseAdditive(), true);
    const token = this.peek();
    if (token.type !== 'bar') this.fail(token, '|');
    this.next();
    return { type: 'abs', operand };
  }

  // ── Functions and commands ─────────────────────────────────────────────────────────────────

  private parseFunction(): MathNode {
    const name = this.next().value;
    if (name === 'lim') return this.parseLimit();

    const node: FunctionNode = { type: 'function', name, args: [], parenthesized: false };
    for (;;) {
      const token = this.peek();
      const isSup = this.isOperator(token, '^');
      if (!isSup && !this.isOperator(token, '_')) break;
      const slot = isSup ? 'sup' : 'sub';
      if (node[slot]) {
        throw new MathSyntaxError(
          `A ${isSup ? 'superscript' : 'subscript'} can only be given once; use brackets, at position ${token.start}`,
          token.start,
        );
      }
      this.next();
      node[slot] = this.parseScriptArg();
    }

    const token = this.peek();
    if (token.type === 'open' && token.value === '(') {
      node.args = this.parseParenItems();
      node.parenthesized = true;
    } else if (this.canStartFactor(token)) {
      node.args = [this.parseFactor()];
    }
    return node;
  }

  /** `lim(x -> 0) body` or `lim_(x -> 0) body`. */
  private parseLimit(): MathNode {
    const node: MathNode = { type: 'limit' };
    const token = this.peek();
    if (this.isOperator(token, '_')) {
      this.next();
      node.under = this.parseScriptArg();
    } else if (token.type === 'open' && token.value === '(') {
      node.under = Parser.single(this.parseParenItems());
    }
    if (this.startsOperand(this.peek())) {
      node.body = this.parseSigned(() => this.parseMultiplicative());
    }
    return node;
  }

  private parseCommand(): MathNode {
    const name = this.next().value;
    switch (name) {
      case 'sqrt':
        return { type: 'sqrt', radicand: this.parseArgument() };
      case 'abs':
        return { type: 'abs', operand: this.parseArgument() };
      case 'vec':
        return { type: 'vector', operand: this.parseArgument() };
      case 'root': {
        const [index, radicand] = this.parseArguments(name, 2);
        return { type: 'sqrt', index, radicand } as MathNode;
      }
      case 'frac': {
        const [numerator, denominator] = this.parseArguments(name, 2);
        return { type: 'fraction', numerator, denominator } as MathNode;
      }
      case 'binom': {
        const [top, bottom] = this.parseArguments(name, 2);
        return { type: 'binom', top, bottom } as MathNode;
      }
      case 'mat':
        return this.parseMatrix();
      default:
        return this.parseBigOp(name as BigOpNode['op']);
    }
  }

  /** One argument: in brackets, or a single atom, as in `sqrt(x+1)` and `sqrt 2`. */
  private parseArgument(): MathNode {
    const token = this.peek();
    if (token.type === 'open' && token.value === '(') {
      const items = this.parseParenItems();
      if (items.length !== 1) throw new MathSyntaxError(`Expected one argument`, token.start);
      return items[0] as MathNode;
    }
    if (!this.canStartFactor(token)) this.fail(token);
    return this.parsePrimary();
  }

  /** Exactly `count` arguments in round brackets: `frac(a, b)`. */
  private parseArguments(name: string, count: number): MathNode[] {
    const token = this.peek();
    if (token.type !== 'open' || token.value !== '(') this.fail(token, '(');
    const items = this.parseParenItems();
    if (items.length !== count) {
      throw new MathSyntaxError(`"${name}" takes ${count} arguments`, token.start);
    }
    return items;
  }

  /** `mat(1, 2; 3, 4)`: commas between cells, semicolons between rows. */
  private parseMatrix(): MathNode {
    const open = this.peek();
    if (open.type !== 'open' || (open.value !== '(' && open.value !== '[')) this.fail(open, '(');
    this.next();

    const rows: MathNode[][] = [];
    this.isolate(() => {
      let row: MathNode[] = [];
      for (;;) {
        row.push(this.parseRelation());
        const token = this.peek();
        if (token.type === 'comma') {
          this.next();
        } else if (token.type === 'semicolon') {
          this.next();
          rows.push(row);
          row = [];
        } else {
          rows.push(row);
          return;
        }
      }
    });
    this.expectClose([open.value === '(' ? ')' : ']']);

    const width = rows[0]?.length;
    if (rows.some((row) => row.length !== width)) {
      throw new MathSyntaxError('Matrix rows have different lengths', open.start);
    }
    return { type: 'matrix', brackets: open.value as '(' | '[', rows };
  }

  /** `sum(i=1..n) body`, `int(0..1) body dx`, or `sum_(i=1)^n body`; the limits are optional. */
  private parseBigOp(op: BigOpNode['op']): MathNode {
    const node: BigOpNode = { type: 'bigop', op };

    const open = this.peek();
    if (open.type === 'open' && open.value === '(') {
      // Round brackets hold the limits only if they contain a range: `sum(i=1..n)`. Otherwise
      // they're the body, as in `int (x+1) dx`, so back out.
      const start = this.pos;
      this.next();
      const limits = this.isolate(() => {
        const lower = this.parseRelation();
        if (this.peek().type !== 'range') return undefined;
        this.next();
        return { lower, upper: this.parseAdditive() };
      });
      if (limits) {
        node.lower = limits.lower;
        node.upper = limits.upper;
        this.expectClose([')']);
      } else {
        this.pos = start;
      }
    } else {
      for (;;) {
        const token = this.peek();
        const isUpper = this.isOperator(token, '^');
        if (!isUpper && !this.isOperator(token, '_')) break;
        const slot = isUpper ? 'upper' : 'lower';
        if (node[slot]) {
          throw new MathSyntaxError(
            `The ${slot} limit can only be given once, at position ${token.start}`,
            token.start,
          );
        }
        this.next();
        node[slot] = this.parseScriptArg();
      }
    }

    if (op === 'int') {
      const saved = [this.differentialMode, this.differential] as const;
      this.differentialMode = true;
      this.differential = undefined;
      // A body is optional, and so is the `dx`: `int(0..1) x^2`.
      if (!this.takeDifferential() && this.startsOperand(this.peek())) {
        node.body = this.parseAdditive();
      }
      if (this.differential) node.differential = this.differential;
      [this.differentialMode, this.differential] = saved;
    } else if (this.startsOperand(this.peek())) {
      node.body = this.parseSigned(() => this.parseMultiplicative());
    }
    return node;
  }
}

/**
 * Parses `input` into a syntax tree.
 * @throws {MathSyntaxError} if it isn't valid; the error names the position.
 */
export function parse(input: string): MathNode {
  return new Parser(tokenize(input), input).parseAll();
}
