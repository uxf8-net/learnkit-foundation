import { AttachInternals, Component, Element, Host, h, Prop } from '@stencil/core';

/**
 * A button for triggering actions or submitting forms.
 *
 * Renders a native `<button>` inside its shadow root, so it is keyboard
 * accessible (Enter / Space) and exposed to assistive technology as a button.
 * Use `aria-label` on the host for icon-only buttons.
 *
 * @slot - Button label (text and/or icon).
 * @part button - The inner native `<button>` element.
 */
@Component({
  tag: 'lk-button',
  styleUrl: 'lk-button.scss',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class LkButton {
  @Element() host!: HTMLElement;
  @AttachInternals() internals!: ElementInternals;

  /** Visual style. Use `primary` for the single main action in a view. */
  @Prop({ reflect: true }) variant: 'primary' | 'secondary' | 'ghost' = 'primary';

  /** Size of the button. */
  @Prop({ reflect: true }) size: 'sm' | 'md' | 'lg' = 'md';

  /** Disables the button. It cannot be focused or activated. */
  @Prop({ reflect: true }) disabled = false;

  /** Behavior inside a form: `submit` submits it, `reset` resets it, `button` does nothing. */
  @Prop() type: 'button' | 'submit' | 'reset' = 'button';

  private handleClick = (ev: MouseEvent) => {
    // Mouse and keyboard activation are already blocked by `pointer-events: none`
    // and the disabled inner button; this guards programmatic `host.click()`.
    if (this.disabled) {
      ev.preventDefault();
      return;
    }
    const form = this.internals?.form;
    if (!form) return;
    if (this.type === 'submit') form.requestSubmit();
    else if (this.type === 'reset') form.reset();
  };

  render() {
    return (
      <Host onClick={this.handleClick}>
        <button part="button" type="button" class="button" disabled={this.disabled}>
          <slot />
        </button>
      </Host>
    );
  }
}
