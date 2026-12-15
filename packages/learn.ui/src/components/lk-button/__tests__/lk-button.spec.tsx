import { h, render } from '@stencil/vitest';
import { describe, expect, it, vi } from 'vitest';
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
