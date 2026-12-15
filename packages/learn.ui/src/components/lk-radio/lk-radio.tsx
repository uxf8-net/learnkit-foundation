import {
  AttachInternals,
  Component,
  Element,
  Host,
  h,
  Method,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import {
  defined,
  describedBy,
  dispatchChange,
  syncValidity,
  uniqueId,
} from '../../utils/form-field';

/**
 * One option of a single-choice question. Use it inside `lk-radio-group`.
 *
 * Form-associated: while selected, `value` is submitted under `name` with the surrounding `<form>`;
 * it follows `form.reset()` and `<fieldset disabled>`. The label is the `label` prop, or the slotted
 * content for rich labels.
 *
 * The browser only groups native radios that share a tree, and each `lk-radio` has its own shadow
 * root, so `lk-radio-group` provides what the browser would otherwise: one selected option at a
 * time, arrow-key navigation, and a single tab stop. On its own an `lk-radio` can be selected but
 * not deselected, and does not exclude other radios.
 *
 * Events: the native `input` event bubbles out as usual; `change` is re-dispatched from the host
 * with `true` as `detail` when the user selects it (inside a group, the group's `change` replaces it).
 *
 * @slot - Label content, for labels that need markup. Combined with the `label` prop.
 * @part control - The inner `<input type="radio">` element (visually hidden; style `box` instead).
 * @part box - The visible circle. Its `color` is the color of the dot.
 * @part label - The label text.
 * @part hint - The hint below this option.
 */
@Component({
  tag: 'lk-radio',
  styleUrl: 'lk-radio.scss',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class LkRadio {
  @Element() host!: HTMLElement;
  @AttachInternals() internals!: ElementInternals;

  /** Visible label. Slotted content is shown after it. */
  @Prop() label = '';

  /** Helper text shown below this option. */
  @Prop() hint = '';

  /**
   * Name under which `value` is submitted with the form, while selected. Reflected, because the
   * browser reads the `name` attribute of a form-associated element, so setting the property from
   * code (as `lk-radio-group` does) must set it.
   */
  @Prop({ reflect: true }) name = '';

  /** Value submitted with the form while selected. Identifies the option in a group. */
  @Prop() value = 'on';

  /** Whether this option is selected. */
  @Prop({ mutable: true, reflect: true }) checked = false;

  /** Disables the option: not focusable, not selectable, and not submitted. */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Prevents changes. It stays focusable and is still submitted. ARIA has no read-only state for a
   * single radio (only for a radiogroup), so assistive technology is told by `lk-radio-group`'s
   * own `readonly`, which sets this on every radio.
   */
  @Prop({ reflect: true }) readonly = false;

  /** Requires an option to be selected before the form can be submitted. Set by `lk-radio-group`. */
  @Prop({ reflect: true }) required = false;

  /** Marks the option invalid. Set by `lk-radio-group` when the group has an error. */
  @Prop({ reflect: true }) invalid = false;

  /**
   * Whether the option is in the tab order. `lk-radio-group` sets it so that only one radio of a
   * group is a tab stop (the selected one) and the arrow keys move between the others.
   */
  @Prop() tabbable = true;

  /** True while an ancestor `<fieldset disabled>` disables the option. */
  @State() formDisabled = false;

  private control: HTMLInputElement | undefined;
  private initialChecked = false;
  private readonly controlId = uniqueId('lk-radio');
  private readonly hintId = uniqueId('lk-radio-hint');

  /** Moves keyboard focus to the option. */
  @Method()
  async setFocus() {
    this.control?.focus();
  }

  @Watch('checked')
  @Watch('value')
  stateChanged() {
    this.internals?.setFormValue?.(this.checked ? this.value : null);
    // Programmatic changes (a group does this): bring the control up to date now, rather than at the
    // next render, so that validity is correct if the form is submitted right away.
    if (this.control && this.control.checked !== this.checked) this.control.checked = this.checked;
    syncValidity(this.internals, this.control, '');
  }

  @Watch('tabbable')
  tabbableChanged() {
    // Roving tabindex: don't wait for the next render, the user may press Tab right away.
    if (this.control) this.control.tabIndex = this.tabbable ? 0 : -1;
  }

  @Watch('required')
  requiredChanged() {
    if (this.control) this.control.required = this.required;
    syncValidity(this.internals, this.control, '');
  }

  componentWillLoad() {
    this.initialChecked = this.checked;
    this.internals?.setFormValue?.(this.checked ? this.value : null);
  }

  componentDidRender() {
    syncValidity(this.internals, this.control, '');
  }

  /** Form lifecycle: `form.reset()` restores the initial state. */
  formResetCallback() {
    this.checked = this.initialChecked;
    // Tell a surrounding group, now that this control is in its reset state (`form.reset()` fires no
    // change event). Internal: the group stops it, so it never reaches the application.
    this.host.dispatchEvent(new CustomEvent('lk-reset', { bubbles: true }));
  }

  /** Form lifecycle: an ancestor `<fieldset disabled>` toggles the disabled state. */
  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  /** Form lifecycle: the browser restores the state, e.g. after navigating back. */
  formStateRestoreCallback(state: string | File | FormData | null) {
    this.checked = typeof state === 'string';
  }

  private handleClick = (ev: MouseEvent) => {
    // Native radios have no read-only mode; cancelling the click keeps the state unchanged for
    // mouse, touch and keyboard alike.
    if (this.readonly) ev.preventDefault();
  };

  private handleChange = (ev: Event) => {
    // A native radio can only become checked by the user, never unchecked.
    this.checked = (ev.target as HTMLInputElement).checked;
    syncValidity(this.internals, this.control, '');
    dispatchChange(this.host, this.checked);
  };

  render() {
    const disabled = this.disabled || this.formDisabled;
    return (
      <Host>
        <div class="field">
          <label class={{ option: true, 'is-disabled': disabled }}>
            <input
              ref={(el) => {
                this.control = el;
              }}
              class="native"
              part="control"
              id={this.controlId}
              // Browsers only report a required radio as "missing" when it has a name. The name is
              // unique and only matters inside this shadow root (the inner control is not submitted),
              // and it keeps the browser's own, localized validation message.
              name={this.controlId}
              type="radio"
              checked={this.checked}
              disabled={disabled}
              required={this.required}
              {...defined({
                tabindex: this.tabbable ? undefined : -1,
                'aria-invalid': this.invalid ? 'true' : undefined,
                'aria-describedby': describedBy([this.hint !== '' && this.hintId]),
              })}
              onClick={this.handleClick}
              onChange={this.handleChange}
            />
            <span class={{ box: true, 'is-invalid': this.invalid }} part="box" aria-hidden="true">
              <span class="dot" />
            </span>
            <span class="text" part="label">
              {this.label}
              <slot />
            </span>
          </label>
          {this.hint !== '' && (
            <div class="hint" part="hint" id={this.hintId}>
              {this.hint}
            </div>
          )}
        </div>
      </Host>
    );
  }
}
