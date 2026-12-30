import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../lk-math/lk-math.tsx';
import '../../lk-math-keyboard/lk-math-keyboard.tsx';
import '../lk-math-input.tsx';

// The test DOM has no ElementInternals; stand in for it so form participation can be observed.
const requestSubmit = vi.fn();
const internals = {
  setFormValue: vi.fn(),
  setValidity: vi.fn(),
  form: { requestSubmit } as unknown,
};
const proto = HTMLElement.prototype as unknown as { attachInternals?: () => unknown };
let original: (() => unknown) | undefined;

beforeEach(() => {
  internals.setFormValue.mockClear();
  internals.setValidity.mockClear();
  requestSubmit.mockClear();
  original = proto.attachInternals;
  proto.attachInternals = () => internals;
  document.documentElement.removeAttribute('lang');
});

afterEach(() => {
  proto.attachInternals = original as () => unknown;
  vi.unstubAllGlobals();
});

type Host = HTMLElement & { value: string };
const control = (root: HTMLElement) => root.shadowRoot?.querySelector('input') as HTMLInputElement;
const q = (root: HTMLElement, selector: string) => root.shadowRoot?.querySelector(selector);
const text = (root: HTMLElement, selector: string) => q(root, selector)?.textContent ?? '';

/** Types into the field like a person: sets the text, then fires `input`. */
async function type(
  root: HTMLElement,
  waitForChanges: () => Promise<void>,
  value: string,
): Promise<void> {
  control(root).value = value;
  control(root).dispatchEvent(new Event('input', { bubbles: true }));
  await waitForChanges();
}

/** Leaves the field the way a blur does: `change`, then the `focusout` that leaves the component. */
async function leave(root: HTMLElement, waitForChanges: () => Promise<void>): Promise<void> {
  control(root).dispatchEvent(new Event('change', { bubbles: true }));
  const out = new Event('focusout', { bubbles: true });
  Object.defineProperty(out, 'relatedTarget', { value: null });
  root.dispatchEvent(out);
  await waitForChanges();
}

// The test window has no `onkeydown`, so Stencil registers the handler as `keyDown`.
const KEYDOWN = 'keyDown';

/** The arguments of the last `setValidity` call. */
const lastValidity = (): unknown[] | undefined => {
  const calls = internals.setValidity.mock.calls;
  return calls[calls.length - 1];
};

const coarsePointer = (coarse: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: coarse && query.includes('coarse') }));

describe('lk-math-input: rendering', () => {
  it('renders a text input that is not corrected or completed by the browser', async () => {
    const { root } = await render(<lk-math-input label="Answer" keyboard="never" />);
    const input = control(root);
    expect(input.getAttribute('type')).toBe('text');
    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(input.getAttribute('autocapitalize')).toBe('off');
    expect(input.getAttribute('spellcheck')).toBe('false');
  });

  it('links the label to the control and omits it when there is none', async () => {
    const { root } = await render(<lk-math-input label="Answer" keyboard="never" />);
    expect(q(root, 'label')?.getAttribute('for')).toBe(control(root).id);
    const bare = await render(<lk-math-input keyboard="never" />);
    expect(q(bare.root, 'label')).toBeNull();
  });

  it('passes the placeholder, and the enter key hint (done, go, next, send)', async () => {
    for (const hint of ['done', 'go', 'next', 'send'] as const) {
      const { root } = await render(
        <lk-math-input label="A" keyboard="never" placeholder="x + 1" enterkeyhint={hint} />,
      );
      expect(control(root).getAttribute('placeholder')).toBe('x + 1');
      expect(control(root).getAttribute('enterkeyhint')).toBe(hint);
    }
  });

  it('reflects name, disabled, readonly, required and invalid', async () => {
    const { root } = await render(
      <lk-math-input label="A" name="answer" disabled readonly required invalid keyboard="never" />,
    );
    for (const attr of ['name', 'disabled', 'readonly', 'required', 'invalid']) {
      expect(root.hasAttribute(attr), attr).toBe(true);
    }
    expect(control(root).disabled).toBe(true);
    expect(control(root).required).toBe(true);
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(text(root, '.required-mark')).toContain('*');
  });

  it('is invalid for assistive technology when it has an error message', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="never" error="Wrong" />);
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(text(root, '.error')).toBe('Wrong');
    expect(control(root).getAttribute('aria-describedby')).toContain(q(root, '.error')?.id);
  });

  it('describes the field by its hint', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="never" hint="Use a point" />);
    expect(control(root).getAttribute('aria-describedby')).toBe(q(root, '.hint')?.id);
  });
});

