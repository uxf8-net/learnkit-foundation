import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../lk-select.tsx';

// The test DOM has no ElementInternals; stand in for it so form participation can be observed.
const internals = { setFormValue: vi.fn(), setValidity: vi.fn(), form: null };
const proto = HTMLElement.prototype as unknown as { attachInternals?: () => unknown };
let original: (() => unknown) | undefined;

beforeEach(() => {
  internals.setFormValue.mockClear();
  internals.setValidity.mockClear();
  original = proto.attachInternals;
  proto.attachInternals = () => internals;
});

afterEach(() => {
  proto.attachInternals = original as () => unknown;
});

type Host = {
  value: string;
  name: string;
  required: boolean;
  formDisabledCallback: (d: boolean) => void;
  formResetCallback: () => void;
  formStateRestoreCallback: (s: string | null) => void;
};
const host = (root: HTMLElement) => root as unknown as Host;
const control = (root: HTMLElement) =>
  root.shadowRoot?.querySelector('select') as HTMLSelectElement;
const q = (root: HTMLElement, selector: string) => root.shadowRoot?.querySelector(selector);
const options = (root: HTMLElement) =>
  Array.from(root.shadowRoot?.querySelectorAll('option') ?? []) as HTMLOptionElement[];

/** Simulates the user choosing an option: the native select's value changes, then input and change fire. */
const choose = (root: HTMLElement, value: string) => {
  control(root).value = value;
  control(root).dispatchEvent(new Event('input', { bubbles: true }));
  control(root).dispatchEvent(new Event('change'));
};

/**
 * Fires an event the way the component listens for it. In a browser Stencil listens for
 * `mousedown`/`keydown`, but the test DOM's window lacks the `on…` members Stencil uses to find the
 * event name, so there it registers the camel-cased `mouseDown`/`keyDown`. Fire both spellings.
 */
const fire = (target: Element, make: (type: string) => Event, types: [string, string]) =>
  types.map((type) => {
    const ev = make(type);
    target.dispatchEvent(ev);
    return ev;
  });
const mouseDown = (target: Element) =>
  fire(target, (t) => new MouseEvent(t, { bubbles: true, cancelable: true }), [
    'mousedown',
    'mouseDown',
  ]);
const keyDown = (target: Element, key: string) =>
  fire(target, (t) => new KeyboardEvent(t, { key, bubbles: true, cancelable: true }), [
    'keydown',
    'keyDown',
  ]);
const prevented = (events: Event[]) => events.some((e) => e.defaultPrevented);

const renderSelect = (props: Record<string, unknown> = {}) =>
  render(
    <lk-select label="Fraction" {...props}>
      <option value="half">1/2</option>
      <option value="third">1/3</option>
      <option value="quarter" disabled>
        1/4
      </option>
    </lk-select>,
  );

