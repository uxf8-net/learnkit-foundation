import { Component, Element, Host, h, Prop, State, Watch } from '@stencil/core';
import type { MathNode } from '../../utils/math/ast';
import { MathSyntaxError } from '../../utils/math/errors';
import { type MathLocale, resolveMathLocale } from '../../utils/math/locales';
import { parse } from '../../utils/math/parser';
import { toMathML } from '../../utils/math/to-mathml';
import { toSpeech } from '../../utils/math/to-speech';

/**
 * A mathematical expression, typeset from a plain-text formula such as `f(x) = 0.5x^2 + 2x - 1/2`.
 *
 * The formula is drawn as MathML, which every current browser renders natively, so there is nothing
 * to load. Assistive technology gets a spoken form of the same formula ("f of x equals ...") in the
 * language of the page; set `label` to replace it with your own wording.
 *
 * An expression that can't be read is shown as typed, in a monospace font, and a warning naming the
 * position goes to the console. Text inside the element is hidden once the component has loaded, so
 * it can hold the same formula as a fallback for before then. The syntax is described on the
 * "Components / Math display / Syntax" page.
 *
 * @part math - The wrapper around the typeset formula.
 * @part raw - The formula as typed, shown when it can't be read.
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

  @State() private tree: MathNode | undefined;
  @State() private error: string | undefined;

  componentWillLoad() {
    this.compile();
  }

  @Watch('expression')
  onExpressionChange() {
    this.compile();
  }

  private compile() {
    this.tree = undefined;
    this.error = undefined;
    if (!this.expression.trim()) return;
    try {
      this.tree = parse(this.expression);
    } catch (error) {
      if (!(error instanceof MathSyntaxError)) throw error;
      this.error = error.message;
      console.warn(`lk-math: ${error.message} in "${this.expression}"`);
    }
  }

  private spoken(tree: MathNode): string {
    const lang = this.el.closest('[lang]')?.getAttribute('lang') ?? document.documentElement.lang;
    return toSpeech(tree, this.locale ?? resolveMathLocale(lang));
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
    return (
      <Host>
        {/* The spoken form is the name; the markup is hidden from assistive technology so the formula isn't read twice. */}
        <span class="math" part="math" role="math" aria-label={this.label ?? this.spoken(tree)}>
          <span aria-hidden="true" innerHTML={toMathML(tree, { display: this.display })} />
        </span>
      </Host>
    );
  }
}
