import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../lk-checkbox.tsx';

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
  required: boolean;
  indeterminate: boolean;
  formDisabledCallback: (d: boolean) => void;
  formResetCallback: () => void;
  formStateRestoreCallback: (s: string | null) => void;
};
const host = (root: HTMLElement) => root as unknown as Host;
const control = (root: HTMLElement) => root.shadowRoot?.querySelector('input') as HTMLInputElement;
const q = (root: HTMLElement, selector: string) => root.shadowRoot?.querySelector(selector);

/** Simulates a user toggling the native control. */
const toggle = (root: HTMLElement, checked: boolean) => {
  control(root).checked = checked;
  control(root).dispatchEvent(new Event('change'));
};

describe('lk-checkbox: rendering', () => {
  it('renders a native checkbox with its label', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" />);
    expect(control(root).getAttribute('type')).toBe('checkbox');
    expect(q(root, 'label')?.textContent).toContain('Fractions');
  });

  it('wraps the control in the label so the label toggles it', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" />);
    expect(control(root).closest('label')).not.toBeNull();
  });

  it('accepts label content through the slot', async () => {
    const { root } = await render(
      <lk-checkbox>
        <em>Rich</em> label
      </lk-checkbox>,
    );
    expect(q(root, '.text slot')).not.toBeNull();
    expect(root.textContent).toContain('Rich');
  });

  it('exposes the control and the box as parts', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" />);
    expect(control(root).getAttribute('part')).toBe('control');
    expect(q(root, '.box')?.getAttribute('part')).toBe('box');
  });

  it('hides the decorative box from assistive technology', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" />);
    expect(q(root, '.box')?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('lk-checkbox: state', () => {
  it('is unchecked by default and reflects checked', async () => {
    const { root, setProps } = await render(<lk-checkbox label="Fractions" />);
    expect(root.hasAttribute('checked')).toBe(false);
    await setProps({ checked: true });
    expect(root.hasAttribute('checked')).toBe(true);
  });

  it('shows the checked state on the control', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" checked />);
    expect(control(root).hasAttribute('checked')).toBe(true);
  });

  it('applies indeterminate to the native control', async () => {
    const { root } = await render(<lk-checkbox label="All" indeterminate />);
    expect(control(root).indeterminate).toBe(true);
  });

  it('clears indeterminate when the user toggles it', async () => {
    const { root, waitForChanges } = await render(<lk-checkbox label="All" indeterminate />);
    toggle(root, true);
    await waitForChanges();
    expect(host(root).indeterminate).toBe(false);
    expect(host(root).checked).toBe(true);
    expect(control(root).indeterminate).toBe(false);
  });

  it('marks required checkboxes on the label and the control', async () => {
    const { root } = await render(<lk-checkbox label="Terms" required />);
    expect(control(root).hasAttribute('required')).toBe(true);
    expect(q(root, '.required-mark')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('disables the control', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" disabled />);
    expect(control(root).hasAttribute('disabled')).toBe(true);
  });

  it('is disabled while an ancestor fieldset disables it', async () => {
    const { root, waitForChanges } = await render(<lk-checkbox label="Fractions" />);
    host(root).formDisabledCallback(true);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(true);
    host(root).formDisabledCallback(false);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(false);
  });

  it('exposes read-only state and cancels the click that would toggle it', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" readonly />);
    expect(control(root).getAttribute('aria-readonly')).toBe('true');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    control(root).dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
  });

  it('does not cancel clicks when it is not read-only', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" />);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    control(root).dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    expect(control(root).hasAttribute('aria-readonly')).toBe(false);
  });
});

describe('lk-checkbox: hint and error', () => {
  it('describes the control by its hint', async () => {
    const { root } = await render(<lk-checkbox label="Terms" hint="You can change this later" />);
    const hint = q(root, '.hint') as HTMLElement;
    expect(hint.textContent).toBe('You can change this later');
    expect(control(root).getAttribute('aria-describedby')).toBe(hint.id);
    expect(control(root).hasAttribute('aria-invalid')).toBe(false);
  });

  it('marks the control invalid and describes it by the error', async () => {
    const { root } = await render(<lk-checkbox label="Terms" hint="Hint" error="Required" />);
    const error = q(root, '.error') as HTMLElement;
    const hint = q(root, '.hint') as HTMLElement;
    expect(error.textContent).toBe('Required');
    expect(error.getAttribute('aria-live')).toBe('polite');
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(control(root).getAttribute('aria-describedby')).toBe(`${hint.id} ${error.id}`);
  });

  it('can be marked invalid without a message', async () => {
    const { root } = await render(<lk-checkbox label="Terms" invalid />);
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(q(root, '.box')?.classList.contains('is-invalid')).toBe(true);
  });
});

describe('lk-checkbox: form participation', () => {
  it('submits nothing while unchecked and its value while checked', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" value="fractions" />);
    expect(internals.setFormValue).toHaveBeenLastCalledWith(null);
    toggle(root, true);
    expect(internals.setFormValue).toHaveBeenLastCalledWith('fractions');
    toggle(root, false);
    expect(internals.setFormValue).toHaveBeenLastCalledWith(null);
  });

  it('defaults the submitted value to "on", like a native checkbox', async () => {
    await render(<lk-checkbox label="Fractions" checked />);
    expect(internals.setFormValue).toHaveBeenLastCalledWith('on');
  });

  it('updates the form value when checked is set from code', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" value="f" />);
    host(root).checked = true;
    expect(internals.setFormValue).toHaveBeenLastCalledWith('f');
    expect(control(root).checked).toBe(true);
  });

  it('updates validity synchronously when toggled and when set from code', async () => {
    const { root } = await render(<lk-checkbox label="Terms" required />);
    internals.setValidity.mockClear();
    toggle(root, true);
    expect(internals.setValidity).toHaveBeenCalled();
    internals.setValidity.mockClear();
    host(root).checked = false;
    expect(internals.setValidity).toHaveBeenCalled();
  });

  it('re-dispatches change from the host with the checked state', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" />);
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    toggle(root, true);
    expect(onChange).toHaveBeenCalledTimes(1);
    const event = onChange.mock.calls[0]?.[0] as CustomEvent<boolean>;
    expect(event.detail).toBe(true);
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
  });

  it('restores the initial state on form reset', async () => {
    const { root, waitForChanges } = await render(
      <lk-checkbox label="All" checked indeterminate />,
    );
    toggle(root, false);
    await waitForChanges();
    host(root).formResetCallback();
    await waitForChanges();
    expect(host(root).checked).toBe(true);
    expect(host(root).indeterminate).toBe(true);
  });

  it('restores the state from the browser', async () => {
    const { root, waitForChanges } = await render(<lk-checkbox label="Fractions" />);
    host(root).formStateRestoreCallback('on');
    await waitForChanges();
    expect(host(root).checked).toBe(true);
    host(root).formStateRestoreCallback(null);
    await waitForChanges();
    expect(host(root).checked).toBe(false);
  });

  it('reports an error to the form as a custom validity error', async () => {
    await render(<lk-checkbox label="Terms" error="Accept to continue" />);
    expect(internals.setValidity).toHaveBeenCalledWith(
      { customError: true },
      'Accept to continue',
      expect.anything(),
    );
  });
});

