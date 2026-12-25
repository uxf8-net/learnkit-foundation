// Turns a syntax tree (see ast.ts) into words, for an accessible label: "f of x equals ...".
//
// A spoken equation has no visual structure, so the text has to carry it. Two devices do that:
//
// - Short forms for the simple case and long forms for the rest. "x over 2" is clear on its own;
//   "(a+b)/c" becomes "fraction with numerator a plus b and denominator c".
// - End cues, said only where something follows that could be swallowed by the phrase. "The square
//   root of 2 over 2" could be either (√2)/2 or √(2/2), so a root that isn't last says "end root".
//   The `tail` argument is that: true when nothing follows in the same phrase.
//
// A relation ends both of its sides, so `|x| <= 2` needs no cue after the bars. A comma, a closing
// bracket or an "of" does the same.
//
// All words come from locales/.

import type { CallNode, FunctionNode, MathNode } from './ast.ts';
import { LEXICONS, type Lexicon, type MathLocale } from './locales/index.ts';
import { stripMarks } from './marks.ts';

/**
 * Letters that, written with a bracket right after them, are taken to be functions: `f(x)`.
 * Others, like `a(b+c)`, are products. A letter with several arguments, a subscript or primes, or
 * a greek letter is always a function.
 */
const FUNCTION_LETTERS: ReadonlySet<string> = new Set(['f', 'g', 'h', 'F', 'G', 'H']);

const NONE: ReadonlySet<string> = new Set();

const ATOMS: ReadonlySet<string> = new Set(['number', 'variable', 'greek', 'constant']);

/**
 * What a highlighted mark stands for: its content. The checks below ask what kind of thing a node
 * is, and a mark must not change the answer (a highlighted `x` is as short as an `x`).
 */
const plain = (node: MathNode): MathNode => (node.type === 'mark' ? plain(node.content) : node);

const isAtom = (node: MathNode): boolean => ATOMS.has(plain(node).type);

/** A number, letter or constant, with or without a sign. */
const isAtomish = (node: MathNode): boolean => {
  const inner = plain(node);
  return isAtom(inner) || (inner.type === 'unary' && isAtom(inner.operand));
};

function isFunctionCall(node: CallNode): boolean {
  const { callee } = node;
  if (node.args.length > 1 || callee.type !== 'variable') return true;
  return FUNCTION_LETTERS.has(callee.name);
}

/** Whether the writing starts with a letter, which can follow another factor without a "times". */
function startsWithLetter(node: MathNode): boolean {
  switch (node.type) {
    case 'mark':
      return startsWithLetter(node.content);
    case 'variable':
    case 'greek':
    case 'constant':
    case 'function':
      return true;
    case 'script':
      return startsWithLetter(node.base);
    case 'postfix':
      return startsWithLetter(node.operand);
    case 'call':
      return startsWithLetter(node.callee);
    default:
      return false;
  }
}

class Speaker {
  private readonly lex: Lexicon;

  constructor(lex: Lexicon) {
    this.lex = lex;
  }

  /** `text`, followed by the cue that closes it if something follows. */
  private closed(text: string, cue: string, tail: boolean): string {
    return tail ? text : `${text}, ${cue}`;
  }

  /** Short enough to say next to an "over" without a cue: `x`, `-1`, `x^2`. */
  private isSimple(node: MathNode): boolean {
    if (isAtomish(node)) return true;
    const inner = plain(node);
    if (inner.type !== 'script' || !isAtom(inner.base) || inner.sub) return false;
    const sup = inner.sup;
    return sup?.type === 'number' && (sup.value === '2' || (sup.value === '3' && !!this.lex.cubed));
  }

  private number(value: string): string {
    return value.replace('.', this.lex.decimal);
  }

  private items(nodes: MathNode[]): string {
    return nodes.map((node) => this.say(node, true)).join(` ${this.lex.comma} `);
  }

  /** Arguments after "of": bare when short, in brackets when not. */
  private args(nodes: MathNode[]): string {
    if (nodes.every((node) => this.isSimple(node))) return this.items(nodes);
    return `${this.lex.brackets['(']} ${this.items(nodes)} ${this.lex.brackets[')']}`;
  }

