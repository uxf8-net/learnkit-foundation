import { AttachInternals, Component, Element, Host, h, Prop, State, Watch } from '@stencil/core';
import {
  defined,
  describedBy,
  dispatchChange,
  syncValidity,
  uniqueId,
} from '../../utils/form-field';

/**
 * A checkbox with a label, an optional hint and an error message, and an indeterminate state.
 *
 * Form-associated: when checked, `value` is submitted under `name` with the surrounding `<form>`;
 * `required` blocks submission until it is checked; it follows `form.reset()` and
 * `<fieldset disabled>`. The label is the `label` prop, or the slotted content for rich labels.
 * Several checkboxes can be wrapped in `lk-checkbox-group`.
 *
 * Events: the native `input` event bubbles out as usual; `change` is re-dispatched from the host
 * with the new `checked` state (a boolean) as `detail`.
 *
 * @slot - Label content, for labels that need markup. Combined with the `label` prop.
 * @part control - The inner `<input type="checkbox">` element (visually hidden; style `box` instead).
 * @part box - The visible box. Its `color` is the color of the tick or dash.
 * @part label - The label text.
 * @part required-mark - The "*" shown after the label when the checkbox is required.
 * @part hint - The hint below the checkbox.
 * @part error - The error message below the checkbox.
 */
@Component({
  tag: 'lk-checkbox',
  styleUrl: 'lk-checkbox.scss',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class LkCheckbox {
  @Element() host!: HTMLElement;
  @AttachInternals() internals!: ElementInternals;

  /** Visible label. Slotted content is shown after it. */
  @Prop() label = '';

  /** Helper text shown below the checkbox. */
  @Prop() hint = '';

  /** Error message. Setting it marks the checkbox invalid and shows the message. */
  @Prop() error = '';

  /**
   * Name under which `value` is submitted with the form, while checked. Reflected, because the
   * browser reads the `name` attribute of a form-associated element, so setting the property from
   * code (as `lk-checkbox-group` does) must set it.
   */
  @Prop({ reflect: true }) name = '';

  /** Value submitted with the form while checked. Also identifies the option in a group. */
  @Prop() value = 'on';

  /** Whether the checkbox is checked. */
  @Prop({ mutable: true, reflect: true }) checked = false;

  /**
   * Shows a mixed state, e.g. for a "select all" checkbox when only some options are checked.
   * Purely visual: it is cleared when the user toggles the checkbox, and `checked` decides what is submitted.
   */
  @Prop({ mutable: true, reflect: true }) indeterminate = false;

  /** Disables the checkbox: not focusable, not changeable, and not submitted. */
  @Prop({ reflect: true }) disabled = false;

  /** Prevents changes. It stays focusable and is still submitted. */
  @Prop({ reflect: true }) readonly = false;

  /** Requires the checkbox to be checked before the form can be submitted. */
  @Prop({ reflect: true }) required = false;

  /** Marks the checkbox invalid without a message, e.g. when the message is shown elsewhere. */
  @Prop({ reflect: true }) invalid = false;

  /** True while an ancestor `<fieldset disabled>` disables the checkbox. */
  @State() formDisabled = false;

  private control: HTMLInputElement | undefined;
  private initialChecked = false;
  private initialIndeterminate = false;
  private readonly controlId = uniqueId('lk-checkbox');
  private readonly hintId = uniqueId('lk-checkbox-hint');
  private readonly errorId = uniqueId('lk-checkbox-error');

  @Watch('checked')
  @Watch('value')
  stateChanged() {
    this.internals?.setFormValue?.(this.checked ? this.value : null);
    // Programmatic changes: bring the control up to date now, rather than at the next render, so
    // that validity is correct if the form is submitted right away.
    if (this.control && this.control.checked !== this.checked) this.control.checked = this.checked;
    syncValidity(this.internals, this.control, this.error);
  }

  @Watch('required')
  requiredChanged() {
    // `required` can change from code (a checkbox group does this): validity must follow at once.
    if (this.control) this.control.required = this.required;
    syncValidity(this.internals, this.control, this.error);
  }

  componentWillLoad() {
    this.initialChecked = this.checked;
    this.initialIndeterminate = this.indeterminate;
    this.internals?.setFormValue?.(this.checked ? this.value : null);
  }

  componentDidRender() {
    // `indeterminate` is a property of the native control, not an attribute.
    if (this.control) this.control.indeterminate = this.indeterminate;
    syncValidity(this.internals, this.control, this.error);
  }

  /** Form lifecycle: `form.reset()` restores the initial state. */
  formResetCallback() {
    this.checked = this.initialChecked;
    this.indeterminate = this.initialIndeterminate;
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
    // Native checkboxes have no read-only mode; cancelling the click keeps the state unchanged
    // for mouse, touch and keyboard alike.
    if (this.readonly) ev.preventDefault();
  };

  private handleChange = (ev: Event) => {
    this.checked = (ev.target as HTMLInputElement).checked;
    // A user toggle resolves a mixed state.
    this.indeterminate = false;
    syncValidity(this.internals, this.control, this.error);
    dispatchChange(this.host, this.checked);
  };

  render() {
    const disabled = this.disabled || this.formDisabled;
    const invalid = this.invalid || this.error !== '';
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
              type="checkbox"
              checked={this.checked}
              disabled={disabled}
              required={this.required}
              {...defined({
                'aria-invalid': invalid ? 'true' : undefined,
                'aria-readonly': this.readonly ? 'true' : undefined,
                'aria-describedby': describedBy([
                  this.hint !== '' && this.hintId,
                  this.error !== '' && this.errorId,
                ]),
              })}
              onClick={this.handleClick}
              onChange={this.handleChange}
            />
            <span class={{ box: true, 'is-invalid': invalid }} part="box" aria-hidden="true">
              <svg class="icon" viewBox="0 0 16 16" focusable="false" aria-hidden="true">
                <path class="tick" d="M3.5 8.5l3 3 6-7" />
                <path class="dash" d="M4 8h8" />
              </svg>
            </span>
            <span class="text" part="label">
              {this.label}
              <slot />
              {this.required && (
                <span class="required-mark" part="required-mark" aria-hidden="true">
                  {' '}
                  *
                </span>
              )}
            </span>
          </label>
          {this.hint !== '' && (
            <div class="hint" part="hint" id={this.hintId}>
              {this.hint}
            </div>
          )}
          {/* Always rendered so assistive technology announces the message when it appears. */}
          <div class="error" part="error" id={this.errorId} aria-live="polite">
            {this.error}
          </div>
        </div>
      </Host>
    );
  }
}