describe('lk-math-input: the keyboard', () => {
  it('is left out for keyboard="never", and the device keyboard is not suppressed', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="never" />);
    expect(q(root, 'lk-math-keyboard')).toBeNull();
    expect(q(root, '[part="keyboard-toggle"]')).toBeNull();
    expect(control(root).hasAttribute('inputmode')).toBe(false);
  });

  it('is shown for keyboard="always", bound to the field, with the device keyboard suppressed', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="always" />);
    const keys = q(root, 'lk-math-keyboard') as HTMLElement;
    expect((keys as unknown as { for: string }).for).toBe(control(root).id);
    expect(control(root).getAttribute('inputmode')).toBe('none');
    expect(q(root, '[part="keyboard-toggle"]')).toBeNull();
  });

  it('passes the layout, the left-out keys, the suggestions and the language on', async () => {
    const { root } = await render(
      <lk-math-input
        label="A"
        keyboard="always"
        layout="numpad"
        disabledKeys="point"
        suggestions={false}
        locale="de"
      />,
    );
    const keys = q(root, 'lk-math-keyboard') as unknown as {
      layout: unknown;
      disabledKeys: unknown;
      suggestions: unknown;
      locale: unknown;
    };
    expect(keys.layout).toBe('numpad');
    expect(keys.disabledKeys).toBe('point');
    expect(keys.suggestions).toBe(false);
    expect(keys.locale).toBe('de');
  });

  it('passes the parts of the keyboard on', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="always" />);
    expect(q(root, 'lk-math-keyboard')?.getAttribute('exportparts')).toContain('key-digit');
  });

  it('switches the keyboard off while the field is read-only or disabled', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="always" readonly />);
    expect((q(root, 'lk-math-keyboard') as unknown as { disabled: boolean }).disabled).toBe(true);
    const off = await render(<lk-math-input label="A" keyboard="always" disabled />);
    expect((q(off.root, 'lk-math-keyboard') as unknown as { disabled: boolean }).disabled).toBe(
      true,
    );
  });

  it('is shown at once with a finger as the main pointer, without a button for it', async () => {
    coarsePointer(true);
    const { root } = await render(<lk-math-input label="A" keyboard="auto" />);
    expect(q(root, 'lk-math-keyboard')).not.toBeNull();
    expect(q(root, '[part="keyboard-toggle"]')).toBeNull();
    expect(control(root).getAttribute('inputmode')).toBe('none');
  });

  it('is behind a button with a mouse, which opens and closes it', async () => {
    coarsePointer(false);
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="auto" />);
    const toggle = q(root, '[part="keyboard-toggle"]') as HTMLButtonElement;
    expect(toggle.textContent).toBe('Keyboard');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(q(root, 'lk-math-keyboard')).toBeNull();
    expect(control(root).hasAttribute('inputmode')).toBe(false);

    toggle.click();
    await waitForChanges();
    expect(root.hasAttribute('keyboard-open')).toBe(true);
    expect(q(root, '[part="keyboard-toggle"]')?.getAttribute('aria-expanded')).toBe('true');
    expect(q(root, '[part="keyboard-toggle"]')?.getAttribute('aria-controls')).toBe(
      q(root, '.panel')?.id,
    );
    expect(q(root, 'lk-math-keyboard')).not.toBeNull();

    (q(root, '[part="keyboard-toggle"]') as HTMLButtonElement).click();
    await waitForChanges();
    expect(q(root, 'lk-math-keyboard')).toBeNull();
  });

  it('can start open, and reads a missing pointer query as a mouse', async () => {
    vi.stubGlobal('matchMedia', undefined);
    const { root } = await render(<lk-math-input label="A" keyboardOpen />);
    expect(q(root, 'lk-math-keyboard')).not.toBeNull();
  });

  it('gives the field back to the device keyboard, and takes it back', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="always" />);
    const focus = vi.spyOn(control(root), 'focus');
    const button = () => q(root, '[part="device-keyboard"]') as HTMLButtonElement;
    expect(button().textContent).toBe('Device keyboard');
    expect(button().getAttribute('aria-pressed')).toBe('false');
    button().click();
    await waitForChanges();
    expect(button().getAttribute('aria-pressed')).toBe('true');
    expect(control(root).hasAttribute('inputmode')).toBe(false);
    expect(focus).toHaveBeenCalled();
    button().click();
    await waitForChanges();
    expect(control(root).getAttribute('inputmode')).toBe('none');
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('is named in German', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="always" locale="de" />);
    expect(text(root, '[part="device-keyboard"]')).toBe('Gerätetastatur');
  });
});

