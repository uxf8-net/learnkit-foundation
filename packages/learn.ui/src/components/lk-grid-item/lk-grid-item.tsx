import { Component, Host, h, Prop } from '@stencil/core';

export type Span = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/**
 * A cell of an `lk-grid` that spans a number of the grid's 12 columns.
 *
 * Spans are mobile first: `span` applies at every width, and `sm`, `md`, `lg` and `xl` override it
 * from that breakpoint upwards (see the `--lk-breakpoint-*` tokens). With no props the item is
 * full width. Purely a layout helper with no semantics of its own.
 *
 * @slot - Cell content.
 */
@Component({
  tag: 'lk-grid-item',
  styleUrl: 'lk-grid-item.scss',
  shadow: true,
})
export class LkGridItem {
  /** Columns to span at every width, 1 to 12. */
  @Prop({ reflect: true }) span: Span = 12;

  /** Columns to span from the `sm` breakpoint upwards. */
  @Prop({ reflect: true }) sm?: Span;

  /** Columns to span from the `md` breakpoint upwards. */
  @Prop({ reflect: true }) md?: Span;

  /** Columns to span from the `lg` breakpoint upwards. */
  @Prop({ reflect: true }) lg?: Span;

  /** Columns to span from the `xl` breakpoint upwards. */
  @Prop({ reflect: true }) xl?: Span;

  render() {
    return (
      <Host>
        <slot />
      </Host>
    );
  }
}
