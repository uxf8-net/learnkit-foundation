import { h, render } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';
import '../lk-grid-item.tsx';

describe('lk-grid-item', () => {
  it('renders its content through a slot', async () => {
    const { root } = await render(<lk-grid-item>Cell</lk-grid-item>);
    expect(root.shadowRoot?.querySelector('slot')).not.toBeNull();
    expect(root.textContent).toContain('Cell');
  });

  it('is full width by default and sets no breakpoint spans', async () => {
    const { root } = await render(<lk-grid-item>Cell</lk-grid-item>);
    expect(root.getAttribute('span')).toBe('12');
    for (const bp of ['sm', 'md', 'lg', 'xl']) {
      expect(root.hasAttribute(bp), bp).toBe(false);
    }
  });

  it('reflects the base span', async () => {
    const { root, setProps } = await render(<lk-grid-item>Cell</lk-grid-item>);
    await setProps({ span: 6 });
    expect(root.getAttribute('span')).toBe('6');
  });

  it('reflects a span for each breakpoint', async () => {
    const { root } = await render(
      <lk-grid-item span={12} sm={6} md={4} lg={3} xl={2}>
        Cell
      </lk-grid-item>,
    );
    expect(root.getAttribute('sm')).toBe('6');
    expect(root.getAttribute('md')).toBe('4');
    expect(root.getAttribute('lg')).toBe('3');
    expect(root.getAttribute('xl')).toBe('2');
  });
});
