import { AttachInternals, Component, Element, Host, h, Prop, State, Watch } from '@stencil/core';
import {
  defined,
  describedBy,
  dispatchChange,
  FormField,
  syncValidity,
  uniqueId,
} from '../../utils/form-field';

/**
 * A multi-line text field with a label, an optional hint and an error message.
 *
 * Form-associated like `lk-input`: the value is submitted with the surrounding `<form>`, the field
 * takes part in constraint validation (`required`, `minlength`, ...), and it follows `form.reset()`
 * and `<fieldset disabled>`. Provide a `label` so the field has an accessible name.
 *
 * Events: the native `input` event bubbles out of the field as usual; `change` is re-dispatched
 * from the host with the new value as `detail`, when the field loses focus after being edited.
 *
 * @part control - The inner `<textarea>` element.
 * @part label - The label.
 * @part required-mark - The "*" shown after the label when the field is required.
 * @part hint - The hint below the field.
 * @part error - The error message below the field.
 */
@Component({
  tag: 'lk-textarea',
  styleUrl: 'lk-textarea.scss',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class LkTextarea {
  @Element() host!: HTMLElement;
  @AttachInternals() internals!: ElementInternals;

  /** Visible label. Also the accessible name, so it should always be set. */
  @Prop() label = '';

  /** Helper text shown below the field. */
  @Prop() hint = '';

  /** Error message. Setting it marks the field invalid and shows the message. */
  @Prop() error = '';

  /**
   * Name under which the value is submitted with the form. Reflected, because the browser reads the
   * `name` attribute of a form-associated element, so setting the property from code must set it.
   */
  @Prop({ reflect: true }) name = '';

  /** Current value. */
  @Prop({ mutable: true }) value = '';

  /** Hint shown while the field is empty. Doesn't replace the label. */
  @Prop() placeholder = '';

  /** Number of visible text lines. */
  @Prop({ reflect: true }) rows = 3;

  /** Whether the user can resize the field: `vertical` or `none`. */
  @Prop({ reflect: true }) resize: 'vertical' | 'none' = 'vertical';

  /** Disables the field: not focusable, not editable, and not submitted. */
  @Prop({ reflect: true }) disabled = false;

  /** Makes the value read-only. It stays focusable and is still submitted. */
  @Prop({ reflect: true }) readonly = false;

  /** Requires a value before the form can be submitted. Adds an indicator to the label. */
  @Prop({ reflect: true }) required = false;

  /** Marks the field invalid without a message, e.g. when the message is shown elsewhere. */
  @Prop({ reflect: true }) invalid = false;

  /** Browser autofill hint. */
  @Prop() autocomplete?: string;

  /** Minimum number of characters. */
  @Prop() minlength?: number;

  /** Maximum number of characters. */
  @Prop() maxlength?: number;

  /** True while an ancestor `<fieldset disabled>` disables the field. */
  @State() formDisabled = false;

  private control: HTMLTextAreaElement | undefined;
  private initialValue = '';
  private readonly controlId = uniqueId('lk-textarea');
  private readonly hintId = uniqueId('lk-textarea-hint');
  private readonly errorId = uniqueId('lk-textarea-error');

  @Watch('value')
  valueChanged(value: string) {
    this.internals?.setFormValue?.(value);
    // Programmatic changes: bring the control up to date now, rather than at the next render, so
    // that validity is correct if the form is submitted right away.
    if (this.control && this.control.value !== value) this.control.value = value;
    syncValidity(this.internals, this.control, this.error);
  }

  @Watch('required')
  requiredChanged() {
    // `required` can change from code (a checkbox group does this): validity must follow at once.
    if (this.control) this.control.required = this.required;
    syncValidity(this.internals, this.control, this.error);
  }

  componentWillLoad() {
    this.initialValue = this.value;
    this.internals?.setFormValue?.(this.value);
  }

  componentDidRender() {
    syncValidity(this.internals, this.control, this.error);
  }

  /** Form lifecycle: `form.reset()` restores the initial value. */
  formResetCallback() {
    this.value = this.initialValue;
  }

  /** Form lifecycle: an ancestor `<fieldset disabled>` toggles the disabled state. */
  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  /** Form lifecycle: the browser restores a value, e.g. after navigating back. */
  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state === 'string') this.value = state;
  }

  private handleInput = (ev: Event) => {
    this.value = (ev.target as HTMLTextAreaElement).value;
    // Synchronous, not deferred to the next render: submitting right after the last keystroke
    // must see the up-to-date validity.
    syncValidity(this.internals, this.control, this.error);
  };

  private handleChange = (ev: Event) => {
    this.value = (ev.target as HTMLTextAreaElement).value;
    dispatchChange(this.host, this.value);
  };

  render() {
    const disabled = this.disabled || this.formDisabled;
    const invalid = this.invalid || this.error !== '';
    return (
      <Host>
        <FormField
          label={this.label}
          hint={this.hint}
          error={this.error}
          required={this.required}
          controlId={this.controlId}
          hintId={this.hintId}
          errorId={this.errorId}
        >
          <textarea
            ref={(el) => {
              this.control = el;
            }}
            class={{ control: true, 'is-invalid': invalid }}
            part="control"
            id={this.controlId}
            rows={this.rows}
            value={this.value}
            disabled={disabled}
            readOnly={this.readonly}
            required={this.required}
            {...defined({
              placeholder: this.placeholder || undefined,
              'aria-invalid': invalid ? 'true' : undefined,
              'aria-describedby': describedBy([
                this.hint !== '' && this.hintId,
                this.error !== '' && this.errorId,
              ]),
              autocomplete: this.autocomplete,
              minLength: this.minlength,
              maxLength: this.maxlength,
            })}
            onInput={this.handleInput}
            onChange={this.handleChange}
          />
        </FormField>
      </Host>
    );
  }
}
