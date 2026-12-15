import { Component, Element, Host, h, Listen, Prop, Watch } from '@stencil/core';
import { describedBy, dispatchChange, uniqueId } from '../../utils/form-field';

type Checkbox = HTMLLkCheckboxElement;

/**
 * Groups related `lk-checkbox` elements under a shared label, hint and error message, and
 * manages them as one value.
 *
 * Renders a native `fieldset` with a `legend`, so assistive technology announces the group and its
 * label. The group is not form-associated itself: each checked checkbox submits its own `value`
 * under the group's `name` (read it with `FormData.getAll`). Checkboxes stay separate tab stops, as
 * is usual for checkbox groups.
 *
 * Because a `<fieldset disabled>` inside the shadow root can't reach checkboxes in the light DOM,
 * the group applies `disabled`, `name`, `required` and the invalid state to its checkboxes itself,
 * and undoes only what it applied, so a checkbox's own settings are kept.
 *
 * Events: inside a group, the checkboxes' own `change` events don't reach anything (the group stops
 * them while they travel down to the checkbox). Instead the group emits a single `change`, with
 * the array of checked values as `detail`. Listen on the group, not on its checkboxes.
 *
 * @slot - `lk-checkbox` elements. Give each a distinct `value`.
 * @part options - The wrapper around the checkboxes.
 */
@Component({
  tag: 'lk-checkbox-group',
  styleUrl: 'lk-checkbox-group.scss',
  shadow: true,
})
export class LkCheckboxGroup {
  @Element() host!: HTMLElement;

  /** Visible label of the group (the fieldset legend). */
  @Prop() label = '';

  /** Helper text shown below the checkboxes. */
  @Prop() hint = '';

  /** Error message. Setting it marks the checkboxes invalid and shows the message. */
  @Prop() error = '';

  /** Name applied to every checkbox that has none of its own. */
  @Prop() name = '';

  /** Values of the checked checkboxes. Set it to check checkboxes by value. */
  @Prop({ mutable: true }) value: string[] = [];

  /** Disables every checkbox in the group. */
  @Prop({ reflect: true }) disabled = false;

  /** Requires at least one checkbox to be checked before the form can be submitted. */
  @Prop({ reflect: true }) required = false;

  /** Marks the checkboxes invalid without a message, e.g. when the message is shown elsewhere. */
  @Prop({ reflect: true }) invalid = false;

  /** Lay the checkboxes out in a column or a wrapping row. */
  @Prop({ reflect: true }) direction: 'vertical' | 'horizontal' = 'vertical';

  // What the group itself applied, so it can undo exactly that and nothing the author set.
  private readonly disabledByGroup = new WeakSet<Checkbox>();
  private readonly invalidByGroup = new WeakSet<Checkbox>();
  private readonly requiredByGroup = new WeakSet<Checkbox>();
  private readonly namedByGroup = new WeakSet<Checkbox>();

  private readonly legendId = uniqueId('lk-checkbox-group-legend');
  private readonly hintId = uniqueId('lk-checkbox-group-hint');
  private readonly errorId = uniqueId('lk-checkbox-group-error');

  private get checkboxes(): Checkbox[] {
    return Array.from(this.host.children).filter(
      (child): child is Checkbox => child.tagName === 'LK-CHECKBOX',
    );
  }

  /** Value of a checkbox, also before it has been upgraded and its property exists. */
  private boxValue(box: Checkbox): string {
    return box.value ?? box.getAttribute('value') ?? 'on';
  }

