import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../lk-radio/lk-radio.tsx';
import '../lk-radio-group.tsx';

// The test DOM has no ElementInternals; stand in for it (the radios need it).
const internals = { setFormValue: vi.fn(), setValidity: vi.fn(), form: null };
const proto = HTMLElement.prototype as unknown as { attachInternals?: () => unknown };
let original: (() => unknown) | undefined;

beforeEach(() => {
  original = proto.attachInternals;
  proto.attachInternals = () => internals;
});

afterEach(() => {
  proto.attachInternals = original as () => unknown;
});

type Radio = HTMLElement & {
  checked: boolean;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
  name: string;
  tabbable: boolean;
  setFocus: () => Promise<void>;
};
type Group = HTMLElement & {
  value: string;
  disabled: boolean;
  required: boolean;
  name: string;
  error: string;
};

const radios = (root: HTMLElement) => Array.from(root.querySelectorAll('lk-radio')) as Radio[];
const q = (root: HTMLElement, selector: string) => root.shadowRoot?.querySelector(selector);

/** Simulates a user selecting a radio: it becomes checked, then its host emits change. */
const userSelect = (radio: Radio) => {
  radio.checked = true;
  radio.dispatchEvent(new CustomEvent('change', { detail: true, bubbles: true, composed: true }));
};

/** Simulates a key press on a radio. */
const press = (radio: Radio, key: string) => {
  const ev = new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true });
  radio.dispatchEvent(ev);
  return ev;
};

const renderGroup = (props: Record<string, unknown> = {}) =>
  render(
    <lk-radio-group label="Which is larger?" {...props}>
      <lk-radio value="half" label="1/2" />
      <lk-radio value="third" label="1/3" />
      <lk-radio value="quarter" label="1/4" />
    </lk-radio-group>,
  );

