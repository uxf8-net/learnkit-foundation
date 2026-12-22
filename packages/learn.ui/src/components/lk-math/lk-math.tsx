import {
  Component,
  Element,
  Event,
  type EventEmitter,
  Host,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import type { MarkNode, MathNode } from '../../utils/math/ast';
import { MathSyntaxError } from '../../utils/math/errors';
import { LEXICONS, type MathLocale, resolveMathLocale } from '../../utils/math/locales';
import {
  collectMarks,
  type MarkActivateDetail,
  type MarkTone,
  parseHighlights,
} from '../../utils/math/marks';
import { parse } from '../../utils/math/parser';
import { toMathML } from '../../utils/math/to-mathml';
import { toSpeech } from '../../utils/math/to-speech';

/** How far from a mark, in px, a click still counts as on it (WCAG 2.2's 24 px target for a lone letter). */
const HIT_SLOP = 8;

/**
 * A mathematical expression, typeset from a plain-text formula such as `f(x) = 0.5x^2 + 2x - 1/2`.
 *
 * The formula is drawn as MathML, which every current browser renders natively, so there is nothing
 * to load. Assistive technology gets a spoken form of the same formula ("f of x equals ...") in the
 * language of the page; set `label` to replace it with your own wording.
 *
 * Parts of the formula can be named with `@id(...)`, as in `x = (-b +- sqrt(@disc(b^2 - 4ac))) / (2a)`.
 * A named part, a mark, looks and reads like what is inside it, until it is put to use in one of two
 * ways. `highlight` lights marks up, for example the part a step of a solution is about, and the
 * spoken form says which parts are lit. `interactive` lets a mark be activated, by a click on it or
 * with the keyboard through a list of buttons for the marks that sits next to the formula, which
 * fires `lk-mark-activate`. What happens then is up to the page.
 *
 * An expression that can't be read is shown as typed, in a monospace font, and a warning naming the
 * position goes to the console. Text inside the element is hidden once the component has loaded, so
 * it can hold the same formula as a fallback for before then. The syntax is described on the
 * "Components / Math display / Syntax" page.
 *
 * @part math - The wrapper around the typeset formula.
 * @part raw - The formula as typed, shown when it can't be read.
 * @part mark - Every marked part of the formula (`@id(...)`).
 * @part mark-highlighted - The marked parts that are highlighted.
 */
@Component({
  tag: 'lk-math',
  styleUrl: 'lk-math.scss',
  shadow: true,
})
export class LkMath {
  @Element() el!: HTMLElement;

  /** The formula in plain text, for example `x = (-b +- sqrt(b^2 - 4ac)) / (2a)`. */
  @Prop() expression = '';

  /**
   * `inline` sits in running text; `block` is an equation on its own line, centered, with larger
   * fractions and sum limits above and below.
   */
  @Prop({ reflect: true }) display: 'inline' | 'block' = 'inline';

  /**
   * Language of the spoken form. Defaults to the `lang` of the closest element that has one, up to
   * the document's; languages without a spoken form use English. It is read when the formula
   * renders, so set it explicitly if `lang` changes later.
   */
  @Prop() locale?: MathLocale;

  /** Replaces the generated spoken form as the accessible name of the formula. */
  @Prop() label?: string;

  /**
   * The marks to light up, as ids separated by spaces or commas (`"disc rhs"`), or as an array.
   * `id:tone` gives a mark a color: `accent` (the default), `success`, `warning`, `error`, `info` or
   * `muted`, as in `"disc:success rhs:error"`. An id that no mark has is ignored, so a step of a
   * solution can name a part that the next expression doesn't have. It changes what is drawn and
   * announced, not the formula, so setting it again and again is cheap.
   */
  @Prop() highlight?: string | string[];

  /**
   * Makes the marks activatable: a click on a mark fires `lk-mark-activate`, and a list of buttons
   * with the same effect, one per mark and named by what it contains, is added for the keyboard and
   * assistive technology. Marks that aren't highlighted show a hover cue only. Without marks in the
   * expression there is nothing to activate.
   */
  @Prop({ reflect: true }) interactive = false;

  /**
   * Fired when a mark is activated. The detail has the `id` of the mark, its content as written
   * (`source`), its content in words (`spoken`) and the `origin`, `pointer` or `keyboard`. The event
   * bubbles and crosses the shadow boundary; the component keeps no selection of its own, so set
   * `highlight` in the handler to show one.
   */
  @Event({ eventName: 'lk-mark-activate' }) lkMarkActivate!: EventEmitter<MarkActivateDetail>;

  @State() private tree: MathNode | undefined;
  @State() private error: string | undefined;
  /** `highlight`, read: id to tone. */
  @State() private tones: ReadonlyMap<string, MarkTone> = new Map();

  private marks: MarkNode[] = [];
  /** The MathML for `tree`, kept so that a change of `highlight` does not draw it again. */
  private markup = { tree: undefined as MathNode | undefined, display: '', html: '' };
  /** The index of the mark whose button has the focus, shown as a focus ring on the formula. */
  private focused = -1;

  componentWillLoad() {
    this.compile();
    this.readHighlight();
  }

  componentDidRender() {
    this.paintMarks();
  }

  @Watch('expression')
  onExpressionChange() {
    this.compile();
  }

  @Watch('highlight')
  onHighlightChange() {
    this.readHighlight();
  }

  @Watch('interactive')
  onInteractiveChange() {
    this.focused = -1;
  }

  private compile() {
    this.tree = undefined;
    this.error = undefined;
    this.marks = [];
    this.focused = -1;
    if (!this.expression.trim()) return;
    try {
      this.tree = parse(this.expression);
      this.marks = collectMarks(this.tree);
    } catch (error) {
      if (!(error instanceof MathSyntaxError)) throw error;
      this.error = error.message;
      console.warn(`lk-math: ${error.message} in "${this.expression}"`);
    }
  }

  private currentLocale(): MathLocale {
    const lang = this.el.closest('[lang]')?.getAttribute('lang') ?? document.documentElement.lang;
    return this.locale ?? resolveMathLocale(lang);
  }

  private readHighlight() {
    const { tones, rejected } = parseHighlights(this.highlight);
    for (const entry of rejected) {
      console.warn(`lk-math: can't read the highlight "${entry}"; use "id" or "id:tone"`);
    }
    this.tones = tones;
  }

  /** The elements of the marks in the drawing, in the order of `this.marks`. */
  private markElements(): HTMLElement[] {
    return [...(this.el.shadowRoot?.querySelectorAll<HTMLElement>('[data-mark]') ?? [])];
  }

  /**
   * Puts the highlight and the focus ring on the drawn marks. The drawing is a string of MathML that
   * is not rebuilt when only `highlight` changes, so the classes are set on its elements here.
   */
  private paintMarks() {
    const { tones } = this;
    this.markElements().forEach((element, index) => {
      const tone = tones.get(this.marks[index]?.id ?? '');
      element.classList.toggle('lit', tone !== undefined);
      element.classList.toggle('focus', index === this.focused);
      if (tone) element.setAttribute('data-tone', tone);
      else element.removeAttribute('data-tone');
      element.setAttribute('part', tone ? 'mark mark-highlighted' : 'mark');
    });
  }

  private activate(index: number, origin: MarkActivateDetail['origin']) {
    const mark = this.marks[index];
    if (!mark) return;
    this.lkMarkActivate.emit({
      id: mark.id,
      source: mark.source,
      spoken: toSpeech(mark.content, this.currentLocale()),
      origin,
    });
  }

  /**
   * A click on a mark, or close to one: a mark can be a single letter, smaller than a finger, so the
   * click goes to the nearest mark within `HIT_SLOP` px of the pointer (the innermost, if they are
   * equally near), as far as the element reaches: a click outside of it is not seen. The box can't carry the extra area: padding and margins on MathML's rows move the
   * layout of the formula in some engines.
   */
  @Listen('click')
  onPointer(event: MouseEvent) {
    if (!this.interactive) return;
    // The real target, as the event is retargeted to the host on its way out of the shadow root.
    const target = event.composedPath()[0] as globalThis.Element;
    // The buttons of the list fire the event themselves. (`Element` is Stencil's decorator in this file.)
    if (!(target instanceof globalThis.Element) || target.closest('.parts')) return;
    const elements = this.markElements();
    const hit = target.closest('[data-mark]');
    let index = hit ? elements.indexOf(hit as HTMLElement) : -1;
    if (index < 0) {
      let best = Number.POSITIVE_INFINITY;
      elements.forEach((element, i) => {
        const box = element.getBoundingClientRect();
        const dx = Math.max(box.left - event.clientX, 0, event.clientX - box.right);
        const dy = Math.max(box.top - event.clientY, 0, event.clientY - box.bottom);
        const distance = Math.hypot(dx, dy);
        // `<=`: a later mark is an inner one or comes after, and is drawn on top.
        if (distance <= HIT_SLOP && distance <= best) {
          best = distance;
          index = i;
        }
      });
    }
    if (index >= 0) this.activate(index, 'pointer');
  }

  private focusMark(index: number) {
    this.focused = index;
    this.markElements().forEach((element, i) => {
      element.classList.toggle('focus', i === index);
    });
  }

  private mathml(tree: MathNode): string {
    const { markup } = this;
    if (markup.tree !== tree || markup.display !== this.display) {
      this.markup = {
        tree,
        display: this.display,
        html: toMathML(tree, { display: this.display }),
      };
    }
    return this.markup.html;
  }

  render() {
    const { tree } = this;
    if (!tree) {
      return (
        <Host>
          {this.error && (
            <code class="raw" part="raw" title={this.error}>
              {this.expression}
            </code>
          )}
        </Host>
      );
    }
    const locale = this.currentLocale();
    const lit = new Set(this.tones.keys());
    const label = this.label ?? toSpeech(tree, locale, lit);
    return (
      <Host>
        {/* The spoken form is the name; the markup is hidden from assistive technology so the formula isn't read twice. */}
        <span class="math" part="math" role="math" aria-label={label}>
          <span aria-hidden="true" innerHTML={this.mathml(tree)} />
        </span>
        {/* The marks are buttons here, next to the drawing: focusable content can't sit inside aria-hidden. */}
        {this.interactive && this.marks.length > 0 && (
          <fieldset class="parts" aria-label={LEXICONS[locale].marksGroup}>
            {this.marks.map((mark, index) => (
              <button
                type="button"
                // The position in the formula is the key: two marks can share an id.
                key={index}
                onClick={() => this.activate(index, 'keyboard')}
                onFocus={() => this.focusMark(index)}
                onBlur={() => this.focusMark(-1)}
              >
                {toSpeech(mark.content, locale)}
              </button>
            ))}
          </fieldset>
        )}
      </Host>
    );
  }
}