describe('lk-math-input: a docked keyboard', () => {
  const toggleOf = (root: HTMLElement) =>
    q(root, '[part="keyboard-toggle"]') as HTMLButtonElement | null;
  const icon = (root: HTMLElement) => q(root, '.icon-toggle path')?.getAttribute('d');
  const fire = (target: EventTarget, type: string, init: object = {}) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, init);
    target.dispatchEvent(event);
    return event;
  };
  const focusOut = (root: HTMLElement, next: Node | null = null) =>
    fire(root, 'focusout', { relatedTarget: next });

  it('is in the flow of the page unless it is asked to be docked', async () => {
    const { root } = await render(
      <lk-math-input label="A" keyboard="always" keyboardPlacement="inline" />,
    );
    expect(root.getAttribute('keyboard-placement')).toBe('inline');
    expect(q(root, '[part="dock"]')).toBeNull();
    expect(q(root, '.panel')?.hasAttribute('popover')).toBe(false);
  });

  it('has an icon button with a name and no words, which opens and closes it', async () => {
    coarsePointer(false);
    const { root, waitForChanges } = await render(
      <lk-math-input label="A" keyboardPlacement="docked" />,
    );
    const toggle = toggleOf(root) as HTMLButtonElement;
    expect(toggle.getAttribute('aria-label')).toBe('Keyboard');
    expect(toggle.textContent).toBe('');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    const closed = icon(root);
    expect(q(root, '[part="dock"]')).toBeNull();

    toggle.click();
    await waitForChanges();
    expect(toggleOf(root)?.getAttribute('aria-expanded')).toBe('true');
    expect(toggleOf(root)?.getAttribute('aria-controls')).toBe(q(root, '[part="dock"]')?.id);
    expect(q(root, '[part="dock"]')?.getAttribute('popover')).toBe('manual');
    expect(icon(root)).not.toBe(closed);

    toggleOf(root)?.click();
    await waitForChanges();
    expect(q(root, '[part="dock"]')).toBeNull();
    expect(icon(root)).toBe(closed);
  });

  it('keeps the focus in the field when it is pressed beside a key', async () => {
    const { root } = await render(
      <lk-math-input label="A" keyboard="always" keyboardPlacement="docked" />,
    );
    const dock = q(root, '[part="dock"]') as HTMLElement;
    for (const type of ['pointerDown', 'pointerdown', 'mouseDown', 'mousedown']) {
      const event = fire(dock, type);
      if (event.defaultPrevented) return;
    }
    throw new Error('no press was stopped');
  });

  it('is closed by Escape, in the field or on a key', async () => {
    coarsePointer(false);
    const { root, waitForChanges } = await render(
      <lk-math-input label="A" keyboardPlacement="docked" keyboardOpen />,
    );
    fire(control(root), KEYDOWN, { key: 'Escape' });
    await waitForChanges();
    expect(q(root, '[part="dock"]')).toBeNull();
    toggleOf(root)?.click();
    await waitForChanges();
    fire(root, 'lk-keyboard-exit');
    await waitForChanges();
    expect(q(root, '[part="dock"]')).toBeNull();
  });

  it('leaves an inline keyboard open on Escape', async () => {
    coarsePointer(false);
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboardOpen />);
    fire(control(root), KEYDOWN, { key: 'Escape' });
    await waitForChanges();
    expect(q(root, 'lk-math-keyboard')).not.toBeNull();
  });

  it('comes and goes with the focus for a finger, without a button for it', async () => {
    coarsePointer(true);
    const { root, waitForChanges } = await render(
      <lk-math-input label="A" keyboardPlacement="docked" />,
    );
    expect(toggleOf(root)).toBeNull();
    expect(q(root, '[part="dock"]')).toBeNull();
    fire(root, 'focusin');
    await waitForChanges();
    expect(q(root, '[part="dock"]')).not.toBeNull();
    focusOut(root, root);
    await waitForChanges();
    expect(q(root, '[part="dock"]')).not.toBeNull();
    (q(root, '[part="device-keyboard"]') as HTMLButtonElement).click();
    await waitForChanges();
    expect(control(root).hasAttribute('inputmode')).toBe(false);
    focusOut(root);
    await waitForChanges();
    expect(q(root, '[part="dock"]')).toBeNull();
    fire(root, 'focusin');
    await waitForChanges();
    expect(control(root).getAttribute('inputmode')).toBe('none');
  });

  it('is away while the field is read-only or disabled', async () => {
    coarsePointer(false);
    for (const off of [{ readonly: true }, { disabled: true }]) {
      const { root, setProps } = await render(
        <lk-math-input label="A" keyboard="always" keyboardPlacement="docked" />,
      );
      expect(q(root, '[part="dock"]')).not.toBeNull();
      await setProps(off);
      expect(q(root, '[part="dock"]')).toBeNull();
    }
  });

  it('is raised once, and the field scrolled clear of it', async () => {
    const show = vi.fn();
    const scroll = vi.fn();
    type Raisable = HTMLElement & { showPopover: unknown; scrollIntoView: unknown };
    // The test DOM has neither: they are given to the elements before the keyboard is there.
    const { root, setProps } = await render(<lk-math-input label="A" keyboardPlacement="docked" />);
    (root as Raisable).scrollIntoView = scroll;
    const proto = Object.getPrototypeOf(document.createElement('div')) as Raisable;
    proto.showPopover = show;
    try {
      await setProps({ keyboard: 'always' });
      await setProps({ value: '1' });
      expect(show).toHaveBeenCalledTimes(1);
      expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
    } finally {
      delete (proto as { showPopover?: unknown }).showPopover;
    }
  });
});

