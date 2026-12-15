import { h, render } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';
// Only the group is imported: its lk-checkbox children stay plain, un-upgraded elements. That is
// what the group sees while Stencil's lazy loader has not yet defined the checkboxes.
import '../lk-checkbox-group.tsx';

type Group = HTMLElement & { value: string[]; required: boolean; name: string };

describe('lk-checkbox-group: children that are not upgraded yet', () => {
  it('reads their value and checked state from their attributes', async () => {
    const { root } = await render(
      <lk-checkbox-group label="Topics">
        <lk-checkbox value="a" checked />
        <lk-checkbox value="b" />
        <lk-checkbox value="c" checked />
      </lk-checkbox-group>,
    );
    expect((root as Group).value).toEqual(['a', 'c']);
  });

  it('treats a child without a value attribute as "on", like a native checkbox', async () => {
    const { root } = await render(
      <lk-checkbox-group label="Topics">
        <lk-checkbox checked />
      </lk-checkbox-group>,
    );
    expect((root as Group).value).toEqual(['on']);
  });

  it('still applies its settings to them', async () => {
    const { root } = await render(
      <lk-checkbox-group label="Topics" name="topics" required>
        <lk-checkbox value="a" />
      </lk-checkbox-group>,
    );
    const child = root.querySelector('lk-checkbox') as HTMLElement & {
      name: string;
      required: boolean;
    };
    expect(child.name).toBe('topics');
    expect(child.required).toBe(true);
    (root as Group).required = false;
    expect(child.required).toBe(false);
  });
});