describe('lk-checkbox: settings changed from code', () => {
  it('reflects name as an attribute, which is what the form reads', async () => {
    const { root } = await render(<lk-checkbox label="Fractions" />);
    (root as unknown as { name: string }).name = 'topics';
    await new Promise((r) => setTimeout(r, 0));
    expect(root.getAttribute('name')).toBe('topics');
  });

  it('updates validity synchronously when required changes', async () => {
    const { root } = await render(<lk-checkbox label="Terms" />);
    internals.setValidity.mockClear();
    (root as unknown as { required: boolean }).required = true;
    expect(internals.setValidity).toHaveBeenCalled();
    expect(control(root).hasAttribute('required')).toBe(true);
  });
});

describe('lk-checkbox: reset signal', () => {
  it('tells a surrounding group when it has been reset, in its reset state', async () => {
    const { root } = await render(<lk-checkbox label="Option" checked />);
    let checkedAtSignal: boolean | undefined;
    root.addEventListener('lk-reset', () => {
      checkedAtSignal = host(root).checked;
    });
    host(root).checked = false;
    host(root).formResetCallback();
    expect(checkedAtSignal).toBe(true);
  });
});

describe('lk-checkbox: without ElementInternals', () => {
  // Browsers without form-associated custom elements give a component no internals. It must degrade
  // to a plain control: still usable, just not part of the surrounding form.
  beforeEach(() => {
    proto.attachInternals = () => undefined;
  });

  it('still toggles, emits change, resets and restores', async () => {
    const { root, waitForChanges } = await render(<lk-checkbox label="Option" checked />);
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    toggle(root, false);
    await waitForChanges();
    expect(host(root).checked).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    host(root).required = true;
    host(root).checked = true;
    host(root).formResetCallback();
    expect(host(root).checked).toBe(true);
    host(root).formStateRestoreCallback(null);
    expect(host(root).checked).toBe(false);
  });
});
