import { AttachInternals, Component, Element, Host, h, Prop, State, Watch } from '@stencil/core';
import {
  defined,
  describedBy,
  dispatchChange,
  FormField,
  syncValidity,
  uniqueId,
} from '../../utils/form-field';
import {
  flattenOptions,
  hasEmptyOption,
  type OptionItem,
  parseOptions,
  type SelectItem,
} from '../../utils/select-options';

/**
 * A drop-down for choosing one option from a list, with a label, an optional hint and an error
 * message.
 *
 * Author the options as `<option>` (and `<optgroup>`) children, as for a native select. The
 * component renders a native `<select>` in its shadow root, so the platform's keyboard handling,
 * type-ahead, accessibility semantics and mobile pickers all apply. It keeps its options up to date
 * when the children change.
 *
 * Form-associated like `lk-input`: the selected value is submitted with the surrounding `<form>`,
 * `required` takes part in constraint validation, and it follows `form.reset()` and
 * `<fieldset disabled>`. Provide a `label` so the field has an accessible name. Only single
 * selection is supported.
 *
 * Events: the native `input` event bubbles out as usual; `change` is re-dispatched from the host
 * with the selected value as `detail`.
 *
 * @slot - `<option>` and `<optgroup>` elements.
 * @part control - The inner `<select>` element.
 * @part chevron - The arrow that replaces the browser's own.
 * @part label - The label.
 * @part required-mark - The "*" shown after the label when the select is required.
 * @part hint - The hint below the field.
 * @part error - The error message below the field.
 */
@Component({
  tag: 'lk-select',
  styleUrl: 'lk-select.scss',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class LkSelect {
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

  /**
   * Value of the selected option, or an empty string when none is selected. A value that matches
   * no option is kept and shows as blank, rather than being cleared: options often load after the
   * value is set.
   */
  @Prop({ mutable: true }) value = '';

  /**
   * Text shown while nothing is selected. If there is no option with an empty value, a placeholder
   * option is added in front (blank if this is empty), so a required select blocks the form until
   * the user chooses.
   */
  @Prop() placeholder = '';

  /** Disables the field: not focusable, not changeable, and not submitted. */
  @Prop({ reflect: true }) disabled = false;

  /** Prevents changes. It stays focusable and is still submitted. */
  @Prop({ reflect: true }) readonly = false;

  /** Requires a selection before the form can be submitted. Adds an indicator to the label. */
  @Prop({ reflect: true }) required = false;

  /** Marks the field invalid without a message, e.g. when the message is shown elsewhere. */
  @Prop({ reflect: true }) invalid = false;

  /** The options and groups read from the light DOM. */
  @State() items: SelectItem[] = [];

  /** True while an ancestor `<fieldset disabled>` disables the field. */
  @State() formDisabled = false;

  private control: HTMLSelectElement | undefined;
  private initialValue = '';
  private observer: MutationObserver | undefined;
  private readonly controlId = uniqueId('lk-select');
  private readonly hintId = uniqueId('lk-select-hint');
  private readonly errorId = uniqueId('lk-select-error');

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
    if (this.control) this.control.required = this.required;
    syncValidity(this.internals, this.control, this.error);
  }

  connectedCallback() {
    // The options are light-DOM children, so watch them (also their text and attributes).
    if (typeof MutationObserver === 'undefined') return;
    this.observer = new MutationObserver(() => this.readItems());
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'label', 'disabled', 'selected'],
    });
  }

  disconnectedCallback() {
    this.observer?.disconnect();
    this.observer = undefined;
  }

  componentWillLoad() {
    this.readItems();
    // Like a native select, an option marked `selected` provides the initial value.
    if (this.value === '') {
      const preselected = flattenOptions(this.items).find((option) => option.selected);
      if (preselected) this.value = preselected.value;
    }
    this.initialValue = this.value;
    this.internals?.setFormValue?.(this.value);
  }

  componentDidRender() {
    // The options may have changed under the current value.
    if (this.control && this.control.value !== this.value) this.control.value = this.value;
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

  private readItems() {
    const items = parseOptions(Array.from(this.host.children));
    // Skip the re-render when nothing relevant changed.
    if (JSON.stringify(items) !== JSON.stringify(this.items)) this.items = items;
  }

  private handleInput = (ev: Event) => {
    if (this.revertIfReadonly()) return;
    this.value = (ev.target as HTMLSelectElement).value;
    // Synchronous, not deferred to the next render: submitting right after choosing must see the
    // up-to-date validity.
    syncValidity(this.internals, this.control, this.error);
  };

  /**
   * A select has no read-only mode. Mouse and keyboard are blocked below, but a change can still
   * arrive another way (assistive technology, a touch picker, code that sets the value and fires
   * events), so undo it here. Returns whether it did.
   */
  private revertIfReadonly(): boolean {
    if (!this.readonly || !this.control) return false;
    this.control.value = this.value;
    return true;
  }

  private handleChange = (ev: Event) => {
    if (this.revertIfReadonly()) return;
    this.value = (ev.target as HTMLSelectElement).value;
    dispatchChange(this.host, this.value);
  };

  /** Keeps a read-only select from opening with the mouse. */
  private handleMouseDown = (ev: MouseEvent) => {
    if (!this.readonly) return;
    ev.preventDefault();
    this.control?.focus();
  };

  /** Keeps a read-only select from opening or changing with the keyboard; Tab still works. */
  private handleKeyDown = (ev: KeyboardEvent) => {
    if (this.readonly && ev.key !== 'Tab') ev.preventDefault();
  };

  private renderOption = (option: OptionItem) => (
    <option value={option.value} disabled={option.disabled}>
      {option.label}
    </option>
  );

  render() {
    const disabled = this.disabled || this.formDisabled;
    const invalid = this.invalid || this.error !== '';
    // Without an empty option there would be no way to show "nothing selected" (a native select
    // silently selects its first option), and a required select could never be empty.
    const addBlankOption = this.placeholder !== '' || !hasEmptyOption(this.items);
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
          <div class="select">
            <select
              ref={(el) => {
                this.control = el;
              }}
              class={{
                control: true,
                'is-invalid': invalid,
                'is-placeholder': this.value === '',
                'is-readonly': this.readonly,
              }}
              part="control"
              id={this.controlId}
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
              onInput={this.handleInput}
              onChange={this.handleChange}
              onMouseDown={this.handleMouseDown}
              onKeyDown={this.handleKeyDown}
            >
              {addBlankOption && (
                <option value="" disabled hidden>
                  {this.placeholder}
                </option>
              )}
              {this.items.map((item) =>
                item.kind === 'group' ? (
                  <optgroup label={item.label} disabled={item.disabled}>
                    {item.options.map(this.renderOption)}
                  </optgroup>
                ) : (
                  this.renderOption(item)
                ),
              )}
            </select>
            <span class="chevron" part="chevron" aria-hidden="true" />
          </div>
        </FormField>
        {/* Receives the author's <option> children; they are read and rendered by the component. */}
        <slot />
      </Host>
    );
  }
}
