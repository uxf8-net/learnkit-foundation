import { h, render } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';
import '../lk-paragraph.tsx';

describe('lk-paragraph', () => {
  it('renders a native paragraph with the slotted text', async () => {
    const { root } = await render(<lk-paragraph>Some text</lk-paragraph>);
    expect(root.shadowRoot?.querySelector('p')).not.toBeNull();
    expect(root.textContent).toContain('Some text');
  });

  it('defaults to the body variant', async () => {
    const { root } = await render(<lk-paragraph>Some text</lk-paragraph>);
    expect(root.getAttribute('variant')).toBe('body');
  });

  it.each(['lead', 'small'] as const)('reflects the %s variant', async (variant) => {
    const { root, setProps } = await render(<lk-paragraph>Some text</lk-paragraph>);
    await setProps({ variant });
    expect(root.getAttribute('variant')).toBe(variant);
  });

  it('exposes the inner paragraph as a part', async () => {
    const { root } = await render(<lk-paragraph>Some text</lk-paragraph>);
    expect(root.shadowRoot?.querySelector('p')?.getAttribute('part')).toBe('paragraph');
  });
});