  private isChecked(box: Checkbox): boolean {
    // Once upgraded the property is the truth; the reflected attribute lags behind it until the
    // next render. Only a checkbox that isn't upgraded yet has no property to read.
    return typeof box.checked === 'boolean' ? box.checked : box.hasAttribute('checked');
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
  @Watch('name')
  flagsChanged() {
    this.applyFlags();
  }

  private form: HTMLFormElement | null = null;

  connectedCallback() {
    // `form.reset()` unchecks the checkboxes without any change event, so the group re-reads them.
    this.form = this.host.closest('form');
    this.form?.addEventListener('reset', this.handleFormReset);
  }

  disconnectedCallback() {
    this.form?.removeEventListener('reset', this.handleFormReset);
    this.form = null;
  }

  componentWillLoad() {
    if (this.value.length > 0) this.applyValue();
    else this.value = this.checkedValues();
    this.applyFlags();
  }

  // Capture phase: this runs before the checkbox's own listeners and any listener on the group, so
  // stopPropagation() really keeps the checkbox's event from reaching them (a bubble-phase
  // listener on the group could not stop other listeners on the same element).
  @Listen('change', { capture: true })
  handleChange(ev: Event) {
    // The group's own re-dispatch, below, also reaches this listener.
    if (ev.target === this.host) return;
    if (!this.checkboxes.includes(ev.target as Checkbox)) return;
    ev.stopPropagation();
    this.value = this.checkedValues();
    dispatchChange(this.host, this.value);
  }

  private checkedValues(): string[] {
    return this.checkboxes.filter((box) => this.isChecked(box)).map((box) => this.boxValue(box));
  }

  private applyValue() {
    for (const box of this.checkboxes) box.checked = this.value.includes(this.boxValue(box));
  }

  /** Sets a boolean property on the checkboxes, undoing only what the group set earlier. */
  private applyFlag(
    prop: 'disabled' | 'invalid' | 'required',
    on: boolean,
    tracked: WeakSet<Checkbox>,
  ) {
    for (const box of this.checkboxes) {
      if (on) {
        if (!box[prop]) {
          box[prop] = true;
          tracked.add(box);
        }
      } else if (tracked.has(box)) {
        box[prop] = false;
        tracked.delete(box);
      }
    }
  }

  private applyFlags() {
    this.applyFlag('disabled', this.disabled, this.disabledByGroup);
    this.applyFlag('invalid', this.invalid || this.error !== '', this.invalidByGroup);
    // "Required" means at least one: only while none is checked are the checkboxes required, so
    // the browser's own validation blocks the submit and clears as soon as one is checked.
    this.applyFlag(
      'required',
      this.required && this.checkedValues().length === 0,
      this.requiredByGroup,
    );
    for (const box of this.checkboxes) {
      // A checkbox that isn't upgraded yet has `name === undefined`, which counts as "no own name".
      const ownName = box.name !== undefined && box.name !== '' && !this.namedByGroup.has(box);
      if (this.name !== '' && !ownName) {
        box.name = this.name;
        this.namedByGroup.add(box);
      } else if (this.name === '' && this.namedByGroup.has(box)) {
        box.name = '';
        this.namedByGroup.delete(box);
      }
    }
  }

  // The checkboxes are reset after the `reset` event has been dispatched, so look at them after that.
  private handleFormReset = () => {
    setTimeout(() => this.handleSlotChange(), 0);
  };

  private handleSlotChange = () => {
    this.value = this.checkedValues();
    this.applyFlags();
  };

  render() {
    return (
      <Host>
        <fieldset
          class="group"
          aria-describedby={describedBy([
            this.hint !== '' && this.hintId,
            this.error !== '' && this.errorId,
          ])}
        >
          {this.label !== '' && (
            <legend class="legend" id={this.legendId}>
              {this.label}
              {this.required && (
                <span class="required-mark" aria-hidden="true">
                  {' '}
                  *
                </span>
              )}
            </legend>
          )}
          <div class="options" part="options">
            <slot onSlotchange={this.handleSlotChange} />
          </div>
          {this.hint !== '' && (
            <div class="hint" id={this.hintId}>
              {this.hint}
            </div>
          )}
          {/* Always rendered so assistive technology announces the message when it appears. */}
          <div class="error" id={this.errorId} aria-live="polite">
            {this.error}
          </div>
        </fieldset>
      </Host>
    );
  }
}
