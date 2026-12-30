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
import { LEXICONS, MathSyntaxError, parse, toSpeech } from '@uxf8/learn.expr';
import {
  defined,
  describedBy,
  dispatchChange,
  FormField,
  syncValidity,
  uniqueId,
} from '../../utils/form-field';
import { decimalCommaHint } from '../../utils/math/edit';
import { KEYBOARD_WORDS } from '../../utils/math/keyboard-words';
import type { KeyPage, KeyPressDetail, LayoutPreset } from '../../utils/math/keys';
import { elementLocale, type MathLocale } from '../../utils/math/locale';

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

// Material Symbols "keyboard" and "keyboard_hide" (weight 300), Apache License 2.0.
const KEYBOARD_ICON =
  'M4.31,18.5q-0.76,0-1.28-0.52T2.5,16.69V7.31q0-0.76 0.52-1.28T4.31,5.5H19.69q0.76,0 1.28,0.52T21.5,7.31v9.38q0,0.76-0.52,1.28T19.69,18.5H4.31Zm0-1.5H19.69q0.12,0 0.21-0.1T20,16.69V7.31q0-0.12-0.1-0.21T19.69,7H4.31Q4.19,7 4.1,7.1T4,7.31v9.38q0,0.12 0.1,0.21T4.31,17Zm3.81-1.12h7.77V14.12H8.12v1.77Zm-3-3H6.88V11.12H5.12v1.77Zm3,0H9.88V11.12H8.12v1.77Zm3,0h1.77V11.12H11.12v1.77Zm3,0h1.77V11.12H14.12v1.77Zm3,0h1.77V11.12H17.12v1.77Zm-12-3H6.88V8.12H5.12V9.88Zm3,0H9.88V8.12H8.12V9.88Zm3,0h1.77V8.12H11.12V9.88Zm3,0h1.77V8.12H14.12V9.88Zm3,0h1.77V8.12H17.12V9.88ZM4,17q0,0 0-0.1t0-0.21V7.31Q4,7.19 4,7.1T4,7T4,7.1T4,7.31v9.38q0,0.12 0,0.21T4,17Z';
const KEYBOARD_HIDE_ICON =
  'M12,22.42L8.46,18.88h7.08L12,22.42ZM4.31,16.5q-0.76,0-1.28-0.52T2.5,14.69V5.31q0-0.76 0.52-1.28T4.31,3.5H19.69q0.76,0 1.28,0.52T21.5,5.31v9.38q0,0.76-0.52,1.28T19.69,16.5H4.31Zm0-1.5H19.69q0.12,0 0.21-0.1T20,14.69V5.31q0-0.12-0.1-0.21T19.69,5H4.31Q4.19,5 4.1,5.1T4,5.31v9.38q0,0.12 0.1,0.21T4.31,15Zm3.81-1.12h7.77V12.12H8.12v1.77Zm-3-3H6.88V9.12H5.12v1.77Zm3,0H9.88V9.12H8.12v1.77Zm3,0h1.77V9.12H11.12v1.77Zm3,0h1.77V9.12H14.12v1.77Zm3,0h1.77V9.12H17.12v1.77Zm-12-3H6.88V6.12H5.12V7.88Zm3,0H9.88V6.12H8.12V7.88Zm3,0h1.77V6.12H11.12V7.88Zm3,0h1.77V6.12H14.12V7.88Zm3,0h1.77V6.12H17.12V7.88ZM4,15q0,0 0-0.1t0-0.21V5.31Q4,5.19 4,5.1T4,5T4,5.1T4,5.31v9.38q0,0.12 0,0.21T4,15Z';