  /** "squared", "to the power of n". `cue` closes the long form. */
  private powerPhrase(sup: MathNode, cue: boolean): string {
    if (sup.type === 'number') {
      if (sup.value === '2') return this.lex.squared;
      if (sup.value === '3' && this.lex.cubed) return this.lex.cubed;
    }
    const text = `${this.lex.power} ${this.say(sup, true)}`;
    return cue ? `${text}, ${this.lex.end.power}` : text;
  }

  private subPhrase(sub: MathNode, cue: boolean): string {
    const text = `${this.lex.sub} ${this.say(sub, true)}`;
    return cue ? `${text}, ${this.lex.end.sub}` : text;
  }

  private needsTimes(marked: MathNode, next: MathNode): boolean {
    const previous = plain(marked);
    // These end in something an adjacent letter would read as part of.
    if (previous.type === 'fraction' || previous.type === 'function' || previous.type === 'binom') {
      return true;
    }
    if (previous.type === 'call' && isFunctionCall(previous)) return true;
    return !startsWithLetter(next);
  }

  private functionName(node: FunctionNode): string {
    const { lex } = this;
    let name = lex.functions[node.name] ?? node.name;
    if (node.sub) {
      name +=
        node.name === 'log'
          ? ` ${lex.base} ${this.say(node.sub, true)}`
          : ` ${this.subPhrase(node.sub, !isAtomish(node.sub))}`;
    }
    if (node.sup) name += ` ${this.powerPhrase(node.sup, !isAtomish(node.sup))}`;
    return name;
  }

