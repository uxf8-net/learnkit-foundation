import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../lk-input.tsx';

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

const control = (root: HTMLElement) => root.shadowRoot?.querySelector('input') as HTMLInputElement;
const q = (root: HTMLElement, selector: string) => root.shadowRoot?.querySelector(selector);

describe('lk-input: rendering', () => {
  it('renders a native text input by default', async () => {
    const { root } = await render(<lk-input label="Name" />);
    expect(control(root).getAttribute('type')).toBe('text');
  });

  it('links the label to the control', async () => {
    const { root } = await render(<lk-input label="Name" />);
    const label = q(root, 'label') as HTMLLabelElement;
    expect(label.textContent).toContain('Name');
    expect(label.getAttribute('for')).toBe(control(root).id);
    expect(control(root).id).not.toBe('');
  });

  it('omits the label when none is given', async () => {
    const { root } = await render(<lk-input />);
    expect(q(root, 'label')).toBeNull();
  });

  it.each(['email', 'number', 'password', 'search', 'tel', 'url'] as const)(
    'passes type %s to the control',
    async (type) => {
      const { root } = await render(<lk-input label="Field" type={type} />);
      expect(control(root).getAttribute('type')).toBe(type);
    },
  );

  it('passes optional attributes through only when set', async () => {
    const { root } = await render(
      <lk-input
        label="Age"
        type="number"
        min="0"
        max="120"
        step="1"
        placeholder="Years"
        autocomplete="off"
        minlength={1}
      />,
    );
    const c = control(root);
    expect(c.getAttribute('min')).toBe('0');
    expect(c.getAttribute('max')).toBe('120');
    expect(c.getAttribute('step')).toBe('1');
    expect(c.getAttribute('placeholder')).toBe('Years');
    expect(c.getAttribute('autocomplete')).toBe('off');
    expect(c.getAttribute('minlength')).toBe('1');

    const { root: plain } = await render(<lk-input label="Name" />);
    for (const attr of [
      'min',
      'max',
      'step',
      'placeholder',
      'autocomplete',
      'pattern',
      'minlength',
      'maxlength',
    ]) {
      expect(control(plain).hasAttribute(attr), attr).toBe(false);
    }
  });

  it('exposes the control as a part', async () => {
    const { root } = await render(<lk-input label="Name" />);
    expect(control(root).getAttribute('part')).toBe('control');
  });
});