describe('lk-select: rendering', () => {
  it('renders a native select and links the label to it', async () => {
    const { root } = await renderSelect();
    const label = q(root, 'label') as HTMLLabelElement;
    expect(label.textContent).toContain('Fraction');
    expect(label.getAttribute('for')).toBe(control(root).id);
    expect(control(root).id).not.toBe('');
  });

  it('renders the options it was given, with their values, labels and disabled state', async () => {
    const { root } = await renderSelect();
    const rendered = options(root).filter((o) => o.getAttribute('value') !== '');
    expect(rendered.map((o) => o.getAttribute('value'))).toEqual(['half', 'third', 'quarter']);
    expect(rendered.map((o) => o.textContent)).toEqual(['1/2', '1/3', '1/4']);
    expect(rendered.map((o) => o.hasAttribute('disabled'))).toEqual([false, false, true]);
  });

  it('renders option groups', async () => {
    const { root } = await render(
      <lk-select label="Topic">
        <optgroup label="Fractions">
          <option value="a">A</option>
        </optgroup>
        <optgroup label="Decimals" disabled>
          <option value="b">B</option>
        </optgroup>
      </lk-select>,
    );
    const groups = Array.from(root.shadowRoot?.querySelectorAll('optgroup') ?? []);
    expect(groups.map((g) => g.getAttribute('label'))).toEqual(['Fractions', 'Decimals']);
    expect(groups.map((g) => g.hasAttribute('disabled'))).toEqual([false, true]);
    expect(groups[0]?.querySelectorAll('option')).toHaveLength(1);
  });

  it('adds a hidden, disabled blank option in front so that "nothing selected" can be shown', async () => {
    const { root } = await renderSelect();
    const first = options(root)[0] as HTMLOptionElement;
    expect(first.getAttribute('value')).toBe('');
    expect(first.hasAttribute('disabled')).toBe(true);
    expect(first.hasAttribute('hidden')).toBe(true);
    expect(first.textContent).toBe('');
  });

  it('shows the placeholder text in that option', async () => {
    const { root } = await renderSelect({ placeholder: 'Choose one' });
    expect((options(root)[0] as HTMLOptionElement).textContent).toBe('Choose one');
  });

  it('does not add a blank option when the author provided an empty one', async () => {
    const { root } = await render(
      <lk-select label="Fraction">
        <option value="">None</option>
        <option value="half">1/2</option>
      </lk-select>,
    );
    expect(options(root).filter((o) => o.getAttribute('value') === '')).toHaveLength(1);
    expect((options(root)[0] as HTMLOptionElement).textContent).toBe('None');
  });

  it('still adds the placeholder option when asked to, even next to an empty option', async () => {
    const { root } = await render(
      <lk-select label="Fraction" placeholder="Choose">
        <option value="">None</option>
      </lk-select>,
    );
    expect(options(root).filter((o) => o.getAttribute('value') === '')).toHaveLength(2);
  });

  it('marks the control as showing the placeholder only while nothing is selected', async () => {
    const { root } = await renderSelect();
    expect(control(root).classList.contains('is-placeholder')).toBe(true);
    const { root: chosen } = await renderSelect({ value: 'half' });
    expect(control(chosen).classList.contains('is-placeholder')).toBe(false);
  });

  it('exposes the control as a part', async () => {
    const { root } = await renderSelect();
    expect(control(root).getAttribute('part')).toBe('control');
  });
});

