import { Component, Element, Host, h, Listen, Prop, Watch } from '@stencil/core';
import { GroupFrame, GroupSync } from '../../utils/choice-group';
import { dispatchChange, uniqueId } from '../../utils/form-field';

type Radio = HTMLLkRadioElement;

/** What the arrow keys do: the direction to move in the list of options. */
const ARROW_STEP: Record<string, 1 | -1> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

/**
 * A group of `lk-radio` options of which exactly one can be selected, under a shared label, hint
 * and error message.
 *
 * Renders a native `fieldset` with a `legend` and `role="radiogroup"`. Native radios only group
 * within one tree, and each `lk-radio` has its own shadow root, so the group provides the radio
 * behavior itself: one selected option at a time, a single tab stop (the selected option, or the
 * first one while none is selected), and arrow keys that move the selection between the options and
 * wrap around, skipping disabled ones.
 *
 * The group is not form-associated itself: the selected radio submits its `value` under the group's
 * `name`. `disabled`, `name`, `required` and the invalid state are applied to the radios by the
 * group, which undoes only what it applied.
 *
 * Events: inside a group, the radios' own `change` events don't reach anything (the group stops
 * them while they travel down to the radio). Instead the group emits a single `change`, with the
 * selected value as `detail`. Listen on the group, not on its radios.
 *
 * @slot - `lk-radio` elements. Give each a distinct `value`.
 * @part legend - The group label.
 * @part required-mark - The "*" shown after the legend when the group is required.
 * @part options - The wrapper around the radios.
 * @part hint - The hint below the options.
 * @part error - The error message below the options.
 */
@Component({
  tag: 'lk-radio-group',
  styleUrl: 'lk-radio-group.scss',
  shadow: true,
})
export class LkRadioGroup {
  @Element() host!: HTMLElement;

  /** Visible label of the group (the fieldset legend). */
  @Prop() label = '';

  /** Helper text shown below the options. */
  @Prop() hint = '';

  /** Error message. Setting it marks the radios invalid and shows the message. */
  @Prop() error = '';

  /** Name applied to every radio that has none of its own. */
  @Prop() name = '';

  /** Value of the selected radio, or an empty string when none is selected. */
  @Prop({ mutable: true }) value = '';

  /** Disables every radio in the group. */
  @Prop({ reflect: true }) disabled = false;

  /** Requires an option to be selected before the form can be submitted. */
  @Prop({ reflect: true }) required = false;

  /**
   * Prevents changes to the selection: the radios stay focusable and the value is still submitted.
   * Announced as read-only by assistive technology.
   */
  @Prop({ reflect: true }) readonly = false;

  /** Marks the radios invalid without a message, e.g. when the message is shown elsewhere. */
  @Prop({ reflect: true }) invalid = false;

  /** Lay the options out in a column or a wrapping row. */
  @Prop({ reflect: true }) direction: 'vertical' | 'horizontal' = 'vertical';

  private readonly sync = new GroupSync<Radio>();
  private readonly legendId = uniqueId('lk-radio-group-legend');
  private readonly hintId = uniqueId('lk-radio-group-hint');
  private readonly errorId = uniqueId('lk-radio-group-error');

  private get radios(): Radio[] {
    return Array.from(this.host.children).filter(
      (child): child is Radio => child.tagName === 'LK-RADIO',
    );
  }

  /** Value of a radio, also before it has been upgraded and its property exists. */
  private radioValue(radio: Radio): string {
    return radio.value ?? radio.getAttribute('value') ?? 'on';
  }

  /** The property is the truth once upgraded; the reflected attribute lags a render behind it. */
  private isChecked(radio: Radio): boolean {
    return typeof radio.checked === 'boolean' ? radio.checked : radio.hasAttribute('checked');
  }

  private isDisabled(radio: Radio): boolean {
    return typeof radio.disabled === 'boolean' ? radio.disabled : radio.hasAttribute('disabled');
  }

  @Watch('value')
  valueChanged() {
    this.applyValue();
    this.applyFlags();
  }

