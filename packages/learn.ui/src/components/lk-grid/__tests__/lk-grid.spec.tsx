import { h, render } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';
import '../lk-grid.tsx';

describe('lk-grid', () => {
  it('renders its children through a slot', async () => {
    const { root } = await render(
      <lk-grid>
        <div>One</div>
        <div>Two</div>
      </lk-grid>,
    );
    expect(root.shadowRoot?.querySelector('slot')).not.toBeNull();
    expect(root.textContent).toContain('One');
    expect(root.textContent).toContain('Two');
  });

  it('defaults to gap 4 and stretch alignment', async () => {
    const { root } = await render(<lk-grid>Content</lk-grid>);
    expect(root.getAttribute('gap')).toBe('4');
    expect(root.getAttribute('align')).toBe('stretch');
  });

  it('reflects gap and align changes', async () => {
    const { root, setProps } = await render(<lk-grid>Content</lk-grid>);
    await setProps({ gap: 8, align: 'center' });
    expect(root.getAttribute('gap')).toBe('8');
    expect(root.getAttribute('align')).toBe('center');
  });

  it('accepts a zero gap', async () => {
    const { root } = await render(<lk-grid gap={0}>Content</lk-grid>);
    expect(root.getAttribute('gap')).toBe('0');
  });
});
