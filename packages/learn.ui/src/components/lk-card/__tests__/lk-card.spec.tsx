import { h, render } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';
import '../lk-card.tsx';

describe('lk-card', () => {
  it('renders slotted content in the body', async () => {
    const { root } = await render(<lk-card>Hello</lk-card>);
    expect(root.shadowRoot?.querySelector('.body')).not.toBeNull();
    expect(root.textContent).toContain('Hello');
  });

  it('omits header and footer wrappers when their slots are empty', async () => {
    const { root } = await render(<lk-card>Hello</lk-card>);
    expect(root.shadowRoot?.querySelector('.header')).toBeNull();
    expect(root.shadowRoot?.querySelector('.footer')).toBeNull();
  });

  it('renders the header and footer wrappers when slotted', async () => {
    const { root } = await render(
      <lk-card>
        <h3 slot="header">Title</h3>
        Body
        <div slot="footer">Actions</div>
      </lk-card>,
    );
    expect(root.shadowRoot?.querySelector('.header slot[name="header"]')).not.toBeNull();
    expect(root.shadowRoot?.querySelector('.footer slot[name="footer"]')).not.toBeNull();
  });

  it('defaults to the elevated variant and md padding', async () => {
    const { root } = await render(<lk-card>Hello</lk-card>);
    expect(root.getAttribute('variant')).toBe('elevated');
    expect(root.getAttribute('padding')).toBe('md');
  });

  it('reflects variant and padding changes', async () => {
    const { root, setProps } = await render(<lk-card>Hello</lk-card>);
    await setProps({ variant: 'outlined', padding: 'lg' });
    expect(root.getAttribute('variant')).toBe('outlined');
    expect(root.getAttribute('padding')).toBe('lg');
  });
});

describe('lk-card: every padding and variant', () => {
  it.each(['none', 'sm', 'md', 'lg'] as const)('reflects the %s padding', async (padding) => {
    const { root } = await render(<lk-card padding={padding}>Hello</lk-card>);
    expect(root.getAttribute('padding')).toBe(padding);
  });

  it.each(['elevated', 'outlined'] as const)('reflects the %s variant', async (variant) => {
    const { root } = await render(<lk-card variant={variant}>Hello</lk-card>);
    expect(root.getAttribute('variant')).toBe(variant);
  });
});
