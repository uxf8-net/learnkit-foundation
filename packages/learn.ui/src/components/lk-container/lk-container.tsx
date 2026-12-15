import { Component, Host, h, Prop } from '@stencil/core';

/**
 * Centers page content with a maximum width and responsive side padding.
 *
 * The maximum width is one of the container tokens (`--lk-container-<size>`) and includes the
 * side padding. The padding grows with the viewport using the 4px spacing scale. Purely a layout
 * helper with no semantics of its own.
 *
 * @slot - Page content.
 */
@Component({
  tag: 'lk-container',
  styleUrl: 'lk-container.scss',
  shadow: true,
})
export class LkContainer {
  /** Maximum width, one of the container tokens. */
  @Prop({ reflect: true }) size: 'sm' | 'md' | 'lg' | 'xl' = 'lg';

  /** Removes the maximum width so the container always fills its parent. Padding is kept. */
  @Prop({ reflect: true }) fluid = false;

  render() {
    return (
      <Host>
        <slot />
      </Host>
    );
  }
}
