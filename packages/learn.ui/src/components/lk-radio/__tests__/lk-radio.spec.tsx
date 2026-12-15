import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../lk-radio.tsx';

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
  checked: boolean;
  name: string;
  required: boolean;
  formDisabledCallback: (d: boolean) => void;
  formResetCallback: () => void;
  formStateRestoreCallback: (s: string | null) => void;
};
const host = (root: HTMLElement) => root as unknown as Host;
const control = (root: HTMLElement) => root.shadowRoot?.querySelector('input') as HTMLInputElement;
const q = (root: HTMLElement, selector: string) => root.shadowRoot?.querySelector(selector);

/** Simulates the user selecting the radio: the native control becomes checked and emits change. */
const select = (root: HTMLElement) => {
  control(root).checked = true;
  control(root).dispatchEvent(new Event('change'));
};

describe('lk-radio: rendering', () => {
  it('renders a native radio with its label', async () => {
    const { root } = await render(<lk-radio label="Half" value="half" />);
    expect(control(root).getAttribute('type')).toBe('radio');
    expect(q(root, 'label')?.textContent).toContain('Half');
  });

  it('wraps the control in the label so the label selects it', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    expect(control(root).closest('label')).not.toBeNull();
  });

  it('accepts label content through the slot', async () => {
    const { root } = await render(
      <lk-radio>
        <em>Rich</em> label
      </lk-radio>,
    );
    expect(q(root, '.text slot')).not.toBeNull();
    expect(root.textContent).toContain('Rich');
  });

  it('exposes the control and the circle as parts and hides the circle from assistive technology', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    expect(control(root).getAttribute('part')).toBe('control');
    expect(q(root, '.box')?.getAttribute('part')).toBe('box');
    expect(q(root, '.box')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('describes the control by its hint', async () => {
    const { root } = await render(<lk-radio label="Half" hint="0.5" />);
    const hint = q(root, '.hint') as HTMLElement;
    expect(hint.textContent).toBe('0.5');
    expect(control(root).getAttribute('aria-describedby')).toBe(hint.id);
  });

  it('has no hint element and no description without a hint', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    expect(q(root, '.hint')).toBeNull();
    expect(control(root).hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('lk-radio: state', () => {
  it('is unselected by default and reflects checked', async () => {
    const { root, setProps } = await render(<lk-radio label="Half" />);
    expect(root.hasAttribute('checked')).toBe(false);
    await setProps({ checked: true });
    expect(root.hasAttribute('checked')).toBe(true);
  });

  it('is a tab stop by default, and leaves the tab order when told to', async () => {
    const { root, setProps } = await render(<lk-radio label="Half" />);
    expect(control(root).hasAttribute('tabindex')).toBe(false);
    await setProps({ tabbable: false });
    expect(control(root).getAttribute('tabindex')).toBe('-1');
  });

  it('gives the inner control a unique name, so the browser can report it as missing when required', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    const { root: other } = await render(<lk-radio label="Third" />);
    expect(control(root).getAttribute('name')).not.toBe('');
    expect(control(root).getAttribute('name')).not.toBe(control(other).getAttribute('name'));
  });

  it('updates the control tab stop synchronously when tabbable changes', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    (root as unknown as { tabbable: boolean }).tabbable = false;
    expect(control(root).tabIndex).toBe(-1);
    (root as unknown as { tabbable: boolean }).tabbable = true;
    expect(control(root).tabIndex).toBe(0);
  });

  it('marks the control invalid', async () => {
    const { root } = await render(<lk-radio label="Half" invalid />);
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(q(root, '.box')?.classList.contains('is-invalid')).toBe(true);
  });

  it('disables the control', async () => {
    const { root } = await render(<lk-radio label="Half" disabled />);
    expect(control(root).hasAttribute('disabled')).toBe(true);
  });

  it('is disabled while an ancestor fieldset disables it', async () => {
    const { root, waitForChanges } = await render(<lk-radio label="Half" />);
    host(root).formDisabledCallback(true);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(true);
    host(root).formDisabledCallback(false);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(false);
  });

  it('cancels the click that would select it when read-only, without an ARIA read-only state', async () => {
    const { root } = await render(<lk-radio label="Half" readonly />);
    // ARIA allows aria-readonly on a radiogroup but not on a radio; lk-radio-group announces it.
    expect(control(root).hasAttribute('aria-readonly')).toBe(false);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    control(root).dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
  });

  it('does not cancel clicks when it is not read-only', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    control(root).dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
  });
});

describe('lk-radio: form participation', () => {
  it('submits nothing while unselected and its value while selected', async () => {
    const { root } = await render(<lk-radio label="Half" value="half" />);
    expect(internals.setFormValue).toHaveBeenLastCalledWith(null);
    select(root);
    expect(internals.setFormValue).toHaveBeenLastCalledWith('half');
  });

  it('defaults the submitted value to "on", like a native radio', async () => {
    await render(<lk-radio label="Half" checked />);
    expect(internals.setFormValue).toHaveBeenLastCalledWith('on');
  });

  it('updates the form value and the control when checked is set from code', async () => {
    const { root } = await render(<lk-radio label="Half" value="half" />);
    host(root).checked = true;
    expect(internals.setFormValue).toHaveBeenLastCalledWith('half');
    expect(control(root).checked).toBe(true);
    host(root).checked = false;
    expect(internals.setFormValue).toHaveBeenLastCalledWith(null);
  });

  it('reflects name as an attribute, which is what the form reads', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    host(root).name = 'fraction';
    await new Promise((r) => setTimeout(r, 0));
    expect(root.getAttribute('name')).toBe('fraction');
  });

  it('updates validity synchronously when required changes and when selected', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    internals.setValidity.mockClear();
    host(root).required = true;
    expect(internals.setValidity).toHaveBeenCalled();
    expect(control(root).hasAttribute('required')).toBe(true);
    internals.setValidity.mockClear();
    select(root);
    expect(internals.setValidity).toHaveBeenCalled();
  });

  it('re-dispatches change from the host with true', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    select(root);
    expect(onChange).toHaveBeenCalledTimes(1);
    const event = onChange.mock.calls[0]?.[0] as CustomEvent<boolean>;
    expect(event.detail).toBe(true);
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
  });

  it('restores the initial state on form reset', async () => {
    const { root, waitForChanges } = await render(<lk-radio label="Half" checked />);
    host(root).checked = false;
    await waitForChanges();
    host(root).formResetCallback();
    await waitForChanges();
    expect(host(root).checked).toBe(true);
  });

  it('restores the state from the browser', async () => {
    const { root, waitForChanges } = await render(<lk-radio label="Half" />);
    host(root).formStateRestoreCallback('on');
    await waitForChanges();
    expect(host(root).checked).toBe(true);
    host(root).formStateRestoreCallback(null);
    await waitForChanges();
    expect(host(root).checked).toBe(false);
  });

  it('can move focus to its control', async () => {
    const { root } = await render(<lk-radio label="Half" />);
    const focus = vi.spyOn(control(root), 'focus');
    await (root as unknown as { setFocus: () => Promise<void> }).setFocus();
    expect(focus).toHaveBeenCalled();
  });
});

describe('lk-radio: reset signal', () => {
  it('tells a surrounding group when it has been reset, in its reset state', async () => {
    const { root } = await render(<lk-radio label="Option" checked />);
    let checkedAtSignal: boolean | undefined;
    root.addEventListener('lk-reset', () => {
      checkedAtSignal = host(root).checked;
    });
    host(root).checked = false;
    host(root).formResetCallback();
    expect(checkedAtSignal).toBe(true);
  });
});

describe('lk-radio: without ElementInternals', () => {
  // Browsers without form-associated custom elements give a component no internals. It must degrade
  // to a plain control: still usable, just not part of the surrounding form.
  beforeEach(() => {
    proto.attachInternals = () => undefined;
  });

  it('still selects, emits change, resets and restores', async () => {
    const { root, waitForChanges } = await render(<lk-radio label="Option" />);
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    select(root);
    await waitForChanges();
    expect(host(root).checked).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
    host(root).required = true;
    host(root).formResetCallback();
    expect(host(root).checked).toBe(false);
    host(root).formStateRestoreCallback('on');
    expect(host(root).checked).toBe(true);
  });
});