describe('lk-select: hint, error and states', () => {
  it('describes the control by its hint', async () => {
    const { root } = await renderSelect({ hint: 'Pick the larger one' });
    const hint = q(root, '.hint') as HTMLElement;
    expect(control(root).getAttribute('aria-describedby')).toBe(hint.id);
    expect(control(root).hasAttribute('aria-invalid')).toBe(false);
  });

  it('marks the control invalid and describes it by the error', async () => {
    const { root } = await renderSelect({ hint: 'Hint', error: 'Choose one' });
    const error = q(root, '.error') as HTMLElement;
    const hint = q(root, '.hint') as HTMLElement;
    expect(error.getAttribute('aria-live')).toBe('polite');
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(control(root).getAttribute('aria-describedby')).toBe(`${hint.id} ${error.id}`);
  });

  it('can be marked invalid without a message', async () => {
    const { root } = await renderSelect({ invalid: true });
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(control(root).classList.contains('is-invalid')).toBe(true);
  });

  it('marks required fields on the label and the control', async () => {
    const { root } = await renderSelect({ required: true });
    expect(control(root).hasAttribute('required')).toBe(true);
    expect(q(root, '.required-mark')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('disables the control', async () => {
    const { root } = await renderSelect({ disabled: true });
    expect(control(root).hasAttribute('disabled')).toBe(true);
  });

  it('is disabled while an ancestor fieldset disables it', async () => {
    const { root, waitForChanges } = await renderSelect();
    host(root).formDisabledCallback(true);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(true);
    host(root).formDisabledCallback(false);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(false);
  });
});

describe('lk-select: read-only', () => {
  it('exposes the read-only state', async () => {
    const { root } = await renderSelect({ readonly: true });
    expect(control(root).getAttribute('aria-readonly')).toBe('true');
    expect(control(root).classList.contains('is-readonly')).toBe(true);
    expect(control(root).hasAttribute('disabled')).toBe(false);
  });

  it('keeps the mouse from opening it', async () => {
    const { root } = await renderSelect({ readonly: true });
    expect(prevented(mouseDown(control(root)))).toBe(true);
  });

  it('keeps keys from opening or changing it, but lets Tab through', async () => {
    const { root } = await renderSelect({ readonly: true });
    for (const key of ['ArrowDown', ' ', 'Enter', 'a']) {
      expect(prevented(keyDown(control(root), key)), key).toBe(true);
    }
    expect(prevented(keyDown(control(root), 'Tab'))).toBe(false);
  });

  it('undoes a change that gets through, and does not emit change', async () => {
    const { root } = await renderSelect({ readonly: true, value: 'half' });
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    control(root).value = 'third';
    control(root).dispatchEvent(new Event('change'));
    expect(control(root).value).toBe('half');
    expect(host(root).value).toBe('half');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('undoes a change that arrives as an input event too, so the value is never updated', async () => {
    const { root } = await renderSelect({ readonly: true, value: 'half' });
    internals.setFormValue.mockClear();
    control(root).value = 'third';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    expect(control(root).value).toBe('half');
    expect(host(root).value).toBe('half');
    expect(internals.setFormValue).not.toHaveBeenCalled();
  });

  it('leaves an editable select alone', async () => {
    const { root } = await renderSelect();
    expect(prevented(mouseDown(control(root)))).toBe(false);
    expect(prevented(keyDown(control(root), 'ArrowDown'))).toBe(false);
  });
});

describe('lk-select: value and form participation', () => {
  it('registers the initial value as the form value', async () => {
    await renderSelect({ value: 'third' });
    expect(internals.setFormValue).toHaveBeenCalledWith('third');
  });

  it('takes the initial value from an option marked selected, like a native select', async () => {
    const { root } = await render(
      <lk-select label="Fraction">
        <option value="half">1/2</option>
        <option value="third" selected>
          1/3
        </option>
      </lk-select>,
    );
    expect(host(root).value).toBe('third');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('third');
  });

  it('prefers an explicit value over a selected option', async () => {
    const { root } = await render(
      <lk-select label="Fraction" value="half">
        <option value="half">1/2</option>
        <option value="third" selected>
          1/3
        </option>
      </lk-select>,
    );
    expect(host(root).value).toBe('half');
  });

  it('has an empty value while nothing is selected', async () => {
    const { root } = await renderSelect();
    expect(host(root).value).toBe('');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('');
  });

  it('updates the value and the form value when the user chooses', async () => {
    const { root, waitForChanges } = await renderSelect();
    choose(root, 'third');
    await waitForChanges();
    expect(host(root).value).toBe('third');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('third');
  });

  it('updates validity synchronously when the user chooses, and when the value is set from code', async () => {
    const { root } = await renderSelect({ required: true });
    internals.setValidity.mockClear();
    control(root).value = 'half';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    expect(internals.setValidity).toHaveBeenCalled();
    internals.setValidity.mockClear();
    host(root).value = 'third';
    expect(internals.setValidity).toHaveBeenCalled();
    expect(control(root).value).toBe('third');
  });

  it('re-dispatches change from the host with the selected value', async () => {
    const { root } = await renderSelect();
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    choose(root, 'half');
    expect(onChange).toHaveBeenCalledTimes(1);
    const event = onChange.mock.calls[0]?.[0] as CustomEvent<string>;
    expect(event.detail).toBe('half');
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
  });

  it('restores the initial value on form reset', async () => {
    const { root, waitForChanges } = await renderSelect({ value: 'half' });
    choose(root, 'third');
    await waitForChanges();
    host(root).formResetCallback();
    await waitForChanges();
    expect(host(root).value).toBe('half');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('half');
  });

  it('restores a value from the browser', async () => {
    const { root, waitForChanges } = await renderSelect();
    host(root).formStateRestoreCallback('third');
    await waitForChanges();
    expect(host(root).value).toBe('third');
  });

  it('reflects name as an attribute, which is what the form reads', async () => {
    const { root } = await renderSelect();
    host(root).name = 'fraction';
    await new Promise((r) => setTimeout(r, 0));
    expect(root.getAttribute('name')).toBe('fraction');
  });

  it('updates validity synchronously when required changes', async () => {
    const { root } = await renderSelect();
    internals.setValidity.mockClear();
    host(root).required = true;
    // (The control's own `required` is checked in a real browser: the test DOM's select doesn't
    // reflect that property.)
    expect(internals.setValidity).toHaveBeenCalled();
  });

  it('reports an error to the form as a custom validity error', async () => {
    await renderSelect({ error: 'Choose one' });
    expect(internals.setValidity).toHaveBeenCalledWith(
      { customError: true },
      'Choose one',
      expect.anything(),
    );
  });
});

describe('lk-select: without ElementInternals', () => {
  // Browsers without form-associated custom elements give a component no internals. It must degrade
  // to a plain control: still usable, just not part of the surrounding form.
  beforeEach(() => {
    proto.attachInternals = () => undefined;
  });

  it('still takes a choice, emits change, resets and restores', async () => {
    const { root, waitForChanges } = await renderSelect({ value: 'half' });
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    choose(root, 'third');
    await waitForChanges();
    expect(host(root).value).toBe('third');
    expect(onChange).toHaveBeenCalledTimes(1);
    host(root).required = true;
    host(root).formResetCallback();
    expect(host(root).value).toBe('half');
    host(root).formStateRestoreCallback('quarter');
    expect(host(root).value).toBe('quarter');
  });

  it('ignores a restored state that is not a string', async () => {
    const { root } = await renderSelect({ value: 'half' });
    host(root).formStateRestoreCallback(null);
    expect(host(root).value).toBe('half');
  });
});

describe('lk-select: following its option children', () => {
  // The test DOM has no MutationObserver; a stand-in lets the test trigger the callback.
  class FakeObserver {
    static instances: FakeObserver[] = [];
    observed: Array<{ target: unknown; options: unknown }> = [];
    disconnected = false;
    constructor(readonly callback: () => void) {
      FakeObserver.instances.push(this);
    }
    observe(target: unknown, options: unknown) {
      this.observed.push({ target, options });
    }
    disconnect() {
      this.disconnected = true;
    }
  }

  /** The observer the component created last. */
  const latest = () => FakeObserver.instances[FakeObserver.instances.length - 1] as FakeObserver;

  beforeEach(() => {
    FakeObserver.instances = [];
    vi.stubGlobal('MutationObserver', FakeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('watches its children, their text and the attributes that matter', async () => {
    const { root } = await renderSelect();
    const observer = latest();
    expect(observer.observed[0]?.target).toBe(root);
    expect(observer.observed[0]?.options).toMatchObject({
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'label', 'disabled', 'selected'],
    });
  });

  it('shows an option added later, and a changed label', async () => {
    const { root, waitForChanges } = await renderSelect();
    const observer = latest();
    const added = document.createElement('option');
    added.setAttribute('value', 'fifth');
    added.textContent = '1/5';
    root.appendChild(added);
    observer.callback();
    await waitForChanges();
    expect(options(root).map((o) => o.getAttribute('value'))).toContain('fifth');

    added.textContent = 'a fifth';
    observer.callback();
    await waitForChanges();
    expect(options(root).find((o) => o.getAttribute('value') === 'fifth')?.textContent).toBe(
      'a fifth',
    );
  });

  it('does nothing when the options did not change', async () => {
    const { root, waitForChanges } = await renderSelect();
    const before = options(root).length;
    latest().callback();
    await waitForChanges();
    expect(options(root)).toHaveLength(before);
  });

  it('stops watching when it is removed from the page', async () => {
    const { root } = await renderSelect();
    const observer = latest();
    root.remove();
    expect(observer.disconnected).toBe(true);
  });
});
