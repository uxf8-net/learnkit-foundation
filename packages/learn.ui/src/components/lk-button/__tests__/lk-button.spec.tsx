import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../lk-button.tsx';

describe('lk-button', () => {
  it('renders a native button with the slotted label', async () => {
    const { root } = await render(<lk-button>Check answer</lk-button>);
    const button = root.shadowRoot?.querySelector('button');
    expect(button).not.toBeNull();
    expect(button?.getAttribute('type')).toBe('button');
    expect(root.textContent).toContain('Check answer');
  });

  it('defaults to the primary variant and md size', async () => {
    const { root } = await render(<lk-button>Go</lk-button>);
    expect(root.getAttribute('variant')).toBe('primary');
    expect(root.getAttribute('size')).toBe('md');
  });

  it('reflects variant and size changes', async () => {
    const { root, setProps } = await render(<lk-button>Go</lk-button>);
    await setProps({ variant: 'ghost', size: 'lg' });
    expect(root.getAttribute('variant')).toBe('ghost');
    expect(root.getAttribute('size')).toBe('lg');
  });

  it('disables the inner button when disabled', async () => {
    const { root } = await render(<lk-button disabled>Go</lk-button>);
    expect(root.shadowRoot?.querySelector('button')?.hasAttribute('disabled')).toBe(true);
  });

  it('is disabled while an ancestor fieldset disables it', async () => {
    const { root, waitForChanges } = await render(<lk-button>Go</lk-button>);
    const callback = (root as unknown as { formDisabledCallback: (d: boolean) => void })
      .formDisabledCallback;
    callback.call(root, true);
    await waitForChanges();
    expect(root.shadowRoot?.querySelector('button')?.hasAttribute('disabled')).toBe(true);
    callback.call(root, false);
    await waitForChanges();
    expect(root.shadowRoot?.querySelector('button')?.hasAttribute('disabled')).toBe(false);
  });

  it('emits click when enabled', async () => {
    const onClick = vi.fn();
    const { root } = await render(<lk-button onClick={onClick}>Go</lk-button>);
    root.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('lk-button: every variant and size', () => {
  it.each(['primary', 'secondary', 'ghost'] as const)(
    'reflects the %s variant',
    async (variant) => {
      const { root } = await render(<lk-button variant={variant}>Go</lk-button>);
      expect(root.getAttribute('variant')).toBe(variant);
    },
  );

  it.each(['sm', 'md', 'lg'] as const)('reflects the %s size', async (size) => {
    const { root } = await render(<lk-button size={size}>Go</lk-button>);
    expect(root.getAttribute('size')).toBe(size);
  });
});

describe('lk-button: type drives the surrounding form', () => {
  // The test DOM has no ElementInternals; stand in for it with a form we can observe.
  const form = { requestSubmit: vi.fn(), reset: vi.fn() };
  const proto = HTMLElement.prototype as unknown as { attachInternals?: () => unknown };
  let original: (() => unknown) | undefined;

  beforeEach(() => {
    form.requestSubmit.mockClear();
    form.reset.mockClear();
    original = proto.attachInternals;
    proto.attachInternals = () => ({ form });
  });

  afterEach(() => {
    proto.attachInternals = original as () => unknown;
  });

  it('submits the form for type="submit"', async () => {
    const { root } = await render(<lk-button type="submit">Go</lk-button>);
    root.click();
    expect(form.requestSubmit).toHaveBeenCalledTimes(1);
    expect(form.reset).not.toHaveBeenCalled();
  });

  it('resets the form for type="reset"', async () => {
    const { root } = await render(<lk-button type="reset">Go</lk-button>);
    root.click();
    expect(form.reset).toHaveBeenCalledTimes(1);
    expect(form.requestSubmit).not.toHaveBeenCalled();
  });

  it('does nothing to the form for type="button", the default', async () => {
    const { root } = await render(<lk-button>Go</lk-button>);
    root.click();
    expect(form.requestSubmit).not.toHaveBeenCalled();
    expect(form.reset).not.toHaveBeenCalled();
  });

  it('does nothing to the form while disabled', async () => {
    const { root } = await render(
      <lk-button type="submit" disabled>
        Go
      </lk-button>,
    );
    root.click();
    expect(form.requestSubmit).not.toHaveBeenCalled();
  });
});

describe('lk-button: without ElementInternals', () => {
  // A browser that lacks form-associated custom elements: the button still renders and is clickable.
  const proto = HTMLElement.prototype as unknown as { attachInternals?: () => unknown };
  let original: (() => unknown) | undefined;

  beforeEach(() => {
    original = proto.attachInternals;
    proto.attachInternals = () => undefined;
  });

  afterEach(() => {
    proto.attachInternals = original as () => unknown;
  });

  it.each(['button', 'submit', 'reset'] as const)(
    'does not fail when type="%s" is clicked',
    async (type) => {
      const onClick = vi.fn();
      const { root } = await render(
        <lk-button type={type} onClick={onClick}>
          Go
        </lk-button>,
      );
      expect(() => root.click()).not.toThrow();
      expect(onClick).toHaveBeenCalledTimes(1);
    },
  );
});