  say(node: MathNode, tail: boolean): string {
    const { lex } = this;
    switch (node.type) {
      case 'number':
        return this.number(node.value);
      case 'variable':
        return node.name;
      case 'greek':
        return lex.greek[node.name] ?? node.name;
      case 'constant':
        return lex.infinity;

      case 'unary':
        return `${lex.operators[node.op]} ${this.say(node.operand, tail)}`;
      case 'binary':
        return `${this.say(node.left, false)} ${lex.operators[node.op]} ${this.say(node.right, tail)}`;
      case 'relation':
        // A relation ends both sides: nothing before or after it can be absorbed.
        return `${this.say(node.left, true)} ${lex.relations[node.op]} ${this.say(node.right, tail)}`;

      case 'product': {
        const parts: string[] = [];
        node.factors.forEach((factor, i) => {
          const last = i === node.factors.length - 1;
          const previous = node.factors[i - 1];
          if (previous && this.needsTimes(previous, factor)) parts.push(lex.times);
          parts.push(this.say(factor, last ? tail : false));
        });
        return parts.join(' ');
      }

      case 'fraction': {
        if (this.isSimple(node.numerator) && this.isSimple(node.denominator)) {
          return `${this.say(node.numerator, false)} ${lex.over} ${this.say(node.denominator, tail)}`;
        }
        const text = `${lex.fractionStart} ${this.say(node.numerator, false)} ${lex.fractionAnd} ${this.say(node.denominator, tail)}`;
        return this.closed(text, lex.end.fraction, tail);
      }

      case 'script': {
        // `f(x)^2` would otherwise be "f of x squared", which reads as f(x²).
        const base = this.say(node.base, false);
        const baseType = plain(node.base).type;
        const parts = [baseType === 'call' || baseType === 'function' ? `${base},` : base];
        if (node.sub) {
          const complex = !isAtomish(node.sub);
          parts.push(this.subPhrase(node.sub, complex && (!!node.sup || !tail)));
        }
        if (node.sup) {
          const short = node.sup.type === 'number' && ['2', '3'].includes(node.sup.value);
          parts.push(this.powerPhrase(node.sup, !tail && !short));
        }
        return parts.join(' ');
      }

      case 'sqrt': {
        const { index } = node;
        const n = index?.type === 'number' ? index.value : undefined;
        let lead = lex.squareRoot;
        if (index && n !== '2') {
          if (n === '3') lead = lex.cubeRoot;
          else if (n && /^\d+$/.test(n)) lead = lex.nthRoot(n);
          else lead = lex.indexedRoot(this.say(index, true));
        }
        return this.closed(`${lead} ${this.say(node.radicand, tail)}`, lex.end.root, tail);
      }

      case 'abs':
        return this.closed(`${lex.abs} ${this.say(node.operand, tail)}`, lex.end.abs, tail);

      case 'group':
        // Round brackets around one letter or number say nothing the letter doesn't.
        if (node.open === '(' && node.close === ')' && isAtom(node.content)) {
          return this.say(node.content, tail);
        }
        return `${lex.brackets[node.open]} ${this.say(node.content, true)} ${lex.brackets[node.close]}`;

      case 'list':
        return this.items(node.items);

      case 'call': {
        const callee = this.say(node.callee, false);
        if (isFunctionCall(node)) return `${callee} ${lex.of} ${this.args(node.args)}`;
        // `a(b+c)` is a product, which looks the same as a call until it's spoken.
        const [only] = node.args;
        const content: MathNode =
          node.args.length === 1 && only ? only : { type: 'list', items: node.args };
        const group: MathNode = { type: 'group', open: '(', close: ')', content };
        return `${callee} ${lex.times} ${this.say(group, tail)}`;
      }

      case 'function': {
        const name = this.functionName(node);
        if (node.args.length === 0) return name;
        const text = node.parenthesized
          ? this.args(node.args)
          : this.say(node.args[0] as MathNode, tail);
        return `${name} ${lex.of} ${text}`;
      }

      case 'postfix': {
        const word = {
          '!': lex.factorial,
          "'": lex.prime,
          '°': lex.degrees,
          '%': lex.percent,
        }[node.op];
        return `${this.say(node.operand, false)} ${word}`;
      }

      case 'bigop': {
        const words = lex.bigop;
        const parts = [words[node.op]];
        if (node.lower) parts.push(words.from, this.say(node.lower, false));
        if (node.upper) parts.push(words.to, this.say(node.upper, false));
        // `dx` ends an integral by itself.
        const ended = node.op === 'int' && !!node.differential;
        if (node.body) parts.push(words.body, this.say(node.body, ended || tail));
        if (node.differential) parts.push(lex.differential, this.say(node.differential, true));
        const text = parts.join(' ');
        return ended ? text : this.closed(text, lex.end[node.op], tail);
      }

      case 'limit': {
        const lead = node.under ? `${lex.limitAs} ${this.say(node.under, false)}` : lex.limit;
        const text = node.body ? `${lead} ${lex.of} ${this.say(node.body, tail)}` : lead;
        return this.closed(text, lex.end.limit, tail);
      }

      case 'binom': {
        const choose = (top: string, bottom: string) => `${top} ${lex.choose} ${bottom}`;
        if (this.isSimple(node.top) && this.isSimple(node.bottom)) {
          return choose(this.say(node.top, false), this.say(node.bottom, tail));
        }
        const text = `${lex.binomial} ${choose(this.say(node.top, false), this.say(node.bottom, tail))}`;
        return this.closed(text, lex.end.binom, tail);
      }

      case 'vector':
        return this.closed(`${lex.vector} ${this.say(node.operand, tail)}`, lex.end.vector, tail);

      case 'matrix': {
        const rows = node.rows.map((row) => this.items(row));
        const cols = node.rows[0]?.length ?? 0;
        return this.closed(lex.matrix(node.rows.length, cols, rows), lex.end.matrix, tail);
      }
      case 'mark':
        // Only the highlighted marks are still in the tree. The cues are always said, also at the
        // end of the formula: a screen reader user can't see where the highlight stops.
        return `${lex.highlighted}: ${this.say(node.content, true)}, ${lex.end.highlighted}`;
    }
  }
}

/**
 * The words for `node` in `locale`, as one line of text.
 *
 * ```ts
 * toSpeech(parse('f(x) = x^2/2'), 'en'); // "f of x equals x squared over 2"
 * toSpeech(parse('f(x) = x^2/2'), 'de'); // "f von x gleich x zum Quadrat durch 2"
 * ```
 *
 * A mark (`@id(...)`) is not spoken, with one exception: the ids in `highlighted` are announced, as
 * "highlighted: b squared minus 4 a c, end highlighted", so that what is emphasized on the screen
 * is not lost to someone who can't see it. Apart from the cues the text is the same as without marks.
 */
export function toSpeech(
  node: MathNode,
  locale: MathLocale = 'en',
  highlighted: ReadonlySet<string> = NONE,
): string {
  return new Speaker(LEXICONS[locale])
    .say(stripMarks(node, highlighted), true)
    .replace(/\s+/g, ' ')
    .trim();
}
