import {
  Component,
  Element,
  Event,
  type EventEmitter,
  Host,
  h,
  Listen,
  Method,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { applyToField } from '../../utils/field-edit';
import { applyKey, type EditState, isEnabled } from '../../utils/math/edit';
import {
  type FieldState,
  KEYS,
  type Key,
  type KeyPage,
  type KeyPressDetail,
  keyName,
  type LayoutPreset,
  nameWithGlyph,
  pageGlyph,
  pageLabel,
  resolveLayout,
} from '../../utils/math/keys';
import {
  LEXICONS,
  MATH_LOCALES,
  type MathLocale,
  resolveMathLocale,
} from '../../utils/math/locales';
import { parse } from '../../utils/math/parser';
import { suggest } from '../../utils/math/suggest';
import { toSpeech } from '../../utils/math/to-speech';

/** Where the keyboard's focus is, as a roving tab stop: one id for the tabs, the suggestions and the keys. */
type StopId = string;

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

/** The events of a text field after which the keyboard looks at its text and selection again. */
const FIELD_EVENTS = ['input', 'select', 'keyup', 'pointerup', 'focus', 'blur'] as const;

/** Splits `"a b, c"` into its words. */
const words = (value: string | readonly string[]): string[] =>
  (typeof value === 'string' ? value.split(/[\s,]+/) : [...value]).filter(Boolean);

/**
 * A keyboard for math formulas, for typing in the syntax of `lk-math` without knowing it: digits, the
 * operators, a square root or a fraction as one key, letters, functions, Greek letters, and the keys every
 * keyboard has. A row of suggested keys follows what has been typed, and a key that would be a mistake at
 * the caret (a power after a plus sign) is dimmed.
 *
 * The keyboard has no text of its own. A press fires `lk-key`, and the detail tells what the text and the
 * selection become, so a field can apply it: give the keyboard the `value` and the selection the field
 * has, and set them again after every change. `lk-math-input` does all of this. To type into a native
 * `input` or `textarea` without writing code, set `for` to its id.
 *
 * It is one tab stop: Tab enters at the last key used, the arrow keys move over the keys, Home and End
 * go to the ends of a row, and Escape leaves for the field. A polite status line says what a key did
 * ("deleted square root"). The keys are named in words, in English or German, as the page's `lang` says.
 *
 * @part keys - The group around the whole keyboard.
 * @part page-tabs - The row of buttons that switch the page of keys.
 * @part page-tab - A button of that row. The current page has `aria-current`.
 * @part suggestions - The row of suggested keys.
 * @part page - The keys of the current page.
 * @part row - A row of keys, of a page or of the suggestions.
 * @part key - Every key.
 * @part key-digit - Digits and the decimal point.
 * @part key-operator - Operators, relations, powers, brackets and the other signs.
 * @part key-function - Functions, sums and integrals.
 * @part key-letter - Letters and Greek letters.
 * @part key-control - The space, arrow, delete, clear and enter keys.
 * @part status - The visually hidden line that says what a key did.
 */
@Component({
  tag: 'lk-math-keyboard',
  styleUrl: 'lk-math-keyboard.scss',
  shadow: true,
})
export class LkMathKeyboard {
  @Element() el!: HTMLElement;

  /**
   * Which keys: `numpad` (digits, the point, plus and minus), `basic` (school arithmetic and a few
   * letters), `algebra` (adds functions and relations) or `full` (everything the syntax can say). Set
   * the property to an array of pages (`{ id, label, keys }`, rows of keys) for a layout of your own.
   */
  @Prop() layout: LayoutPreset | KeyPage[] = 'full';

  /**
   * Keys to leave out, by id (`"sqrt fraction"`, or an array): they are not shown at all, because a
   * visibly unavailable key would give away that there is something to find. A page left without
   * keys disappears.
   */
  @Prop() disabledKeys: string | string[] = [];

  /** The id of the page of keys that is shown (`numbers`, `letters`, ...). The first page by default; it changes when a tab is pressed. */
  @Prop({ reflect: true, mutable: true }) page = '';

  /** Shows the row of suggested keys above the page. */
  @Prop() suggestions = true;

  /**
   * Language of the key names and messages. Defaults to the `lang` of the closest element that has
   * one, up to the document's; languages without words here use English.
   */
  @Prop() locale?: MathLocale;

  /** Makes every key inert. */
  @Prop({ reflect: true }) disabled = false;

  /** The text the keys are judged against: what the field holds now. Not needed with `for`. */
  @Prop() value = '';

  /** Where the caret or the selection starts in `value`; the end of the text if not set. Not needed with `for`. */
  @Prop() selectionStart?: number;

  /** Where the selection ends; the same as `selectionStart` if not set. Not needed with `for`. */
  @Prop() selectionEnd?: number;

  /**
   * The id of a native `input` or `textarea` (in the same document or shadow tree) to type into. The
   * keyboard then reads its text and selection and writes every key into it, with the same `input` event
   * as typing, unless a handler of `lk-key` calls `preventDefault`. It does not change the field's
   * `inputmode`.
   */
  @Prop() for?: string;

  /**
   * Fired when a key is pressed that does something at the caret. The detail has the `id` and `name` of
   * the key, its `action`, and the `result`: the `value` and selection the text becomes, and what was
   * `removed`. The event bubbles, crosses the shadow boundary and can be cancelled, which stops the
   * keyboard writing into the field named by `for`.
   */
  @Event({ eventName: 'lk-key', cancelable: true }) lkKey!: EventEmitter<KeyPressDetail>;

  /** Fired when another page of keys is shown. The detail is the `page` id. */
  @Event({ eventName: 'lk-page-change' }) lkPageChange!: EventEmitter<{ page: string }>;

  /** Fired when Escape is pressed on a key: the keyboard is done and focus belongs to the field. */
  @Event({ eventName: 'lk-keyboard-exit' }) lkKeyboardExit!: EventEmitter<void>;

  /** What a press of `keyId` makes of `state`, without pressing: the text, the selection and what was removed. */
  @Method()
  async apply(state: FieldState, keyId: string): Promise<FieldState & { removed: string }> {
    const key = this.keyById(keyId);
    if (!key) return { ...state, removed: '' };
    const result = applyKey(toEdit(state), key.action);
    return {
      value: result.value,
      selectionStart: result.start,
      selectionEnd: result.end,
      removed: result.removed,
    };
  }

  /** The text and selection of the field named by `for`, kept current so that the keys follow it. */
  @State() private fromField: EditState | undefined;
  @State() private stop: StopId = '';
  @State() private message = '';
  @State() private messages = 0;

  private target: FieldElement | undefined;
  /** Where the focus was when a key was pressed, to put it back if that key is gone after the render. */
  private refocus: { row: number; column: number } | undefined;

  connectedCallback() {
    this.bindTarget();
  }

  disconnectedCallback() {
    this.unbindTarget();
  }

  @Watch('for')
  onForChange() {
    this.unbindTarget();
    this.bindTarget();
  }

  componentDidRender() {
    const wanted = this.refocus;
    this.refocus = undefined;
    if (!wanted || this.root().activeElement) return;
    // The key that was pressed is not there any more (a suggestion): the focus goes to its neighbor.
    const rows = this.navRows();
    const row = rows[Math.min(wanted.row, rows.length - 1)] as HTMLElement[];
    row[Math.min(wanted.column, row.length - 1)]?.focus();
  }

  private bindTarget() {
    this.fromField = undefined;
    if (!this.for) return;
    const found = (this.el.getRootNode() as Document | ShadowRoot).getElementById(this.for);
    if (!found || !('setSelectionRange' in found)) return;
    this.target = found as FieldElement;
    for (const name of FIELD_EVENTS) this.target.addEventListener(name, this.readField);
    this.readField();
  }

  private unbindTarget() {
    if (this.target) {
      for (const name of FIELD_EVENTS) this.target.removeEventListener(name, this.readField);
    }
    this.target = undefined;
    this.fromField = undefined;
  }

  private readField = () => {
    // The listeners are removed with the target, so a target is there whenever this runs.
    const field = this.target as FieldElement;
    const end = field.value.length;
    this.fromField = {
      value: field.value,
      start: field.selectionStart ?? end,
      end: field.selectionEnd ?? field.selectionStart ?? end,
    };
  };

  private currentLocale(): MathLocale {
    const lang = this.el.closest('[lang]')?.getAttribute('lang') ?? document.documentElement.lang;
    // An attribute can hold anything (`locale=""`): a language without words here is read from `lang`.
    return MATH_LOCALES.find((l) => l === this.locale) ?? resolveMathLocale(lang);
  }

  /** The text and selection the keys are judged against. */
  private state(): EditState {
    if (this.fromField) return this.fromField;
    const start = this.selectionStart ?? this.value.length;
    return { value: this.value, start, end: this.selectionEnd ?? start };
  }

  private pages(): KeyPage[] {
    return resolveLayout(this.layout, words(this.disabledKeys));
  }

  private currentPage(pages: KeyPage[]): KeyPage | undefined {
    return pages.find((p) => p.id === this.page) ?? pages[0];
  }

  private keyById(id: string): Key | undefined {
    for (const page of this.pages()) {
      for (const key of page.keys.flat()) if (key.id === id) return key;
    }
    return KEYS[id];
  }

  /** The rows of buttons in the order they are drawn, for the arrow keys. */
  private root(): ShadowRoot {
    return this.el.shadowRoot as ShadowRoot;
  }

  private navRows(): HTMLElement[][] {
    const rows = this.root().querySelectorAll<HTMLElement>('[data-row]');
    return [...rows].map((row) => [...row.querySelectorAll<HTMLElement>('button')]);
  }

  /** What the status line says about a key that has just been pressed. */
  private describe(key: Key, removed: string): string {
    const words = LEXICONS[this.currentLocale()].keyboard;
    switch (key.action.type) {
      case 'clear':
        return words.cleared;
      case 'backspace':
      case 'delete':
        return words.deleted(this.spoken(removed));
      case 'pair':
        return words.bracketsInside;
      default:
        return keyName(key, LEXICONS[this.currentLocale()]);
    }
  }

  /** Removed text in words, as far as it can be read on its own (`2` or `sqrt()` can; `(` can only be named). */
  private spoken(text: string): string {
    const locale = this.currentLocale();
    const brackets: Readonly<Record<string, string>> = LEXICONS[locale].brackets;
    const bracket = brackets[text];
    if (bracket) return bracket;
    try {
      return toSpeech(parse(text), locale);
    } catch {
      return text;
    }
  }

  private press(key: Key) {
    if (this.disabled) return;
    const state = this.state();
    if (!isEnabled(state, key.action)) return;
    const result = applyKey(state, key.action);
    const focus = this.root().activeElement as HTMLElement | null;
    if (focus) {
      const rows = this.navRows();
      const row = rows.findIndex((buttons) => buttons.includes(focus));
      this.refocus = { row, column: (rows[row] as HTMLElement[]).indexOf(focus) };
    }
    const detail: KeyPressDetail = {
      id: key.id,
      action: key.action,
      name: keyName(key, LEXICONS[this.currentLocale()]),
      result: {
        value: result.value,
        selectionStart: result.start,
        selectionEnd: result.end,
        removed: result.removed,
      },
    };
    const event = this.lkKey.emit(detail);
    if (this.target && !event.defaultPrevented) {
      applyToField(this.target, detail.result);
      this.readField();
    }
    this.message = this.describe(key, result.removed);
    this.messages += 1;
  }

  private showPage(page: KeyPage) {
    if (page.id === (this.currentPage(this.pages()) as KeyPage).id) return;
    this.page = page.id;
    this.lkPageChange.emit({ page: page.id });
  }

  /** A pointer press must not take the focus from the field: it keeps the caret and the selection. */
  // Not passive: Stencil makes pointer events passive unless told otherwise, and a passive listener cannot
  // keep the focus in the field.
  @Listen('pointerdown', { passive: false })
  @Listen('mousedown', { passive: false })
  keepFocus(event: MouseEvent) {
    const target = event.composedPath()[0] as HTMLElement;
    if (target.closest('button')) event.preventDefault();
  }

  @Listen('focusin')
  followFocus(event: FocusEvent) {
    const id = (event.composedPath()[0] as HTMLElement).getAttribute('data-stop');
    if (id) this.stop = id;
  }

  @Listen('keydown')
  navigate(event: KeyboardEvent) {
    const current = (event.composedPath()[0] as HTMLElement).closest('button');
    if (!current) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.lkKeyboardExit.emit();
      this.target?.focus();
      return;
    }
    const rows = this.navRows();
    const row = rows.findIndex((buttons) => buttons.includes(current));
    const buttons = rows[row] as HTMLElement[];
    const column = buttons.indexOf(current);
    const rtl =
      typeof getComputedStyle === 'function' && getComputedStyle(this.el).direction === 'rtl';
    const next = (r: number, c: number) => {
      const line = rows[r];
      return line?.[Math.min(c, line.length - 1)];
    };
    let to: HTMLElement | undefined;
    switch (event.key) {
      case 'ArrowRight':
        to = buttons[column + (rtl ? -1 : 1)];
        break;
      case 'ArrowLeft':
        to = buttons[column + (rtl ? 1 : -1)];
        break;
      case 'ArrowDown':
        to = next(row + 1, column);
        break;
      case 'ArrowUp':
        to = next(row - 1, column);
        break;
      case 'Home':
        to = buttons[0];
        break;
      case 'End':
        to = buttons[buttons.length - 1];
        break;
      default:
        return;
    }
    event.preventDefault();
    to?.focus();
  }

  render() {
    const lexicon = LEXICONS[this.currentLocale()];
    const words = lexicon.keyboard;
    const pages = this.pages();
    const page = this.currentPage(pages);
    const state = this.state();
    const available = new Map<string, Key>();
    for (const p of pages)
      for (const k of p.keys.flat()) if (!available.has(k.id)) available.set(k.id, k);
    const suggested = this.suggestions
      ? suggest(state.value, state.start, new Set(available.keys()))
          .map((id) => available.get(id))
          .filter((k): k is Key => k !== undefined)
      : [];
    const shown = page?.id;
    const first = page?.keys[0]?.[0];
    const stops = new Set<StopId>([
      ...pages.map((p) => `tab:${p.id}`),
      ...suggested.map((k) => `suggestion:${k.id}`),
      ...(page?.keys.flat().map((k) => `key:${k.id}`) ?? []),
    ]);
    // One tab stop for the whole keyboard: the button that had the focus last, else the first key.
    const stop = stops.has(this.stop) ? this.stop : first ? `key:${first.id}` : '';

    const keyButton = (key: Key, prefix: 'key' | 'suggestion') => {
      const id = `${prefix}:${key.id}`;
      const enabled = !this.disabled && isEnabled(state, key.action);
      return (
        <button
          type="button"
          key={id}
          class={{ key: true, [`key-${key.kind}`]: true, suggestion: prefix === 'suggestion' }}
          part={`key key-${key.kind}`}
          data-stop={id}
          data-key={key.id}
          tabIndex={stop === id ? 0 : -1}
          aria-label={nameWithGlyph(key.label, keyName(key, lexicon))}
          aria-disabled={enabled ? undefined : 'true'}
          style={{ '--_span': String(key.span ?? 1) }}
          onClick={() => this.press(key)}
        >
          <span aria-hidden="true">{key.label}</span>
        </button>
      );
    };

    return (
      <Host>
        <fieldset class="keyboard" part="keys" aria-label={words.group}>
          {pages.length > 1 && (
            <fieldset class="tabs" part="page-tabs" aria-label={words.pagesGroup} data-row="tabs">
              {pages.map((p) => (
                <button
                  type="button"
                  key={`tab:${p.id}`}
                  class="tab"
                  part="page-tab"
                  data-stop={`tab:${p.id}`}
                  tabIndex={stop === `tab:${p.id}` ? 0 : -1}
                  aria-label={nameWithGlyph(pageGlyph(p), pageLabel(p, lexicon))}
                  aria-current={p.id === shown ? 'true' : undefined}
                  onClick={() => this.showPage(p)}
                >
                  <span aria-hidden="true">{pageGlyph(p)}</span>
                </button>
              ))}
            </fieldset>
          )}
          {suggested.length > 0 && (
            <fieldset
              class="row suggestions"
              part="suggestions row"
              aria-label={words.suggestions}
              data-row="suggestions"
            >
              {suggested.map((key) => keyButton(key, 'suggestion'))}
            </fieldset>
          )}
          {page && (
            <fieldset class="page" part="page" aria-label={pageLabel(page, lexicon)}>
              {page.keys.map((row, index) => (
                // The rows of a page are fixed by the layout, so the position is a stable key.
                <div
                  class="row"
                  part="row"
                  key={`${page.id}:${index}`}
                  data-row={`${page.id}:${index}`}
                >
                  {row.map((key) => keyButton(key, 'key'))}
                </div>
              ))}
            </fieldset>
          )}
          <output class="status" part="status" aria-live="polite" aria-atomic="true">
            <span key={this.messages}>{this.message}</span>
          </output>
        </fieldset>
      </Host>
    );
  }
}

const toEdit = (state: FieldState): EditState => ({
  value: state.value,
  start: state.selectionStart,
  end: state.selectionEnd,
});
