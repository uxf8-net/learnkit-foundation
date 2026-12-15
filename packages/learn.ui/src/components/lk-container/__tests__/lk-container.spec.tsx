import { h, render } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';
import '../lk-container.tsx';

describe('lk-container', () => {
  it('renders its content through a slot', async () => {
    const { root } = await render(<lk-container>Page</lk-container>);
    expect(root.shadowRoot?.querySelector('slot')).not.toBeNull();
    expect(root.textContent).toContain('Page');
  });

  it('defaults to the lg size and a bounded width', async () => {
    const { root } = await render(<lk-container>Page</lk-container>);
    expect(root.getAttribute('size')).toBe('lg');
    expect(root.hasAttribute('fluid')).toBe(false);
  });

  it.each(['sm', 'md', 'lg', 'xl'] as const)('reflects the %s size', async (size) => {
    const { root, setProps } = await render(<lk-container>Page</lk-container>);
    await setProps({ size });
    expect(root.getAttribute('size')).toBe(size);
  });

  it('reflects the fluid flag', async () => {
    const { root, setProps } = await render(<lk-container>Page</lk-container>);
    await setProps({ fluid: true });
    expect(root.hasAttribute('fluid')).toBe(true);
  });
});