  @Watch('disabled')
  @Watch('invalid')
  @Watch('error')
  @Watch('required')
  @Watch('readonly')
  @Watch('name')
  flagsChanged() {
    this.applyFlags();
  }

  componentWillLoad() {
    if (this.value !== '') this.applyValue();
    else this.value = this.checkedValue();
    this.applyFlags();
  }

  /**
   * `form.reset()` resets each form-associated checkbox/radio without any change event; each one
   * signals when it is done, and the group looks at them again. After the last one has signalled the
   * group is in step with its children, synchronously (no deferral that could leave validity stale).
   */
  @Listen('lk-reset')
  handleChildReset(ev: Event) {
    if (!this.radios.includes(ev.target as Radio)) return;
    ev.stopPropagation();
    this.handleSlotChange();
  }

  // Capture phase: this runs before the radio's own listeners and any listener on the group, so
  // stopPropagation() really keeps the radio's event from reaching them.
  @Listen('change', { capture: true })
  handleChange(ev: Event) {
    // The group's own re-dispatch also reaches this listener.
    if (ev.target === this.host) return;
    const radio = ev.target as Radio;
    if (!this.radios.includes(radio)) return;
    ev.stopPropagation();
    this.value = this.radioValue(radio);
    dispatchChange(this.host, this.value);
  }

  @Listen('keydown')
  handleKeyDown(ev: KeyboardEvent) {
    const radio = ev.target as Radio;
    if (!this.radios.includes(radio)) return;
    let step = ARROW_STEP[ev.key];
    if (step === undefined) return;
    // The arrow keys belong to the group while a radio has focus; never scroll the page. A
    // read-only selection can't be changed with them.
    ev.preventDefault();
    if (this.readonly || radio.readonly === true) return;
    // In a right-to-left layout the horizontal arrows are mirrored, as with native radios.
    if (
      (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') &&
      typeof getComputedStyle === 'function' &&
      getComputedStyle(this.host).direction === 'rtl'
    ) {
      step = step === 1 ? -1 : 1;
    }
    const enabled = this.radios.filter((r) => !this.isDisabled(r) && r.readonly !== true);
    const index = enabled.indexOf(radio);
    const next = enabled[(index + step + enabled.length) % enabled.length];
    if (!next || next === radio) return;
    this.value = this.radioValue(next);
    void next.setFocus?.();
    dispatchChange(this.host, this.value);
  }

  private checkedValue(): string {
    const checked = this.radios.find((radio) => this.isChecked(radio));
    return checked ? this.radioValue(checked) : '';
  }

  /** Selects the radio with the group's value, and only that one. */
  private applyValue() {
    let found = false;
    for (const radio of this.radios) {
      const match = !found && this.value !== '' && this.radioValue(radio) === this.value;
      radio.checked = match;
      if (match) found = true;
    }
  }

  private applyFlags() {
    this.sync.apply(this.radios, {
      disabled: this.disabled,
      invalid: this.invalid || this.error !== '',
      // "Required" means one must be selected: only while none is are the radios required, so the
      // browser's own validation blocks the submit and clears as soon as one is selected.
      required: this.required && this.checkedValue() === '',
      readonly: this.readonly,
      name: this.name,
    });
    this.applyTabStops();
  }

  /** Roving tabindex: the selected radio is the one tab stop, or the first enabled one if none is. */
  private applyTabStops() {
    const enabled = this.radios.filter((radio) => !this.isDisabled(radio));
    const stop = enabled.find((radio) => this.isChecked(radio)) ?? enabled[0];
    for (const radio of this.radios) radio.tabbable = radio === stop;
  }

  private handleSlotChange = () => {
    this.value = this.checkedValue();
    this.applyFlags();
  };

  render() {
    return (
      <Host>
        <GroupFrame
          label={this.label}
          hint={this.hint}
          error={this.error}
          required={this.required}
          legendId={this.legendId}
          hintId={this.hintId}
          errorId={this.errorId}
          role="radiogroup"
          readonly={this.readonly}
          onSlotChange={this.handleSlotChange}
        />
      </Host>
    );
  }
}
