import { Component, Host, h, Prop } from '@stencil/core';

/**
 * A 12-column grid. Place `lk-grid-item` elements inside it and give them column spans.
 *
 * Purely a layout helper with no semantics of its own. The gap is one step of the spacing scale:
 * `gap="4"` is `--lk-space-4`. Grids can be nested by putting an `lk-grid` inside an `lk-grid-item`.
 *
 * @slot - `lk-grid-item` elements (any other element is a single-column-span-12 grid item).
 */
@Component({
  tag: 'lk-grid',
  styleUrl: 'lk-grid.scss',
  shadow: true,
})
export class LkGrid {
  /** Space between rows and columns: a step of the 4px spacing scale (`--lk-space-<gap>`). */
  @Prop({ reflect: true }) gap: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16 = 4;

  /** Vertical alignment of items within their row. */
  @Prop({ reflect: true }) align: 'stretch' | 'start' | 'center' | 'end' = 'stretch';

  render() {
    return (
      <Host>
        <slot />
      </Host>
    );
  }
}
