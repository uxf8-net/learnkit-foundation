import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../lk-checkbox/lk-checkbox.tsx';
import '../lk-checkbox-group.tsx';

// The test DOM has no ElementInternals; stand in for it (the checkboxes need it).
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

type Box = HTMLElement & {
  checked: boolean;
  disabled: boolean;
  required: boolean;
  invalid: boolean;
  name: string;
};
type Group = HTMLElement & {
  value: string[];
  disabled: boolean;
  required: boolean;
  name: string;
  error: string;
};

const boxes = (root: HTMLElement) => Array.from(root.querySelectorAll('lk-checkbox')) as Box[];
const q = (root: HTMLElement, selector: string) => root.shadowRoot?.querySelector(selector);

/** Simulates a user toggling a checkbox: its native control changes, then the host emits change. */
const userToggle = (box: Box, checked: boolean) => {
  box.checked = checked;
  box.dispatchEvent(new CustomEvent('change', { detail: checked, bubbles: true, composed: true }));
};

const renderGroup = (props: Record<string, unknown> = {}) =>
  render(
    <lk-checkbox-group label="Topics" {...props}>
      <lk-checkbox value="fractions" label="Fractions" />
      <lk-checkbox value="decimals" label="Decimals" />
      <lk-checkbox value="percent" label="Percentages" />
    </lk-checkbox-group>,
  );

