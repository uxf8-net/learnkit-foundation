import { describe, expect, it } from 'vitest';
import { flattenOptions, hasEmptyOption, parseOptions } from './select-options';

/** A minimal stand-in for DOM elements, which is all the parser reads. */
const el = (
  tag: string,
  attrs: Record<string, string> = {},
  textContent = '',
  children: Element[] = [],
): Element =>
  ({
    tagName: tag.toUpperCase(),
    textContent,
    children,
    getAttribute: (name: string) => (name in attrs ? (attrs[name] as string) : null),
    hasAttribute: (name: string) => name in attrs,
  }) as unknown as Element;

describe('parseOptions', () => {
  it('reads value, label and disabled from options', () => {
    const [a, b] = parseOptions([
      el('option', { value: 'half' }, '1/2'),
      el('option', { value: 'third', disabled: '' }, '1/3'),
    ]);
    expect(a).toEqual({
      kind: 'option',
      value: 'half',
      label: '1/2',
      disabled: false,
      selected: false,
    });
    expect(b).toMatchObject({ value: 'third', label: '1/3', disabled: true });
  });

  it('uses the text as the value when there is no value attribute, like HTML', () => {
    const [option] = parseOptions([el('option', {}, '  Quarter  ')]);
    expect(option).toMatchObject({ value: 'Quarter', label: 'Quarter' });
  });

  it('prefers the label attribute over the text for the label', () => {
    const [option] = parseOptions([
      el('option', { value: 'x', label: 'Short' }, 'A much longer text'),
    ]);
    expect(option).toMatchObject({ value: 'x', label: 'Short' });
  });

  it('collapses whitespace in text', () => {
    const [option] = parseOptions([el('option', { value: 'x' }, 'One\n   two')]);
    expect(option).toMatchObject({ label: 'One two' });
  });

  it('keeps an empty value as empty', () => {
    const [option] = parseOptions([el('option', { value: '' }, 'None')]);
    expect(option).toMatchObject({ value: '', label: 'None' });
  });

  it('reads the selected attribute', () => {
    const [option] = parseOptions([el('option', { value: 'a', selected: '' }, 'A')]);
    expect(option).toMatchObject({ selected: true });
  });

  it('parses groups with their options', () => {
    const [group] = parseOptions([
      el('optgroup', { label: 'Fractions', disabled: '' }, '', [
        el('option', { value: 'a' }, 'A'),
        el('option', { value: 'b' }, 'B'),
      ]),
    ]);
    expect(group).toMatchObject({ kind: 'group', label: 'Fractions', disabled: true });
    expect((group as { options: unknown[] }).options).toHaveLength(2);
  });

  it('ignores anything that is not an option or an optgroup', () => {
    const items = parseOptions([el('div'), el('option', { value: 'a' }, 'A'), el('span')]);
    expect(items).toHaveLength(1);
  });

  it('ignores non-option children inside a group', () => {
    const [group] = parseOptions([
      el('optgroup', { label: 'G' }, '', [el('div'), el('option', { value: 'a' }, 'A')]),
    ]);
    expect((group as { options: unknown[] }).options).toHaveLength(1);
  });
});

describe('flattenOptions and hasEmptyOption', () => {
  const items = parseOptions([
    el('option', { value: 'x' }, 'X'),
    el('optgroup', { label: 'G' }, '', [el('option', { value: 'a' }, 'A')]),
  ]);

  it('flattens grouped options in order', () => {
    expect(flattenOptions(items).map((o) => o.value)).toEqual(['x', 'a']);
  });

  it('finds an empty option, also inside a group', () => {
    expect(hasEmptyOption(items)).toBe(false);
    expect(hasEmptyOption(parseOptions([el('option', { value: '' }, 'None')]))).toBe(true);
    expect(
      hasEmptyOption(
        parseOptions([el('optgroup', { label: 'G' }, '', [el('option', { value: '' }, 'None')])]),
      ),
    ).toBe(true);
  });
});

describe('parseOptions: edge cases', () => {
  it('treats an element with no text content as an empty label', () => {
    const noText = { ...el('option', { value: 'x' }), textContent: null } as unknown as Element;
    expect(parseOptions([noText])[0]).toMatchObject({ value: 'x', label: '' });
  });

  it('gives an optgroup without a label an empty one', () => {
    const [group] = parseOptions([el('optgroup', {}, '', [el('option', { value: 'a' }, 'A')])]);
    expect(group).toMatchObject({ kind: 'group', label: '' });
  });
});