describe('lk-math-input: the preview', () => {
  it('shows nothing for an empty value, or when it is switched off', async () => {
    const empty = await render(<lk-math-input label="A" keyboard="never" />);
    expect(q(empty.root, '[part="preview"]')).toBeNull();
    const off = await render(
      <lk-math-input label="A" keyboard="never" value="x^2" preview={false} />,
    );
    expect(q(off.root, '[part="preview"]')).toBeNull();
  });

  it('typesets the value with lk-math, in the display and language of the field', async () => {
    const { root } = await render(
      <lk-math-input label="A" keyboard="never" value="x^2" display="block" locale="de" />,
    );
    const math = q(root, '[part="preview"] lk-math') as unknown as {
      expression: unknown;
      display: unknown;
      locale: unknown;
    };
    expect(math.expression).toBe('x^2');
    expect(math.display).toBe('block');
    expect(math.locale).toBe('de');
  });

  it('is typeset inline unless the display is asked for', async () => {
    const { root } = await render(
      <lk-math-input label="A" keyboard="never" value="x^2" display="inline" />,
    );
    expect((q(root, 'lk-math') as unknown as { display: string }).display).toBe('inline');
  });

  it('follows the text while it is typed', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, '1/2');
    expect((q(root, 'lk-math') as unknown as { expression: string }).expression).toBe('1/2');
  });

  it('keeps the last formula that could be read, dimmed, while the text is unfinished', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, 'x');
    await type(root, waitForChanges, 'x^');
    const preview = q(root, '[part="preview"]') as HTMLElement;
    expect(preview.classList.contains('is-stale')).toBe(true);
    expect((q(root, 'lk-math') as unknown as { expression: string }).expression).toBe('x');
    expect(text(root, '.error')).toBe('');
  });

  it('shows nothing when no part of the text has ever been readable', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, '(');
    expect(q(root, '[part="preview"]')).toBeNull();
  });

  it('shows the text as typed, with the unreadable part marked, once the field is left', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, '2 + (');
    await leave(root, waitForChanges);
    const preview = q(root, '[part="preview"]') as HTMLElement;
    expect(preview.classList.contains('is-raw')).toBe(true);
    expect(q(root, 'lk-math')).toBeNull();
    expect(text(root, '.at')).not.toBe('');
    expect(preview.textContent).toContain('2 + (');
  });

  it('marks an ellipsis when the problem is the end of the text', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, 'x^');
    await leave(root, waitForChanges);
    expect(text(root, '.at')).toBe('…');
  });
});

