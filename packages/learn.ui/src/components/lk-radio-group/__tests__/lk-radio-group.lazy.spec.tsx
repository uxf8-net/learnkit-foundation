import { h, render } from '@stencil/vitest';
import { describe, expect, it } from 'vitest';
// Only the group is imported: its lk-radio children stay plain, un-upgraded elements. That is what
// the group sees while Stencil's lazy loader has not yet defined the radios.
import '../lk-radio-group.tsx';

type Group = HTMLElement & { value: string };
type Radio = HTMLElement & { checked?: boolean; tabbable?: boolean };

const radios = (root: HTMLElement) => Array.from(root.querySelectorAll('lk-radio')) as Radio[];

const press = (target: HTMLElement, key: string) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }),
  );

describe('lk-radio-group: children that are not upgraded yet', () => {
  it('reads their value and checked state from their attributes', async () => {
    const { root } = await render(
      <lk-radio-group label="Q">
        <lk-radio value="a" />
        <lk-radio value="b" checked />
      </lk-radio-group>,
    );
    expect((root as Group).value).toBe('b');
  });

  it('treats a child without a value attribute as "on", like a native radio', async () => {
    const { root } = await render(
      <lk-radio-group label="Q">
        <lk-radio checked />
      </lk-radio-group>,
    );
    expect((root as Group).value).toBe('on');
  });

  it('makes the first enabled one the tab stop, skipping a disabled one by its attribute', async () => {
    const { root } = await render(
      <lk-radio-group label="Q">
        <lk-radio value="a" disabled />
        <lk-radio value="b" />
      </lk-radio-group>,
    );
    expect(radios(root).map((r) => r.tabbable)).toEqual([false, true]);
  });

  it('moves the selection with the arrow keys, even though the radios cannot take focus yet', async () => {
    const { root } = await render(
      <lk-radio-group label="Q" value="a">
        <lk-radio value="a" />
        <lk-radio value="b" />
      </lk-radio-group>,
    );
    press(radios(root)[0] as Radio, 'ArrowDown');
    expect((root as Group).value).toBe('b');
  });
});
