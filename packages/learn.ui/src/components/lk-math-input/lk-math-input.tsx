import {
  AttachInternals,
  Component,
  Element,
  Host,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import {
  defined,
  describedBy,
  dispatchChange,
  FormField,
  syncValidity,
  uniqueId,
} from '../../utils/form-field';
import { decimalCommaHint } from '../../utils/math/edit';
import { MathSyntaxError } from '../../utils/math/errors';
import type { KeyPage, KeyPressDetail, LayoutPreset } from '../../utils/math/keys';
import { elementLocale, LEXICONS, type MathLocale } from '../../utils/math/locales';
import { parse } from '../../utils/math/parser';
import { toSpeech } from '../../utils/math/to-speech';

/** What the field knows about its text: how it reads aloud, or why it can't be read. */
interface Reading {
  value: string;
  locale: MathLocale;
  speech?: string;
  error?: MathSyntaxError;
}

/** The parts of the keyboard that the field passes on, so a page can style them from outside. */
const KEYBOARD_PARTS =
  'keys,page-tabs,page-tab,suggestions,page,row,key,key-digit,key-operator,key-function,key-letter,key-control,status';

/**
 * A form field for a formula or a number: a text field in the `lk-math` syntax, a live preview of
 * what it says, and an on-screen keyboard for phones and tablets that writes valid syntax.
 *
 * Form-associated like `lk-input`: the value is submitted with the surrounding `<form>`, the field
 * takes part in constraint validation (`required`, and the formula must be readable) and follows
 * `form.reset()` and `<fieldset disabled>`. A formula that can't be read is not an error while it is
 * being typed (`x^` is on the way to `x^2`): the message shows when the field is left, on Enter and
 * on submit, and the preview then shows the text as typed with the unreadable part marked. Until
 * then the preview keeps the last formula that could be read, dimmed. The field is described by
 * what its value reads as, so a screen reader user can check it without hearing it after every key.
 *
 * The keyboard is an aid and never a gate: the field always takes a hardware keyboard, paste and
 * drop. Provide a `label` so the field has an accessible name. The parts of the keyboard
 * (`keys`, `key`, `status`, ...; see `lk-math-keyboard`) are passed on with `exportparts`.
 *
 * Events: the native `input` event bubbles out as usual; `change` is re-dispatched from the host
 * with the new value as `detail` when the field is left or Enter is pressed; `lk-key` bubbles up
 * from the keyboard.
 *
 * @part control - The inner `<input>` element.
 * @part label - The label.
 * @part required-mark - The "*" shown after the label when the field is required.
 * @part hint - The hint below the field.
 * @part error - The error message below the field.
 * @part preview - The typeset formula (or the text as typed, when it can't be read) below the field.
 * @part keyboard-toggle - The button that opens and closes the keyboard (`keyboard="auto"` with a mouse).
 * @part device-keyboard - The button that switches to the device's own keyboard and back.
 */
@Component({
  tag: 'lk-math-input',
  styleUrl: 'lk-math-input.scss',
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class LkMathInput {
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

  /** Current value: text in the `lk-math` syntax. */
  @Prop({ mutable: true }) value = '';

  /** Hint shown while the field is empty. Doesn't replace the label. */
  @Prop() placeholder = '';

  /** Disables the field: not focusable, not editable, and not submitted. */
  @Prop({ reflect: true }) disabled = false;

  /** Makes the value read-only. It stays focusable and is still submitted. */
  @Prop({ reflect: true }) readonly = false;

  /** Requires a value before the form can be submitted. Adds an indicator to the label. */
  @Prop({ reflect: true }) required = false;

  /** Marks the field invalid without a message, e.g. when the message is shown elsewhere. */
  @Prop({ reflect: true }) invalid = false;

  /**
   * When the on-screen keyboard shows. `auto`: with a touch screen as the main pointer it is shown
   * and the device's own keyboard stays away; with a mouse it is behind a "Keyboard" button.
   * `always` shows it for both, `never` leaves a plain formula field with a preview.
   */
  @Prop() keyboard: 'auto' | 'always' | 'never' = 'auto';

  /**
   * Whether the keyboard is open when `keyboard` is `auto` and the pointer is a mouse. The "Keyboard"
   * button changes it.
   */
  @Prop({ reflect: true, mutable: true }) keyboardOpen = false;

  /** The keys of the keyboard, as in `lk-math-keyboard`: a preset name, or your own pages as a property. */
  @Prop() layout: LayoutPreset | KeyPage[] = 'full';

  /** Ids of keys to leave out of the keyboard, as in `lk-math-keyboard`. */
  @Prop() disabledKeys: string | string[] = [];

  /** Whether the keyboard has its row of suggested keys. */
  @Prop() suggestions = true;

  /** Shows the typeset formula below the field. */
  @Prop() preview = true;

  /** How the preview is typeset, as in `lk-math`. */
  @Prop() display: 'inline' | 'block' = 'inline';

  /**
   * Language of the keyboard, the spoken form and the hints. Defaults to the `lang` of the closest
   * element that has one, up to the document's; languages without words use English.
   */
  @Prop() locale?: MathLocale;

  /** What the Enter key of the device's own keyboard says. Enter submits the surrounding form. */
  @Prop() enterkeyhint: 'done' | 'go' | 'next' | 'send' = 'done';

  /** True while an ancestor `<fieldset disabled>` disables the field. */
  @State() formDisabled = false;
  /** The main pointer is a finger (read once, when the field loads). */
  @State() coarse = false;
  /** The learner switched to the device's own keyboard. */
  @State() deviceKeyboard = false;
  /** The field was left, or submitted, since the last edit: a syntax error may show now. */
  @State() checked = false;
  /** The decimal comma hint; set when the field is left, empty when it doesn't apply. */
  @State() decimalHint = '';

  private control: HTMLInputElement | undefined;
  private initialValue = '';
  private committed = '';
  private reading: Reading | undefined;
  private lastReadable = '';
  private readonly controlId = uniqueId('lk-math-input');
  private readonly hintId = uniqueId('lk-math-input-hint');
  private readonly errorId = uniqueId('lk-math-input-error');
  private readonly spokenId = uniqueId('lk-math-input-spoken');
  private readonly panelId = uniqueId('lk-math-input-keyboard');

  @Watch('value')
  valueChanged(value: string) {
    this.internals?.setFormValue?.(value);
    // Programmatic changes: bring the control up to date now, so validity is right at once.
    if (this.control && this.control.value !== value) this.control.value = value;
    this.sync();
  }

  @Watch('required')
  requiredChanged() {
    if (this.control) this.control.required = this.required;
    this.sync();
  }

  componentWillLoad() {
    this.initialValue = this.value;
    this.committed = this.value;
    this.internals?.setFormValue?.(this.value);
    // Read before the first render, so `inputmode` is right from the start.
    this.coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  }

  componentDidRender() {
    this.sync();
  }

  /** Form lifecycle: `form.reset()` restores the initial value. */
  formResetCallback() {
    this.value = this.initialValue;
    this.committed = this.initialValue;
    this.checked = false;
    this.decimalHint = '';
  }

  /** Form lifecycle: an ancestor `<fieldset disabled>` toggles the disabled state. */
  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  /** Form lifecycle: the browser restores a value, e.g. after navigating back. */
  formStateRestoreCallback(state: string | File | FormData | null) {
    if (typeof state === 'string') this.value = state;
  }

  /** A submit that finds the field invalid shows why. */
  @Listen('invalid')
  showProblems() {
    this.checked = true;
  }

  /** Leaving the whole field commits the value, whichever way the text got there. */
  @Listen('focusout')
  leave(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && (next === this.host || this.host.contains(next))) return;
    this.commit();
  }

  /** The Enter key of the keyboard commits and submits, like Enter in a text field. */
  @Listen('lk-key')
  keyPressed(event: CustomEvent<KeyPressDetail>) {
    if (event.detail.action.type === 'enter') this.enter();
  }

  private locale_(): MathLocale {
    return elementLocale(this.host, this.locale);
  }

  /** What the text reads as, kept until the text or the language changes. */
  private read(): Reading {
    const locale = this.locale_();
    const cached = this.reading;
    if (cached && cached.value === this.value && cached.locale === locale) return cached;
    const next: Reading = { value: this.value, locale };
    if (this.value.trim() === '') {
      this.lastReadable = '';
    } else {
      try {
        const tree = parse(this.value);
        next.speech = toSpeech(tree, locale);
        this.lastReadable = this.value;
      } catch (error) {
        if (!(error instanceof MathSyntaxError)) throw error;
        next.error = error;
      }
    }
    this.reading = next;
    return next;
  }

  /** The message that makes the field invalid: the app's own, else the one of the parser. */
  private problem(): string {
    return this.error || this.read().error?.message || '';
  }

  private sync() {
    syncValidity(this.internals, this.control, this.problem());
  }

  /** The value is final for now: the field was left, or Enter was pressed. */
  private commit() {
    this.checked = true;
    const found = decimalCommaHint(this.value);
    this.decimalHint = found
      ? LEXICONS[this.locale_()].keyboard.decimalCommaHint(found.example)
      : '';
    if (this.value !== this.committed) {
      this.committed = this.value;
      dispatchChange(this.host, this.value);
    }
  }

  private enter() {
    this.commit();
    this.sync();
    this.internals?.form?.requestSubmit();
  }

  private handleInput = (ev: Event) => {
    this.value = (ev.target as HTMLInputElement).value;
    this.checked = false;
    // Synchronous, not deferred to the next render: Enter right after the last key must see it.
    this.sync();
  };

  private handleChange = (ev: Event) => {
    this.value = (ev.target as HTMLInputElement).value;
    this.commit();
  };

  private handleKeyDown = (ev: KeyboardEvent) => {
    if (ev.key !== 'Enter' || ev.isComposing) return;
    ev.preventDefault();
    this.enter();
  };

  private keyboardShown(): boolean {
    if (this.keyboard === 'never') return false;
    if (this.keyboard === 'always') return true;
    return this.coarse || this.keyboardOpen;
  }

  private preview_() {
    const reading = this.read();
    if (!this.preview || this.value.trim() === '') return null;
    if (reading.error && this.checked) {
      const at = Math.min(reading.error.position, this.value.length);
      return (
        <div class="preview is-raw" part="preview">
          {this.value.slice(0, at)}
          <span class="at">{this.value.slice(at) || '…'}</span>
        </div>
      );
    }
    const stale = reading.error !== undefined;
    const shown = stale ? this.lastReadable : this.value;
    if (shown === '') return null;
    return (
      <div class={{ preview: true, 'is-stale': stale }} part="preview">
        <lk-math expression={shown} display={this.display} locale={reading.locale} />
      </div>
    );
  }

  render() {
    const disabled = this.disabled || this.formDisabled;
    const reading = this.read();
    const words = LEXICONS[reading.locale].keyboard;
    const message = this.error || (this.checked ? (reading.error?.message ?? '') : '');
    const invalid = this.invalid || message !== '';
    const hint = [this.hint, this.decimalHint].filter(Boolean).join(' ');
    const shown = this.keyboardShown();
    const spoken = reading.speech ? words.spoken(reading.speech) : '';
    return (
      <Host exportparts={KEYBOARD_PARTS}>
        <FormField
          label={this.label}
          hint={hint}
          error={message}
          required={this.required}
          controlId={this.controlId}
          hintId={this.hintId}
          errorId={this.errorId}
        >
          <input
            ref={(el) => {
              this.control = el;
            }}
            class={{ control: true, 'is-invalid': invalid }}
            part="control"
            id={this.controlId}
            type="text"
            value={this.value}
            disabled={disabled}
            readOnly={this.readonly}
            required={this.required}
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            enterKeyHint={this.enterkeyhint}
            {...defined({
              placeholder: this.placeholder || undefined,
              // The device's own keyboard stays away while ours is shown, unless asked for.
              inputmode: shown && !this.deviceKeyboard ? 'none' : undefined,
              'aria-invalid': invalid ? 'true' : undefined,
              'aria-describedby': describedBy([
                hint !== '' && this.hintId,
                message !== '' && this.errorId,
                spoken !== '' && this.spokenId,
              ]),
            })}
            onInput={this.handleInput}
            onChange={this.handleChange}
            onKeyDown={this.handleKeyDown}
          />
          {this.preview_()}
        </FormField>
        {spoken !== '' && (
          <span class="spoken" id={this.spokenId}>
            {spoken}
          </span>
        )}
        {this.keyboard === 'auto' && !this.coarse && (
          <button
            type="button"
            class="toggle"
            part="keyboard-toggle"
            disabled={disabled}
            aria-expanded={this.keyboardOpen ? 'true' : 'false'}
            aria-controls={this.keyboardOpen ? this.panelId : undefined}
            onClick={() => {
              this.keyboardOpen = !this.keyboardOpen;
            }}
          >
            {words.toggle}
          </button>
        )}
        {shown && (
          <div class="panel" id={this.panelId}>
            <lk-math-keyboard
              for={this.controlId}
              layout={this.layout}
              disabledKeys={this.disabledKeys}
              suggestions={this.suggestions}
              locale={reading.locale}
              disabled={disabled || this.readonly}
              exportparts={KEYBOARD_PARTS}
            />
            <button
              type="button"
              class="toggle"
              part="device-keyboard"
              disabled={disabled}
              aria-pressed={this.deviceKeyboard ? 'true' : 'false'}
              onClick={() => {
                this.deviceKeyboard = !this.deviceKeyboard;
                if (this.deviceKeyboard) this.control?.focus();
              }}
            >
              {words.deviceKeyboard}
            </button>
          </div>
        )}
      </Host>
    );
  }
}