describe('lk-math-input: what the value reads as', () => {
  it('describes the field by the spoken form of the value', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="never" value="x^2" />);
    const spoken = q(root, '.spoken') as HTMLElement;
    expect(spoken.textContent).toBe('Reads as: x squared');
    expect(control(root).getAttribute('aria-describedby')).toContain(spoken.id);
  });

  it('is in the language of the field', async () => {
    const { root } = await render(
      <lk-math-input label="A" keyboard="never" value="x^2" locale="de" />,
    );
    expect(text(root, '.spoken')).toBe('Gelesen: x zum Quadrat');
  });

  it('is in the language of the page', async () => {
    document.documentElement.setAttribute('lang', 'de');
    const { root } = await render(<lk-math-input label="A" keyboard="never" value="x^2" />);
    expect(text(root, '.spoken')).toContain('Gelesen');
  });

  it('is left out for an empty value and for a text that cannot be read', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="never" value="x^" />);
    expect(q(root, '.spoken')).toBeNull();
    expect(control(root).hasAttribute('aria-describedby')).toBe(false);
  });

  it('follows the text', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, '1/2');
    expect(text(root, '.spoken')).toContain('1 over 2');
  });
});

describe('lk-math-input: errors and validity', () => {
  it('makes the host invalid at once, with the message of the parser, before it shows it', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, 'x^');
    const call = lastValidity() ?? [];
    expect(call[0]).toEqual({ customError: true });
    expect(call[1]).toContain('end of expression');
    expect(text(root, '.error')).toBe('');
    expect(control(root).hasAttribute('aria-invalid')).toBe(false);
  });

  it('shows the message once the field is left', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, 'x^');
    await leave(root, waitForChanges);
    expect(text(root, '.error')).toContain('end of expression');
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(control(root).getAttribute('aria-describedby')).toContain(q(root, '.error')?.id);
  });

  it('takes the message back when the text is changed again, and when it is fixed', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, 'x^');
    await leave(root, waitForChanges);
    await type(root, waitForChanges, 'x^2');
    expect(text(root, '.error')).toBe('');
    await leave(root, waitForChanges);
    expect(text(root, '.error')).toBe('');
    expect(lastValidity()?.[0]).toEqual({});
  });

  it('shows the message when a submit finds the field invalid', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, '2 +');
    root.dispatchEvent(new Event('invalid'));
    await waitForChanges();
    expect(text(root, '.error')).not.toBe('');
  });

  it('prefers the message of the app over the one of the parser', async () => {
    const { root, waitForChanges } = await render(
      <lk-math-input label="A" keyboard="never" error="Not the answer" />,
    );
    await type(root, waitForChanges, 'x^');
    expect(text(root, '.error')).toBe('Not the answer');
    expect(lastValidity()?.[1]).toBe('Not the answer');
  });

  it('is valid with an empty value, which is the business of `required`', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="never" required />);
    expect(lastValidity()?.[0]).toEqual({});
    expect(control(root).required).toBe(true);
  });

  it('follows `required` when it changes from code', async () => {
    const { root, setProps } = await render(<lk-math-input label="A" keyboard="never" />);
    await setProps({ required: true });
    expect(control(root).required).toBe(true);
  });
});