describe('lk-input: hint and error', () => {
  it('describes the control by its hint', async () => {
    const { root } = await render(<lk-input label="Name" hint="As on your ID" />);
    const hint = q(root, '.hint') as HTMLElement;
    expect(hint.textContent).toBe('As on your ID');
    expect(control(root).getAttribute('aria-describedby')).toBe(hint.id);
    expect(control(root).hasAttribute('aria-invalid')).toBe(false);
  });

  it('marks the control invalid and describes it by the error', async () => {
    const { root } = await render(<lk-input label="Name" hint="Hint" error="Required" />);
    const error = q(root, '.error') as HTMLElement;
    const hint = q(root, '.hint') as HTMLElement;
    expect(error.textContent).toBe('Required');
    expect(error.getAttribute('aria-live')).toBe('polite');
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(control(root).getAttribute('aria-describedby')).toBe(`${hint.id} ${error.id}`);
  });

  it('can be marked invalid without a message', async () => {
    const { root } = await render(<lk-input label="Name" invalid />);
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(control(root).classList.contains('is-invalid')).toBe(true);
    expect(control(root).hasAttribute('aria-describedby')).toBe(false);
  });

  it('clears the invalid state when the error is removed', async () => {
    const { root, setProps } = await render(<lk-input label="Name" error="Required" />);
    await setProps({ error: '' });
    expect(control(root).hasAttribute('aria-invalid')).toBe(false);
    expect(control(root).hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('lk-input: states', () => {
  it('marks required fields on the label and the control', async () => {
    const { root } = await render(<lk-input label="Name" required />);
    expect(control(root).hasAttribute('required')).toBe(true);
    expect(q(root, '.required-mark')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('disables the control', async () => {
    const { root } = await render(<lk-input label="Name" disabled />);
    expect(control(root).hasAttribute('disabled')).toBe(true);
  });

  it('makes the control read-only without disabling it', async () => {
    const { root } = await render(<lk-input label="Name" readonly />);
    expect(control(root).hasAttribute('readonly')).toBe(true);
    expect(control(root).hasAttribute('disabled')).toBe(false);
  });

  it('is disabled while an ancestor fieldset disables it', async () => {
    const { root, waitForChanges } = await render(<lk-input label="Name" />);
    (root as unknown as { formDisabledCallback: (d: boolean) => void }).formDisabledCallback(true);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(true);
    (root as unknown as { formDisabledCallback: (d: boolean) => void }).formDisabledCallback(false);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(false);
  });
});

describe('lk-input: value and form participation', () => {
  it('shows the initial value and registers it as the form value', async () => {
    const { root } = await render(<lk-input label="Name" value="Ada" />);
    expect(control(root).value).toBe('Ada');
    expect(internals.setFormValue).toHaveBeenCalledWith('Ada');
  });

  it('updates the value and the form value as the user types', async () => {
    const { root, waitForChanges } = await render(<lk-input label="Name" />);
    control(root).value = 'Grace';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    await waitForChanges();
    expect((root as unknown as { value: string }).value).toBe('Grace');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('Grace');
  });

  it('updates validity synchronously while typing, without waiting for a render', async () => {
    const { root } = await render(<lk-input label="Name" />);
    internals.setValidity.mockClear();
    control(root).value = 'Grace';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    expect(internals.setValidity).toHaveBeenCalled();
  });

  it('updates validity synchronously when the value is set programmatically', async () => {
    const { root } = await render(<lk-input label="Name" />);
    internals.setValidity.mockClear();
    (root as unknown as { value: string }).value = 'Set from code';
    expect(internals.setValidity).toHaveBeenCalled();
    expect(control(root).value).toBe('Set from code');
  });

  it('re-dispatches change from the host with the new value', async () => {
    const { root } = await render(<lk-input label="Name" />);
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    control(root).value = 'Grace';
    control(root).dispatchEvent(new Event('change'));
    expect(onChange).toHaveBeenCalledTimes(1);
    const event = onChange.mock.calls[0]?.[0] as CustomEvent<string>;
    expect(event.detail).toBe('Grace');
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
  });

  it('restores the initial value on form reset', async () => {
    const { root, waitForChanges } = await render(<lk-input label="Name" value="Ada" />);
    control(root).value = 'Grace';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    await waitForChanges();
    (root as unknown as { formResetCallback: () => void }).formResetCallback();
    await waitForChanges();
    expect((root as unknown as { value: string }).value).toBe('Ada');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('Ada');
  });

  it('restores a value from the browser', async () => {
    const { root, waitForChanges } = await render(<lk-input label="Name" />);
    (root as unknown as { formStateRestoreCallback: (s: string) => void }).formStateRestoreCallback(
      'Back',
    );
    await waitForChanges();
    expect((root as unknown as { value: string }).value).toBe('Back');
  });

  it('reports an error to the form as a custom validity error', async () => {
    await render(<lk-input label="Name" error="Taken" />);
    expect(internals.setValidity).toHaveBeenCalledWith(
      { customError: true },
      'Taken',
      expect.anything(),
    );
  });
});

describe('lk-input: settings changed from code', () => {
  it('reflects name as an attribute, which is what the form reads', async () => {
    const { root } = await render(<lk-input label="Name" />);
    (root as unknown as { name: string }).name = 'student';
    await new Promise((r) => setTimeout(r, 0));
    expect(root.getAttribute('name')).toBe('student');
  });

  it('updates validity synchronously when required changes', async () => {
    const { root } = await render(<lk-input label="Name" />);
    internals.setValidity.mockClear();
    (root as unknown as { required: boolean }).required = true;
    expect(internals.setValidity).toHaveBeenCalled();
    expect(control(root).hasAttribute('required')).toBe(true);
  });
});

describe('lk-input: without ElementInternals', () => {
  // Browsers without form-associated custom elements give a component no internals. It must degrade
  // to a plain control: still usable, just not part of the surrounding form.
  beforeEach(() => {
    proto.attachInternals = () => undefined;
  });

  it('still takes input, emits change, restores and resets', async () => {
    const { root, waitForChanges } = await render(<lk-input label="Name" value="Ada" />);
    const state = root as unknown as {
      value: string;
      required: boolean;
      formResetCallback: () => void;
      formStateRestoreCallback: (s: unknown) => void;
    };
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    control(root).value = 'Grace';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    control(root).dispatchEvent(new Event('change'));
    await waitForChanges();
    expect(state.value).toBe('Grace');
    expect(onChange).toHaveBeenCalledTimes(1);
    state.required = true;
    state.formResetCallback();
    expect(state.value).toBe('Ada');
    state.formStateRestoreCallback('Back');
    expect(state.value).toBe('Back');
  });

  it('ignores a restored state that is not a string', async () => {
    const { root } = await render(<lk-input label="Name" value="Ada" />);
    const state = root as unknown as {
      value: string;
      formStateRestoreCallback: (s: unknown) => void;
    };
    state.formStateRestoreCallback(null);
    state.formStateRestoreCallback(new FormData());
    expect(state.value).toBe('Ada');
  });
});
