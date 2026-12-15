import { h, render } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';
import '../lk-heading.tsx';

const inner = (root: HTMLElement) => root.shadowRoot?.querySelector('.heading') as HTMLElement;

describe('lk-heading', () => {
  it('renders an h2 by default', async () => {
    const { root } = await render(<lk-heading>Title</lk-heading>);
    expect(inner(root).tagName.toLowerCase()).toBe('h2');
    expect(root.textContent).toContain('Title');
  });

  it.each([1, 2, 3, 4, 5, 6] as const)('renders an h%i for level %i', async (level) => {
    const { root } = await render(<lk-heading level={level}>Title</lk-heading>);
    expect(inner(root).tagName.toLowerCase()).toBe(`h${level}`);
  });

  it('maps the visual size from the level by default', async () => {
    const { root } = await render(<lk-heading level={1}>Title</lk-heading>);
    expect(inner(root).classList.contains('size-3xl')).toBe(true);
  });

  it('keeps visual size independent of the semantic level', async () => {
    const { root } = await render(
      <lk-heading level={1} size="sm">
        Title
      </lk-heading>,
    );
    expect(inner(root).tagName.toLowerCase()).toBe('h1');
    expect(inner(root).classList.contains('size-sm')).toBe(true);
    expect(inner(root).classList.contains('size-3xl')).toBe(false);
  });

  it('updates the element and size when props change', async () => {
    const { root, setProps } = await render(<lk-heading>Title</lk-heading>);
    await setProps({ level: 4 });
    expect(inner(root).tagName.toLowerCase()).toBe('h4');
    expect(inner(root).classList.contains('size-lg')).toBe(true);
  });

  it('clamps levels outside 1 to 6', async () => {
    const { root, setProps } = await render(<lk-heading>Title</lk-heading>);
    await setProps({ level: 9 });
    expect(inner(root).tagName.toLowerCase()).toBe('h6');
    await setProps({ level: 0 });
    expect(inner(root).tagName.toLowerCase()).toBe('h1');
  });

  it('falls back to h2 for non-numeric levels', async () => {
    const { root, setProps } = await render(<lk-heading>Title</lk-heading>);
    await setProps({ level: 'abc' as unknown as 1 });
    expect(inner(root).tagName.toLowerCase()).toBe('h2');
  });

  it('exposes the inner heading as a part', async () => {
    const { root } = await render(<lk-heading>Title</lk-heading>);
    expect(inner(root).getAttribute('part')).toBe('heading');
  });
});
