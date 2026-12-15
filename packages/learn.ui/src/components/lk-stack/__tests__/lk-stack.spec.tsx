import { h, render } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';
import '../lk-stack.tsx';

describe('lk-stack', () => {
  it('renders its children through a slot', async () => {
    const { root } = await render(
      <lk-stack>
        <span>One</span>
        <span>Two</span>
      </lk-stack>,
    );
    expect(root.shadowRoot?.querySelector('slot')).not.toBeNull();
    expect(root.textContent).toContain('One');
    expect(root.textContent).toContain('Two');
  });

  it('defaults to a vertical stack with gap 4', async () => {
    const { root } = await render(<lk-stack>Content</lk-stack>);
    expect(root.getAttribute('direction')).toBe('vertical');
    expect(root.getAttribute('gap')).toBe('4');
    expect(root.getAttribute('align')).toBe('stretch');
    expect(root.getAttribute('justify')).toBe('start');
    expect(root.hasAttribute('wrap')).toBe(false);
  });

  it('reflects layout props as attributes', async () => {
    const { root, setProps } = await render(<lk-stack>Content</lk-stack>);
    await setProps({
      direction: 'horizontal',
      gap: 8,
      align: 'center',
      justify: 'between',
      wrap: true,
    });
    expect(root.getAttribute('direction')).toBe('horizontal');
    expect(root.getAttribute('gap')).toBe('8');
    expect(root.getAttribute('align')).toBe('center');
    expect(root.getAttribute('justify')).toBe('between');
    expect(root.hasAttribute('wrap')).toBe(true);
  });

  it('accepts a zero gap', async () => {
    const { root } = await render(<lk-stack gap={0}>Content</lk-stack>);
    expect(root.getAttribute('gap')).toBe('0');
  });
});