const keepFocus = (event: Event) => event.preventDefault();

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
 * `keyboard-placement="docked"` takes the keyboard out of the page's flow: it lies over the bottom of
 * the viewport, so nothing on the page moves when it opens or closes. With a finger it is there while
 * the field has focus; with a mouse an icon button in the field opens and closes it (Escape closes it
 * too). It is away while the field is read-only or disabled, and the field is scrolled clear of it if
 * the page can scroll that far.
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
 *   With `keyboard-placement="docked"` it is an icon button inside the control.
 * @part dock - With `keyboard-placement="docked"`: the panel at the bottom of the viewport.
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

  /**
   * Where the keyboard is. `inline`: below the field, in the flow of the page. `docked`: over the
   * bottom of the viewport.
   */
  @Prop({ reflect: true }) keyboardPlacement: 'inline' | 'docked' = 'inline';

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
  /** The focus is somewhere in the field or its keyboard. */
  @State() focused = false;
  /** The field was left, or submitted, since the last edit: a syntax error may show now. */
  @State() checked = false;
  /** The decimal comma hint; set when the field is left, empty when it doesn't apply. */
  @State() decimalHint = '';

  private control: HTMLInputElement | undefined;
  private dock: HTMLElement | undefined;
  private dockShown = false;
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
    this.raise();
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

  @Listen('focusin')
  enterField() {
    this.focused = true;
  }

  /** Escape, on a key or in the field, puts a docked keyboard that the button opened away. */
  @Listen('lk-keyboard-exit')
  closeDock() {
    if (this.keyboardPlacement === 'docked') this.keyboardOpen = false;
  }

  /** Leaving the whole field commits the value, whichever way the text got there. */
  @Listen('focusout')
  leave(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && (next === this.host || this.host.contains(next))) return;
    this.focused = false;
    // A docked keyboard starts again with our own keys at the next visit: its button for that is gone.
    if (this.keyboardPlacement === 'docked') this.deviceKeyboard = false;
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
    this.decimalHint = found ? KEYBOARD_WORDS[this.locale_()].decimalCommaHint(found.example) : '';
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

  private toggle = () => {
    this.keyboardOpen = !this.keyboardOpen;
  };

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
    if (ev.key === 'Escape') this.closeDock();
    if (ev.key !== 'Enter' || ev.isComposing) return;
    ev.preventDefault();
    this.enter();
  };

  private keyboardShown(): boolean {
    if (this.keyboard === 'never') return false;
    const docked = this.keyboardPlacement === 'docked';
    // Over the page, keys that can write nothing would only hide it.
    if (docked && (this.readonly || this.disabled || this.formDisabled)) return false;
    if (this.keyboard === 'always') return true;
    // A finger has no button: a docked keyboard comes and goes with the focus.
    if (this.coarse) return docked ? this.focused : true;
    return this.keyboardOpen;
  }

  /** Shows a docked keyboard in the top layer, so that no ancestor can clip or move it. */
  private raise() {
    const dock = this.dock;
    if (!dock) {
      this.dockShown = false;
      return;
    }
    if (this.dockShown) return;
    this.dockShown = true;
    dock.showPopover?.();
    // The browser scrolls as far as the page allows; nothing is added to the page for it.
    if (this.host.scrollIntoView) {
      this.host.style.scrollMarginBlockEnd = `${dock.offsetHeight}px`;
      this.host.scrollIntoView({ block: 'nearest' });
    }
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
    const words = KEYBOARD_WORDS[reading.locale];
    const message = this.error || (this.checked ? (reading.error?.message ?? '') : '');
    const invalid = this.invalid || message !== '';
    const hint = [this.hint, this.decimalHint].filter(Boolean).join(' ');
    const shown = this.keyboardShown();
    const docked = this.keyboardPlacement === 'docked';
    const hasToggle = this.keyboard === 'auto' && !this.coarse;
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
          <div class="field">
            <input
              ref={(el) => {
                this.control = el;
              }}
              class={{ control: true, 'is-invalid': invalid, 'has-toggle': docked && hasToggle }}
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
            {docked && hasToggle && (
              <button
                type="button"
                class="icon-toggle"
                part="keyboard-toggle"
                disabled={disabled || this.readonly}
                aria-label={words.toggle}
                aria-expanded={shown ? 'true' : 'false'}
                aria-controls={shown ? this.panelId : undefined}
                onClick={this.toggle}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                  <path d={shown ? KEYBOARD_HIDE_ICON : KEYBOARD_ICON} />
                </svg>
              </button>
            )}
          </div>
          {this.preview_()}
        </FormField>
        {spoken !== '' && (
          <span class="spoken" id={this.spokenId}>
            {spoken}
          </span>
        )}
        {!docked && hasToggle && (
          <button
            type="button"
            class="toggle"
            part="keyboard-toggle"
            disabled={disabled}
            aria-expanded={this.keyboardOpen ? 'true' : 'false'}
            aria-controls={this.keyboardOpen ? this.panelId : undefined}
            onClick={this.toggle}
          >
            {words.toggle}
          </button>
        )}
        {shown && (
          <div
            class={{ panel: true, dock: docked }}
            id={this.panelId}
            ref={(el) => {
              this.dock = docked ? el : undefined;
            }}
            // A press beside a key must not take the focus, which would put the keyboard away.
            {...defined(
              docked
                ? {
                    part: 'dock',
                    popover: 'manual',
                    onPointerDown: keepFocus,
                    onMouseDown: keepFocus,
                  }
                : {},
            )}
          >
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
