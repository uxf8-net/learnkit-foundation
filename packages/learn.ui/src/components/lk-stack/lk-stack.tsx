import { Component, Host, h, Prop } from '@stencil/core';

/**
 * Lays out its children in a row or a column with a consistent gap.
 *
 * Purely a layout helper with no semantics of its own. The gap is one step of the spacing scale:
 * `gap="4"` is `--lk-space-4`. Children keep their own semantics and tab order.
 *
 * @slot - Items to lay out.
 */
@Component({
  tag: 'lk-stack',
  styleUrl: 'lk-stack.scss',
  shadow: true,
})
export class LkStack {
  /** `vertical` stacks children in a column, `horizontal` places them in a row. */
  @Prop({ reflect: true }) direction: 'vertical' | 'horizontal' = 'vertical';

  /** Space between children: a step of the 4px spacing scale (`--lk-space-<gap>`). */
  @Prop({ reflect: true }) gap: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16 = 4;

  /** Alignment across the stack direction. */
  @Prop({ reflect: true }) align: 'stretch' | 'start' | 'center' | 'end' = 'stretch';

  /** Distribution along the stack direction. */
  @Prop({ reflect: true }) justify: 'start' | 'center' | 'end' | 'between' = 'start';

  /** Lets children wrap onto further lines when they don't fit. */
  @Prop({ reflect: true }) wrap = false;

  render() {
    return (
      <Host>
        <slot />
      </Host>
    );
  }
}
