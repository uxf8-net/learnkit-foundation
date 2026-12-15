import { Component, Element, Host, h, Prop, State } from '@stencil/core';

/**
 * A surface that groups related content, with optional header and footer areas.
 *
 * The card is purely presentational and has no implicit role. Put a heading
 * element in the `header` slot to give the card a title for assistive technology.
 * To make a card clickable, place a link or button inside it rather than
 * attaching click handlers to the card itself.
 *
 * @slot - Main card content.
 * @slot header - Optional header, typically a heading.
 * @slot footer - Optional footer, typically actions.
 * @part header - The header wrapper, rendered only when the `header` slot is used.
 * @part body - The content wrapper.
 * @part footer - The footer wrapper, rendered only when the `footer` slot is used.
 */
@Component({
  tag: 'lk-card',
  styleUrl: 'lk-card.scss',
  shadow: true,
})
export class LkCard {
  @Element() host!: HTMLElement;

  /** Visual style: `elevated` uses a shadow, `outlined` uses a border. */
  @Prop({ reflect: true }) variant: 'elevated' | 'outlined' = 'elevated';

  /** Inner spacing of the header, body and footer. */
  @Prop({ reflect: true }) padding: 'none' | 'sm' | 'md' | 'lg' = 'md';

  @State() hasHeader = false;
  @State() hasFooter = false;

  componentWillLoad() {
    this.updateSlots();
  }

  private updateSlots = () => {
    const slots = Array.from(this.host.children, (child) => child.getAttribute('slot'));
    this.hasHeader = slots.includes('header');
    this.hasFooter = slots.includes('footer');
  };

  render() {
    return (
      <Host>
        {this.hasHeader && (
          <div class="header" part="header">
            <slot name="header" onSlotchange={this.updateSlots} />
          </div>
        )}
        <div class="body" part="body">
          <slot onSlotchange={this.updateSlots} />
        </div>
        {this.hasFooter && (
          <div class="footer" part="footer">
            <slot name="footer" onSlotchange={this.updateSlots} />
          </div>
        )}
      </Host>
    );
  }
}