describe('lk-radio-group: rendering', () => {
  it('renders a fieldset with the radiogroup role and the label as its legend', async () => {
    const { root } = await renderGroup();
    expect(q(root, 'fieldset')?.getAttribute('role')).toBe('radiogroup');
    expect(q(root, 'legend')?.textContent).toContain('Which is larger?');
  });

  it('omits the legend when no label is given', async () => {
    const { root } = await render(
      <lk-radio-group>
        <lk-radio value="a" label="A" />
      </lk-radio-group>,
    );
    expect(q(root, 'legend')).toBeNull();
  });

  it('announces a required group as required, and marks the legend', async () => {
    const { root, setProps } = await renderGroup();
    expect(q(root, 'fieldset')?.hasAttribute('aria-required')).toBe(false);
    await setProps({ required: true });
    expect(q(root, 'fieldset')?.getAttribute('aria-required')).toBe('true');
    expect(q(root, '.required-mark')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('describes the group by its hint and error', async () => {
    const { root } = await renderGroup({ hint: 'Choose one', error: 'Choose an answer' });
    const hint = q(root, '.hint') as HTMLElement;
    const error = q(root, '.error') as HTMLElement;
    expect(error.getAttribute('aria-live')).toBe('polite');
    expect(q(root, 'fieldset')?.getAttribute('aria-describedby')).toBe(`${hint.id} ${error.id}`);
  });

  it('defaults to a vertical layout and reflects the direction', async () => {
    const { root, setProps } = await renderGroup();
    expect(root.getAttribute('direction')).toBe('vertical');
    await setProps({ direction: 'horizontal' });
    expect(root.getAttribute('direction')).toBe('horizontal');
  });
});

describe('lk-radio-group: value', () => {
  it('selects the radio whose value is the group value, and only that one', async () => {
    const { root } = await renderGroup({ value: 'third' });
    expect(radios(root).map((r) => r.checked)).toEqual([false, true, false]);
  });

  it('derives its value from a pre-selected radio', async () => {
    const { root } = await render(
      <lk-radio-group label="Q">
        <lk-radio value="a" label="A" />
        <lk-radio value="b" label="B" checked />
      </lk-radio-group>,
    );
    expect((root as Group).value).toBe('b');
  });

  it('has an empty value while nothing is selected', async () => {
    const { root } = await renderGroup();
    expect((root as Group).value).toBe('');
  });

  it('moves the selection when the value is set from code, and clears it for an unknown value', async () => {
    const { root } = await renderGroup();
    (root as Group).value = 'quarter';
    expect(radios(root).map((r) => r.checked)).toEqual([false, false, true]);
    (root as Group).value = 'nothing';
    expect(radios(root).map((r) => r.checked)).toEqual([false, false, false]);
    (root as Group).value = '';
    expect(radios(root).map((r) => r.checked)).toEqual([false, false, false]);
  });

  it('keeps only one radio selected: selecting another unselects the first', async () => {
    const { root } = await renderGroup();
    userSelect(radios(root)[0] as Radio);
    userSelect(radios(root)[2] as Radio);
    expect((root as Group).value).toBe('quarter');
    expect(radios(root).map((r) => r.checked)).toEqual([false, false, true]);
  });

  // The group intercepts the radios' events in the capture phase. The test DOM has no capture
  // phase, so these tests only look at events targeted at the group, and at what reaches
  // ancestors. That the radio's event never reaches listeners on the group is checked in a browser.
  it('emits one change from the group with the selected value', async () => {
    const { root } = await renderGroup();
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    userSelect(radios(root)[1] as Radio);
    const own = onChange.mock.calls
      .map((c) => c[0] as CustomEvent<string>)
      .filter((e) => e.target === root);
    expect(own).toHaveLength(1);
    expect(own[0]?.detail).toBe('third');
    expect(own[0]?.bubbles).toBe(true);
    expect(own[0]?.composed).toBe(true);
  });

  it("keeps a radio's change event from continuing past the group", async () => {
    const { root } = await renderGroup();
    const atAncestor = vi.fn();
    (root.parentElement as HTMLElement).addEventListener('change', atAncestor);
    userSelect(radios(root)[0] as Radio);
    const reaching = atAncestor.mock.calls.map((c) => c[0] as CustomEvent);
    expect(reaching).toHaveLength(1);
    expect(reaching[0]?.detail).toBe('half');
    expect(reaching[0]?.target).toBe(root);
  });

  it('trusts the checked property over a reflected attribute that lags behind it', async () => {
    const { root } = await renderGroup({ value: 'half' });
    const [first] = radios(root) as [Radio];
    first.setAttribute('checked', '');
    first.checked = false;
    userSelect(radios(root)[1] as Radio);
    expect((root as Group).value).toBe('third');
  });
});

describe('lk-radio-group: keyboard', () => {
  it('has one tab stop: the first radio while nothing is selected', async () => {
    const { root } = await renderGroup();
    expect(radios(root).map((r) => r.tabbable)).toEqual([true, false, false]);
  });

  it('has one tab stop: the selected radio, and it follows the selection', async () => {
    const { root } = await renderGroup({ value: 'third' });
    expect(radios(root).map((r) => r.tabbable)).toEqual([false, true, false]);
    userSelect(radios(root)[2] as Radio);
    expect(radios(root).map((r) => r.tabbable)).toEqual([false, false, true]);
  });

  it('never makes a disabled radio the tab stop', async () => {
    const { root } = await render(
      <lk-radio-group label="Q">
        <lk-radio value="a" label="A" disabled />
        <lk-radio value="b" label="B" />
      </lk-radio-group>,
    );
    expect(radios(root).map((r) => r.tabbable)).toEqual([false, true]);
  });

  it.each(['ArrowDown', 'ArrowRight'])('%s selects and focuses the next radio', async (key) => {
    const { root } = await renderGroup({ value: 'half' });
    const [, second] = radios(root) as [Radio, Radio];
    const focus = vi.spyOn(second, 'setFocus');
    const ev = press(radios(root)[0] as Radio, key);
    expect((root as Group).value).toBe('third');
    expect(radios(root).map((r) => r.checked)).toEqual([false, true, false]);
    expect(focus).toHaveBeenCalled();
    expect(ev.defaultPrevented).toBe(true);
  });

  it.each(['ArrowUp', 'ArrowLeft'])('%s selects the previous radio', async (key) => {
    const { root } = await renderGroup({ value: 'third' });
    press(radios(root)[1] as Radio, key);
    expect((root as Group).value).toBe('half');
  });

  it('wraps around at both ends', async () => {
    const { root } = await renderGroup({ value: 'quarter' });
    press(radios(root)[2] as Radio, 'ArrowDown');
    expect((root as Group).value).toBe('half');
    press(radios(root)[0] as Radio, 'ArrowUp');
    expect((root as Group).value).toBe('quarter');
  });

  it('skips disabled radios', async () => {
    const { root } = await render(
      <lk-radio-group label="Q" value="a">
        <lk-radio value="a" label="A" />
        <lk-radio value="b" label="B" disabled />
        <lk-radio value="c" label="C" />
      </lk-radio-group>,
    );
    press(radios(root)[0] as Radio, 'ArrowDown');
    expect((root as Group).value).toBe('c');
  });

  it('emits the group change event when the arrow keys move the selection', async () => {
    const { root } = await renderGroup({ value: 'half' });
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    press(radios(root)[0] as Radio, 'ArrowDown');
    const own = onChange.mock.calls
      .map((c) => c[0] as CustomEvent<string>)
      .filter((e) => e.target === root);
    expect(own.map((e) => e.detail)).toEqual(['third']);
  });

  it('keeps the arrow key from scrolling the page, even with a single enabled radio', async () => {
    const { root } = await render(
      <lk-radio-group label="Q" value="a">
        <lk-radio value="a" label="A" />
      </lk-radio-group>,
    );
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    const ev = press(radios(root)[0] as Radio, 'ArrowDown');
    expect(ev.defaultPrevented).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ignores other keys', async () => {
    const { root } = await renderGroup({ value: 'half' });
    const ev = press(radios(root)[0] as Radio, 'a');
    expect(ev.defaultPrevented).toBe(false);
    expect((root as Group).value).toBe('half');
  });
});

describe('lk-radio-group: read-only', () => {
  it('announces a read-only group as such, and does not otherwise', async () => {
    const { root, setProps } = await renderGroup();
    expect(q(root, 'fieldset')?.hasAttribute('aria-readonly')).toBe(false);
    await setProps({ readonly: true });
    expect(q(root, 'fieldset')?.getAttribute('aria-readonly')).toBe('true');
  });

  it('makes the radios read-only, and restores only what it set', async () => {
    const { root } = await render(
      <lk-radio-group label="Q">
        <lk-radio value="a" label="A" />
        <lk-radio value="b" label="B" readonly />
      </lk-radio-group>,
    );
    const [a, b] = radios(root) as [Radio & { readonly: boolean }, Radio & { readonly: boolean }];
    (root as Group & { readonly: boolean }).readonly = true;
    expect([a.readonly, b.readonly]).toEqual([true, true]);
    (root as Group & { readonly: boolean }).readonly = false;
    expect([a.readonly, b.readonly]).toEqual([false, true]);
  });

  it('keeps the arrow keys from changing the selection, and from scrolling', async () => {
    const { root } = await renderGroup({ value: 'half', readonly: true });
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    const ev = press(radios(root)[0] as Radio, 'ArrowDown');
    expect(ev.defaultPrevented).toBe(true);
    expect((root as Group).value).toBe('half');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the arrow keys from selecting a read-only radio, and skips it', async () => {
    const { root } = await render(
      <lk-radio-group label="Q" value="a">
        <lk-radio value="a" label="A" />
        <lk-radio value="b" label="B" readonly />
        <lk-radio value="c" label="C" />
      </lk-radio-group>,
    );
    press(radios(root)[0] as Radio, 'ArrowDown');
    expect((root as Group).value).toBe('c');
  });
});

describe('lk-radio-group: applying settings to the radios', () => {
  it('disables the radios, and restores only what it disabled', async () => {
    const { root } = await render(
      <lk-radio-group label="Q">
        <lk-radio value="a" label="A" />
        <lk-radio value="b" label="B" disabled />
      </lk-radio-group>,
    );
    const [a, b] = radios(root) as [Radio, Radio];
    (root as Group).disabled = true;
    expect([a.disabled, b.disabled]).toEqual([true, true]);
    (root as Group).disabled = false;
    expect([a.disabled, b.disabled]).toEqual([false, true]);
  });

  it('marks the radios invalid for an error, and clears it again', async () => {
    const { root } = await renderGroup({ error: 'Choose one' });
    expect(radios(root).every((r) => r.invalid)).toBe(true);
    (root as Group).error = '';
    expect(radios(root).some((r) => r.invalid)).toBe(false);
  });

  it('gives the group name to radios without one, keeping their own', async () => {
    const { root } = await render(
      <lk-radio-group label="Q" name="answer">
        <lk-radio value="a" label="A" />
        <lk-radio value="b" label="B" name="own" />
      </lk-radio-group>,
    );
    expect(radios(root).map((r) => r.name)).toEqual(['answer', 'own']);
    (root as Group).name = '';
    expect(radios(root).map((r) => r.name)).toEqual(['', 'own']);
  });

  it('requires a selection: radios are required only while none is selected', async () => {
    const { root } = await renderGroup({ required: true });
    expect(radios(root).every((r) => r.required)).toBe(true);
    userSelect(radios(root)[1] as Radio);
    expect(radios(root).some((r) => r.required)).toBe(false);
  });

  it('does not require anything when the group is not required', async () => {
    const { root } = await renderGroup();
    expect(radios(root).some((r) => r.required)).toBe(false);
  });
});

describe('lk-radio-group: form reset', () => {
  /** What form.reset() does to each form-associated radio: reset it, then it signals the group. */
  const resetRadio = (radio: Radio) => {
    radio.checked = false;
    radio.dispatchEvent(new CustomEvent('lk-reset', { bubbles: true }));
  };

  it('re-reads its radios as the form resets them, and requires a choice again', async () => {
    const { root } = await render(
      <lk-radio-group label="Q" required>
        <lk-radio value="a" label="A" />
        <lk-radio value="b" label="B" />
      </lk-radio-group>,
    );
    const group = root as Group;
    userSelect(radios(group)[1] as Radio);
    expect(group.value).toBe('b');

    for (const radio of radios(group)) resetRadio(radio);

    // Synchronously: no deferred step that could leave the group's validity stale.
    expect(group.value).toBe('');
    expect(radios(group).every((r) => r.required)).toBe(true);
    expect(radios(group).map((r) => r.tabbable)).toEqual([true, false]);
  });

  it('keeps the signal from the radios to itself', async () => {
    const { root } = await renderGroup();
    const atAncestor = vi.fn();
    (root.parentElement as HTMLElement).addEventListener('lk-reset', atAncestor);
    (radios(root)[0] as Radio).dispatchEvent(new CustomEvent('lk-reset', { bubbles: true }));
    expect(atAncestor).not.toHaveBeenCalled();
  });
});

describe('lk-radio-group: events from other elements', () => {
  const renderWithOther = () =>
    render(
      <lk-radio-group label="Q" value="a">
        <lk-radio value="a" label="A" />
        <button type="button">Other</button>
      </lk-radio-group>,
    );

  it('leaves a change event from another element alone', async () => {
    const { root } = await renderWithOther();
    const atAncestor = vi.fn();
    (root.parentElement as HTMLElement).addEventListener('change', atAncestor);
    root
      .querySelector('button')
      ?.dispatchEvent(new CustomEvent('change', { detail: 'x', bubbles: true, composed: true }));
    expect((root as Group).value).toBe('a');
    expect(atAncestor).toHaveBeenCalledTimes(1);
  });

  it('leaves the arrow keys alone when they are pressed on another element', async () => {
    const { root } = await renderWithOther();
    const ev = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    root.querySelector('button')?.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
    expect((root as Group).value).toBe('a');
  });

  it('leaves a reset signal from another element alone', async () => {
    const { root } = await renderWithOther();
    const atAncestor = vi.fn();
    (root.parentElement as HTMLElement).addEventListener('lk-reset', atAncestor);
    root.querySelector('button')?.dispatchEvent(new CustomEvent('lk-reset', { bubbles: true }));
    expect(atAncestor).toHaveBeenCalledTimes(1);
  });
});

describe('lk-radio-group: right-to-left', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const inDirection = (direction: 'rtl' | 'ltr') =>
    vi.stubGlobal('getComputedStyle', () => ({ direction }));

  it('mirrors the horizontal arrow keys, as native radios do', async () => {
    const { root } = await renderGroup({ value: 'third' });
    inDirection('rtl');
    press(radios(root)[1] as Radio, 'ArrowRight'); // right is "previous" when reading right to left
    expect((root as Group).value).toBe('half');
    press(radios(root)[0] as Radio, 'ArrowLeft'); // and left is "next"
    expect((root as Group).value).toBe('third');
  });

  it('does not mirror the vertical arrow keys', async () => {
    const { root } = await renderGroup({ value: 'half' });
    inDirection('rtl');
    press(radios(root)[0] as Radio, 'ArrowDown');
    expect((root as Group).value).toBe('third');
  });

  it('keeps the usual direction in a left-to-right layout', async () => {
    const { root } = await renderGroup({ value: 'half' });
    inDirection('ltr');
    press(radios(root)[0] as Radio, 'ArrowRight');
    expect((root as Group).value).toBe('third');
  });
});