describe('lk-math-input: the decimal comma', () => {
  it('shows a hint when the field is left with 0,5 in it, not while it is typed', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, '0,5');
    expect(q(root, '.hint')).toBeNull();
    await leave(root, waitForChanges);
    expect(text(root, '.hint')).toContain('use a point: 0.5');
    expect(text(root, '.error')).toBe('');
    expect(control(root).getAttribute('aria-describedby')).toContain(q(root, '.hint')?.id);
    expect(control(root).hasAttribute('aria-invalid')).toBe(false);
  });

  it('is said in German, after the hint of the page', async () => {
    const { root, waitForChanges } = await render(
      <lk-math-input label="A" keyboard="never" hint="Antwort" locale="de" />,
    );
    await type(root, waitForChanges, 'x = 1,5');
    await leave(root, waitForChanges);
    expect(text(root, '.hint')).toBe(
      'Antwort Ein Komma trennt Einträge. Für eine Dezimalzahl einen Punkt verwenden: 1.5',
    );
  });

  it('goes away when the value no longer matches', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, '0,5');
    await leave(root, waitForChanges);
    await type(root, waitForChanges, '0.5');
    await leave(root, waitForChanges);
    expect(q(root, '.hint')).toBeNull();
  });
});

describe('lk-math-input: the value and the form', () => {
  it('submits the value, and keeps the control up to date with the property', async () => {
    const { root, setProps } = await render(<lk-math-input label="A" keyboard="never" value="1" />);
    expect(internals.setFormValue).toHaveBeenLastCalledWith('1');
    await setProps({ value: '2' });
    expect(internals.setFormValue).toHaveBeenLastCalledWith('2');
    expect(control(root).value).toBe('2');
  });

  it('follows the typed text', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, '3x');
    expect((root as Host).value).toBe('3x');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('3x');
  });

  it('emits change with the value when the field is left, once', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    const seen: unknown[] = [];
    root.addEventListener('change', (e) => seen.push((e as CustomEvent).detail));
    await type(root, waitForChanges, '3x');
    expect(seen).toEqual([]);
    await leave(root, waitForChanges);
    expect(seen).toEqual(['3x']);
    await leave(root, waitForChanges);
    expect(seen).toEqual(['3x']);
  });

  it('commits when focus leaves, even if the browser sent no change (a key wrote the text)', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    const seen: unknown[] = [];
    root.addEventListener('change', (e) => seen.push((e as CustomEvent).detail));
    await type(root, waitForChanges, '7');
    const out = new Event('focusout', { bubbles: true });
    Object.defineProperty(out, 'relatedTarget', { value: document.body });
    root.dispatchEvent(out);
    await waitForChanges();
    expect(seen).toEqual(['7']);
  });

  it('does not commit when focus only moves to a key of its own keyboard', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="always" />);
    const seen: unknown[] = [];
    root.addEventListener('change', (e) => seen.push((e as CustomEvent).detail));
    await type(root, waitForChanges, '7');
    const self = new Event('focusout', { bubbles: true });
    Object.defineProperty(self, 'relatedTarget', { value: root });
    root.dispatchEvent(self);
    await waitForChanges();
    expect(seen).toEqual([]);
  });

  it('restores the initial value on form reset, and drops the messages', async () => {
    const { root, waitForChanges } = await render(
      <lk-math-input label="A" keyboard="never" value="1" />,
    );
    await type(root, waitForChanges, '0,5 +');
    await leave(root, waitForChanges);
    (root as HTMLElement & { formResetCallback: () => void }).formResetCallback();
    await waitForChanges();
    expect(control(root).value).toBe('1');
    expect(text(root, '.error')).toBe('');
    expect(q(root, '.hint')).toBeNull();
  });

  it('is disabled while an ancestor fieldset disables it', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="always" />);
    const callback = (root as HTMLElement & { formDisabledCallback: (d: boolean) => void })
      .formDisabledCallback;
    callback.call(root, true);
    await waitForChanges();
    expect(control(root).disabled).toBe(true);
    expect((q(root, 'lk-math-keyboard') as unknown as { disabled: boolean }).disabled).toBe(true);
    callback.call(root, false);
    await waitForChanges();
    expect(control(root).disabled).toBe(false);
  });

  it('takes back a value the browser restores, and ignores anything that is not text', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    const restore = (root as HTMLElement & { formStateRestoreCallback: (s: unknown) => void })
      .formStateRestoreCallback;
    restore.call(root, 'x+1');
    await waitForChanges();
    expect(control(root).value).toBe('x+1');
    restore.call(root, null);
    await waitForChanges();
    expect(control(root).value).toBe('x+1');
  });
});