describe('lk-checkbox-group: rendering', () => {
  it('renders a fieldset with the label as its legend', async () => {
    const { root } = await renderGroup();
    expect(q(root, 'fieldset')).not.toBeNull();
    expect(q(root, 'legend')?.textContent).toContain('Topics');
  });

  it('omits the legend when no label is given', async () => {
    const { root } = await render(
      <lk-checkbox-group>
        <lk-checkbox value="a" label="A" />
      </lk-checkbox-group>,
    );
    expect(q(root, 'legend')).toBeNull();
  });

  it('marks a required group on the legend, hidden from assistive technology', async () => {
    const { root } = await renderGroup({ required: true });
    expect(q(root, '.required-mark')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('describes the group by its hint and error', async () => {
    const { root } = await renderGroup({ hint: 'Pick any', error: 'Pick at least one' });
    const hint = q(root, '.hint') as HTMLElement;
    const error = q(root, '.error') as HTMLElement;
    expect(hint.textContent).toBe('Pick any');
    expect(error.textContent).toBe('Pick at least one');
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

describe('lk-checkbox-group: value', () => {
  it('checks the checkboxes whose value is in the group value', async () => {
    const { root } = await renderGroup({ value: ['decimals', 'percent'] });
    expect(boxes(root).map((b) => b.checked)).toEqual([false, true, true]);
  });

  it('derives its value from pre-checked checkboxes', async () => {
    const { root } = await render(
      <lk-checkbox-group label="Topics">
        <lk-checkbox value="a" label="A" checked />
        <lk-checkbox value="b" label="B" />
        <lk-checkbox value="c" label="C" checked />
      </lk-checkbox-group>,
    );
    expect((root as Group).value).toEqual(['a', 'c']);
  });

  it('updates the checkboxes when the value is set from code', async () => {
    const { root } = await renderGroup();
    (root as Group).value = ['fractions'];
    expect(boxes(root).map((b) => b.checked)).toEqual([true, false, false]);
  });

  // The group intercepts the checkboxes' events in the capture phase. The test DOM has no capture
  // phase, so these tests only look at events that are targeted at the group itself, and at what
  // reaches ancestors of the group. That the checkbox's event never reaches listeners on the group
  // is checked in a real browser.
  const groupEvents = (calls: unknown[][], group: HTMLElement) =>
    calls.map((c) => c[0] as CustomEvent<string[]>).filter((e) => e.target === group);

  it('follows the user: value and group change event carry the checked values', async () => {
    const { root } = await renderGroup();
    const onChange = vi.fn();
    root.addEventListener('change', onChange);
    userToggle(boxes(root)[0] as Box, true);
    userToggle(boxes(root)[2] as Box, true);
    expect((root as Group).value).toEqual(['fractions', 'percent']);
    const events = groupEvents(onChange.mock.calls, root);
    expect(events).toHaveLength(2);
    expect(events[1]?.detail).toEqual(['fractions', 'percent']);
    expect(events[1]?.bubbles).toBe(true);
    expect(events[1]?.composed).toBe(true);
  });

  it("keeps a checkbox's change event from continuing past the group", async () => {
    const { root } = await renderGroup();
    const atAncestor = vi.fn();
    const parent = root.parentElement as HTMLElement;
    parent.addEventListener('change', atAncestor);
    userToggle(boxes(root)[0] as Box, true);
    // The only change that continues past the group is the group's own, with the array.
    const reaching = atAncestor.mock.calls.map((c) => c[0] as CustomEvent);
    expect(reaching).toHaveLength(1);
    expect(reaching[0]?.detail).toEqual(['fractions']);
    expect(reaching[0]?.target).toBe(root);
  });
});

describe('lk-checkbox-group: applying settings to the checkboxes', () => {
  it('disables the checkboxes, and restores only what it disabled', async () => {
    const { root } = await render(
      <lk-checkbox-group label="Topics">
        <lk-checkbox value="a" label="A" />
        <lk-checkbox value="b" label="B" disabled />
      </lk-checkbox-group>,
    );
    const [a, b] = boxes(root) as [Box, Box];
    (root as Group).disabled = true;
    expect([a.disabled, b.disabled]).toEqual([true, true]);
    (root as Group).disabled = false;
    // `b` was disabled by its author, so the group leaves it alone.
    expect([a.disabled, b.disabled]).toEqual([false, true]);
  });

  it('marks the checkboxes invalid for an error, and clears it again', async () => {
    const { root } = await renderGroup({ error: 'Pick one' });
    expect(boxes(root).every((b) => b.invalid)).toBe(true);
    (root as Group).error = '';
    expect(boxes(root).some((b) => b.invalid)).toBe(false);
  });

  it('gives the group name to checkboxes without one, keeping their own', async () => {
    const { root } = await render(
      <lk-checkbox-group label="Topics" name="topics">
        <lk-checkbox value="a" label="A" />
        <lk-checkbox value="b" label="B" name="own" />
      </lk-checkbox-group>,
    );
    expect(boxes(root).map((b) => b.name)).toEqual(['topics', 'own']);
    (root as Group).name = '';
    expect(boxes(root).map((b) => b.name)).toEqual(['', 'own']);
  });

  it('requires at least one: checkboxes are required only while none is checked', async () => {
    const { root } = await renderGroup({ required: true });
    expect(boxes(root).every((b) => b.required)).toBe(true);
    userToggle(boxes(root)[1] as Box, true);
    expect(boxes(root).some((b) => b.required)).toBe(false);
    userToggle(boxes(root)[1] as Box, false);
    expect(boxes(root).every((b) => b.required)).toBe(true);
  });

  it('does not require anything when the group is not required', async () => {
    const { root } = await renderGroup();
    expect(boxes(root).some((b) => b.required)).toBe(false);
  });

  it('keeps a checkbox required by its author when the group clears its requirement', async () => {
    const { root } = await render(
      <lk-checkbox-group label="Topics" required>
        <lk-checkbox value="a" label="A" required />
        <lk-checkbox value="b" label="B" />
      </lk-checkbox-group>,
    );
    userToggle(boxes(root)[1] as Box, true);
    expect((boxes(root)[0] as Box).required).toBe(true);
    expect((boxes(root)[1] as Box).required).toBe(false);
  });
});

describe('lk-checkbox-group: reading the checkboxes', () => {
  it('trusts the checked property over a reflected attribute that lags behind it', async () => {
    const { root } = await renderGroup({ value: ['fractions'] });
    const [first] = boxes(root) as [Box];
    // Stencil reflects `checked` to the attribute asynchronously: right after unchecking from code
    // or by the user, the stale attribute is still there.
    first.setAttribute('checked', '');
    userToggle(first, false);
    expect((root as Group).value).toEqual([]);
  });
});

describe('lk-checkbox-group: form reset', () => {
  /** What form.reset() does to each form-associated checkbox: reset it, then it signals the group. */
  const resetBox = (box: Box) => {
    box.checked = false;
    box.dispatchEvent(new CustomEvent('lk-reset', { bubbles: true }));
  };

  it('re-reads its checkboxes as the form resets them, and requires a choice again', async () => {
    const { root } = await render(
      <lk-checkbox-group label="Topics" required>
        <lk-checkbox value="a" label="A" />
        <lk-checkbox value="b" label="B" />
      </lk-checkbox-group>,
    );
    const group = root as Group;
    const [a, b] = boxes(group) as [Box, Box];
    userToggle(a, true);
    userToggle(b, true);
    expect(group.value).toEqual(['a', 'b']);
    expect(a.required || b.required).toBe(false);

    resetBox(a);
    resetBox(b);

    // Synchronously: no deferred step that could leave the group's validity stale.
    expect(group.value).toEqual([]);
    expect(a.required && b.required).toBe(true);
  });

  it('keeps the signal from the checkboxes to itself', async () => {
    const { root } = await renderGroup();
    const atAncestor = vi.fn();
    (root.parentElement as HTMLElement).addEventListener('lk-reset', atAncestor);
    (boxes(root)[0] as Box).dispatchEvent(new CustomEvent('lk-reset', { bubbles: true }));
    expect(atAncestor).not.toHaveBeenCalled();
  });
});

describe('lk-checkbox-group: events from other elements', () => {
  const renderWithOther = () =>
    render(
      <lk-checkbox-group label="Topics">
        <lk-checkbox value="a" label="A" />
        <button type="button">Other</button>
      </lk-checkbox-group>,
    );

  it('leaves a change event from another element alone', async () => {
    const { root } = await renderWithOther();
    const atAncestor = vi.fn();
    (root.parentElement as HTMLElement).addEventListener('change', atAncestor);
    root
      .querySelector('button')
      ?.dispatchEvent(new CustomEvent('change', { detail: 'x', bubbles: true, composed: true }));
    expect((root as Group).value).toEqual([]);
    // Not stopped: it is not a checkbox's event, so it is not the group's business.
    expect(atAncestor).toHaveBeenCalledTimes(1);
  });

  it('leaves a reset signal from another element alone', async () => {
    const { root } = await renderWithOther();
    const atAncestor = vi.fn();
    (root.parentElement as HTMLElement).addEventListener('lk-reset', atAncestor);
    root.querySelector('button')?.dispatchEvent(new CustomEvent('lk-reset', { bubbles: true }));
    expect(atAncestor).toHaveBeenCalledTimes(1);
  });
});
