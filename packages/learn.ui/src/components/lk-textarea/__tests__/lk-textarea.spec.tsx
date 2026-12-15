import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../lk-textarea.tsx';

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

const control = (root: HTMLElement) =>
  root.shadowRoot?.querySelector('textarea') as HTMLTextAreaElement;
const q = (root: HTMLElement, selector: string) => root.shadowRoot?.querySelector(selector);
type Host = {
  value: string;
  formDisabledCallback: (d: boolean) => void;
  formResetCallback: () => void;
};

describe('lk-textarea: rendering', () => {
  it('renders a native textarea with 3 rows by default', async () => {
    const { root } = await render(<lk-textarea label="Notes" />);
    expect(control(root)).not.toBeNull();
    expect(control(root).getAttribute('rows')).toBe('3');
  });

  it('links the label to the control', async () => {
    const { root } = await render(<lk-textarea label="Notes" />);
    const label = q(root, 'label') as HTMLLabelElement;
    expect(label.textContent).toContain('Notes');
    expect(label.getAttribute('for')).toBe(control(root).id);
    expect(control(root).id).not.toBe('');
  });

  it('sets the number of rows', async () => {
    const { root } = await render(<lk-textarea label="Notes" rows={6} />);
    expect(control(root).getAttribute('rows')).toBe('6');
  });

  it('reflects the resize behavior', async () => {
    const { root, setProps } = await render(<lk-textarea label="Notes" />);
    expect(root.getAttribute('resize')).toBe('vertical');
    await setProps({ resize: 'none' });
    expect(root.getAttribute('resize')).toBe('none');
  });

  it('passes optional attributes through only when set', async () => {
    const { root } = await render(
      <lk-textarea
        label="Notes"
        placeholder="Write here"
        minlength={5}
        maxlength={200}
        autocomplete="off"
      />,
    );
    const c = control(root);
    expect(c.getAttribute('placeholder')).toBe('Write here');
    expect(c.getAttribute('minlength')).toBe('5');
    expect(c.getAttribute('maxlength')).toBe('200');
    expect(c.getAttribute('autocomplete')).toBe('off');

    const { root: plain } = await render(<lk-textarea label="Notes" />);
    for (const attr of ['placeholder', 'minlength', 'maxlength', 'autocomplete']) {
      expect(control(plain).hasAttribute(attr), attr).toBe(false);
    }
  });

  it('exposes the control as a part', async () => {
    const { root } = await render(<lk-textarea label="Notes" />);
    expect(control(root).getAttribute('part')).toBe('control');
  });
});