describe('lk-math-input: the Enter key', () => {
  it('commits the value and submits the form', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    const seen: unknown[] = [];
    root.addEventListener('change', (e) => seen.push((e as CustomEvent).detail));
    await type(root, waitForChanges, '1+1');
    const enter = new Event(KEYDOWN, { bubbles: true, cancelable: true });
    Object.assign(enter, { key: 'Enter', isComposing: false });
    control(root).dispatchEvent(enter);
    await waitForChanges();
    expect(enter.defaultPrevented).toBe(true);
    expect(seen).toEqual(['1+1']);
    expect(requestSubmit).toHaveBeenCalledTimes(1);
  });

  it('shows what is wrong when the text cannot be read', async () => {
    const { root, waitForChanges } = await render(<lk-math-input label="A" keyboard="never" />);
    await type(root, waitForChanges, '1+');
    const enter = new Event(KEYDOWN, { bubbles: true, cancelable: true });
    Object.assign(enter, { key: 'Enter', isComposing: false });
    control(root).dispatchEvent(enter);
    await waitForChanges();
    expect(text(root, '.error')).not.toBe('');
    // The browser decides whether an invalid form is sent: that is what requestSubmit does.
    expect(requestSubmit).toHaveBeenCalled();
  });

  it('leaves other keys, and Enter in the middle of a composition, alone', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="never" />);
    for (const init of [
      { key: 'a', isComposing: false },
      { key: 'Enter', isComposing: true },
    ]) {
      const ev = new Event(KEYDOWN, { bubbles: true, cancelable: true });
      Object.assign(ev, init);
      control(root).dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(false);
    }
    expect(requestSubmit).not.toHaveBeenCalled();
  });

  it('works without a form around the field', async () => {
    internals.form = null;
    try {
      const { root } = await render(<lk-math-input label="A" keyboard="never" />);
      const enter = new Event(KEYDOWN, { bubbles: true, cancelable: true });
      Object.assign(enter, { key: 'Enter', isComposing: false });
      expect(() => control(root).dispatchEvent(enter)).not.toThrow();
    } finally {
      internals.form = { requestSubmit };
    }
  });

  it('is also the enter key of the on-screen keyboard', async () => {
    const { root } = await render(<lk-math-input label="A" keyboard="always" />);
    const keyEvent = (type: string) =>
      new CustomEvent('lk-key', { bubbles: true, detail: { action: { type } } });
    root.dispatchEvent(keyEvent('backspace'));
    expect(requestSubmit).not.toHaveBeenCalled();
    root.dispatchEvent(keyEvent('enter'));
    expect(requestSubmit).toHaveBeenCalledTimes(1);
  });
});
