// Reads the `<option>` and `<optgroup>` children an author puts inside `lk-select`.
//
// A native `<select>` only recognises options in its own tree, so a slot can't forward them into the
// shadow root. `lk-select` parses the light-DOM children into plain data and renders its own options.

export interface OptionItem {
  kind: 'option';
  value: string;
  label: string;
  disabled: boolean;
  /** Set by the author with the `selected` attribute; used to pick the initial value. */
  selected: boolean;
}

export interface GroupItem {
  kind: 'group';
  label: string;
  disabled: boolean;
  options: OptionItem[];
}

export type SelectItem = OptionItem | GroupItem;

const text = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();

function parseOption(el: Element): OptionItem {
  const label = el.getAttribute('label') ?? text(el);
  return {
    kind: 'option',
    // As in HTML: an option without a `value` attribute takes its text as its value.
    value: el.getAttribute('value') ?? text(el),
    label,
    disabled: el.hasAttribute('disabled'),
    selected: el.hasAttribute('selected'),
  };
}

/** Parses direct `option` and `optgroup` children (one level of grouping, as in HTML). */
export function parseOptions(children: Iterable<Element>): SelectItem[] {
  const items: SelectItem[] = [];
  for (const el of children) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'option') {
      items.push(parseOption(el));
    } else if (tag === 'optgroup') {
      items.push({
        kind: 'group',
        label: el.getAttribute('label') ?? '',
        disabled: el.hasAttribute('disabled'),
        options: Array.from(el.children)
          .filter((child) => child.tagName.toLowerCase() === 'option')
          .map(parseOption),
      });
    }
  }
  return items;
}

/** All options, with the ones inside groups flattened in. */
export function flattenOptions(items: SelectItem[]): OptionItem[] {
  return items.flatMap((item) => (item.kind === 'group' ? item.options : [item]));
}

/** Whether the author already provided an option with an empty value (e.g. "None"). */
export function hasEmptyOption(items: SelectItem[]): boolean {
  return flattenOptions(items).some((option) => option.value === '');
}