describe('lk-textarea: hint and error', () => {
  it('describes the control by its hint', async () => {
    const { root } = await render(<lk-textarea label="Notes" hint="Optional" />);
    const hint = q(root, '.hint') as HTMLElement;
    expect(control(root).getAttribute('aria-describedby')).toBe(hint.id);
    expect(control(root).hasAttribute('aria-invalid')).toBe(false);
  });

  it('marks the control invalid and describes it by the error', async () => {
    const { root } = await render(<lk-textarea label="Notes" hint="Hint" error="Too short" />);
    const error = q(root, '.error') as HTMLElement;
    const hint = q(root, '.hint') as HTMLElement;
    expect(error.textContent).toBe('Too short');
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(control(root).getAttribute('aria-describedby')).toBe(`${hint.id} ${error.id}`);
  });

  it('can be marked invalid without a message', async () => {
    const { root } = await render(<lk-textarea label="Notes" invalid />);
    expect(control(root).getAttribute('aria-invalid')).toBe('true');
    expect(control(root).hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('lk-textarea: states', () => {
  it('marks required fields on the label and the control', async () => {
    const { root } = await render(<lk-textarea label="Notes" required />);
    expect(control(root).hasAttribute('required')).toBe(true);
    expect(q(root, '.required-mark')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('disables the control', async () => {
    const { root } = await render(<lk-textarea label="Notes" disabled />);
    expect(control(root).hasAttribute('disabled')).toBe(true);
  });

  it('makes the control read-only without disabling it', async () => {
    const { root } = await render(<lk-textarea label="Notes" readonly />);
    expect(control(root).hasAttribute('readonly')).toBe(true);
    expect(control(root).hasAttribute('disabled')).toBe(false);
  });

  it('is disabled while an ancestor fieldset disables it', async () => {
    const { root, waitForChanges } = await render(<lk-textarea label="Notes" />);
    (root as unknown as Host).formDisabledCallback(true);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(true);
    (root as unknown as Host).formDisabledCallback(false);
    await waitForChanges();
    expect(control(root).hasAttribute('disabled')).toBe(false);
  });
});

describe('lk-textarea: value and form participation', () => {
  it('shows the initial value and registers it as the form value', async () => {
    await render(<lk-textarea label="Notes" value="Line one" />);
    // (That the control displays the value is checked in a real browser: the test DOM's textarea
    // doesn't expose `value` from the JSX binding.)
    expect(internals.setFormValue).toHaveBeenCalledWith('Line one');
  });

  it('keeps line breaks in the value and the form value', async () => {
    const { root } = await render(<lk-textarea label="Notes" />);
    control(root).value = 'one\ntwo';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    expect((root as unknown as Host).value).toBe('one\ntwo');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('one\ntwo');
  });

  it('updates validity synchronously while typing, without waiting for a render', async () => {
    const { root } = await render(<lk-textarea label="Notes" />);
    internals.setValidity.mockClear();
    control(root).value = 'text';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    expect(internals.setValidity).toHaveBeenCalled();
  });

  it('updates validity synchronously when the value is set programmatically', async () => {
    const { root } = await render(<lk-textarea label="Notes" />);
    internals.setValidity.mockClear();
    (root as unknown as Host).value = 'Set from code';
    expect(internals.setValidity).toHaveBeenCalled();
    expect(control(root).value).toBe('Set from code');
  });

  it('re-dispatches change from the host with the new value', async () => {
    const { root } = await render(<lk-textarea label="Notes" />);
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    control(root).value = 'Done';
    control(root).dispatchEvent(new Event('change'));
    expect(onChange).toHaveBeenCalledTimes(1);
    const event = onChange.mock.calls[0]?.[0] as CustomEvent<string>;
    expect(event.detail).toBe('Done');
    expect(event.composed).toBe(true);
  });

  it('restores the initial value on form reset', async () => {
    const { root, waitForChanges } = await render(<lk-textarea label="Notes" value="Start" />);
    control(root).value = 'Changed';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    await waitForChanges();
    (root as unknown as Host).formResetCallback();
    await waitForChanges();
    expect((root as unknown as Host).value).toBe('Start');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('Start');
  });

  it('reports an error to the form as a custom validity error', async () => {
    await render(<lk-textarea label="Notes" error="Too short" />);
    expect(internals.setValidity).toHaveBeenCalledWith(
      { customError: true },
      'Too short',
      expect.anything(),
    );
  });
});

describe('lk-textarea: settings changed from code', () => {
  it('reflects name as an attribute, which is what the form reads', async () => {
    const { root } = await render(<lk-textarea label="Notes" />);
    (root as unknown as { name: string }).name = 'notes';
    await new Promise((r) => setTimeout(r, 0));
    expect(root.getAttribute('name')).toBe('notes');
  });

  it('updates validity synchronously when required changes', async () => {
    const { root } = await render(<lk-textarea label="Notes" />);
    internals.setValidity.mockClear();
    (root as unknown as { required: boolean }).required = true;
    // (The control's own `required` is checked in a real browser: the test DOM's textarea doesn't
    // reflect that property.)
    expect(internals.setValidity).toHaveBeenCalled();
  });
});

describe('lk-textarea: without ElementInternals', () => {
  // Browsers without form-associated custom elements give a component no internals. It must degrade
  // to a plain control: still usable, just not part of the surrounding form.
  beforeEach(() => {
    proto.attachInternals = () => undefined;
  });

  it('still takes input, emits change, restores and resets', async () => {
    const { root, waitForChanges } = await render(<lk-textarea label="Notes" value="One" />);
    const state = root as unknown as {
      value: string;
      required: boolean;
      formResetCallback: () => void;
      formStateRestoreCallback: (s: unknown) => void;
    };
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    control(root).value = 'Two';
    control(root).dispatchEvent(new Event('input', { bubbles: true }));
    control(root).dispatchEvent(new Event('change'));
    await waitForChanges();
    expect(state.value).toBe('Two');
    expect(onChange).toHaveBeenCalledTimes(1);
    state.required = true;
    state.formResetCallback();
    expect(state.value).toBe('One');
    state.formStateRestoreCallback('Back');
    expect(state.value).toBe('Back');
  });

  it('ignores a restored state that is not a string', async () => {
    const { root } = await render(<lk-textarea label="Notes" value="One" />);
    const state = root as unknown as {
      value: string;
      formStateRestoreCallback: (s: unknown) => void;
    };
    state.formStateRestoreCallback(null);
    expect(state.value).toBe('One');
  });
});
