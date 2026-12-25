import { h, render } from '@stencil/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { KeyPage, KeyPressDetail } from '../../../utils/math/keys';
import { KEYS } from '../../../utils/math/keys';
import '../lk-math-keyboard.tsx';

const shadow = (root: HTMLElement) => root.shadowRoot as ShadowRoot;
const keyButtons = (root: HTMLElement) => [
  ...shadow(root).querySelectorAll<HTMLButtonElement>('.page button'),
];
const ids = (root: HTMLElement) => keyButtons(root).map((b) => b.getAttribute('data-key'));
const key = (root: HTMLElement, id: string) =>
  shadow(root).querySelector(`.page [data-key="${id}"]`) as HTMLButtonElement;
const suggestion = (root: HTMLElement) => [
  ...shadow(root).querySelectorAll<HTMLButtonElement>('.suggestions button'),
];
const tabs = (root: HTMLElement) => [...shadow(root).querySelectorAll<HTMLButtonElement>('.tab')];
const status = (root: HTMLElement) => shadow(root).querySelector('.status')?.textContent;

const listen = (root: HTMLElement, name = 'lk-key') => {
  const events: CustomEvent[] = [];
  root.addEventListener(name, (event) => events.push(event as CustomEvent));
  return events;
};

/** The detail of the first (or `index`th) event. */
const detailOf = (events: CustomEvent[], index = 0) =>
  (events[index] as CustomEvent<KeyPressDetail>).detail;

const press = (root: HTMLElement, id: string) => key(root, id).click();

function keydown(target: HTMLElement, name: string) {
  const event = new KeyboardEvent('keydown', {
    key: name,
    bubbles: true,
    composed: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
}

describe('lk-math-keyboard', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('lang');
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  describe('rendering', () => {
    it('is a labelled group with a tab for every page of the full layout', async () => {
      const { root } = await render(<lk-math-keyboard />);
      const group = shadow(root).querySelector('[part="keys"]');
      expect(group?.tagName).toBe('FIELDSET');
      expect(group?.getAttribute('aria-label')).toBe('Math keyboard');
      expect(tabs(root).map((t) => t.getAttribute('aria-label'))).toEqual([
        '123 Numbers',
        'abc Letters',
        'f(x) Functions',
        'αβγ Greek letters',
        'Relations',
        'Σ∫ Sums and integrals',
      ]);
      expect(tabs(root).map((t) => t.textContent)).toEqual([
        '123',
        'abc',
        'f(x)',
        'αβγ',
        '≤≥',
        'Σ∫',
      ]);
    });

    it('shows the first page, with every key named in words and its glyph hidden', async () => {
      const { root } = await render(<lk-math-keyboard />);
      expect(tabs(root)[0]?.getAttribute('aria-current')).toBe('true');
      expect(shadow(root).querySelector('.page')?.getAttribute('aria-label')).toBe('Numbers');
      expect(key(root, 'sqrt').getAttribute('aria-label')).toBe('square root');
      expect(key(root, 'sqrt').querySelector('span')?.getAttribute('aria-hidden')).toBe('true');
      expect(key(root, 'sqrt').textContent).toBe('√');
      expect(key(root, 'digit-7').getAttribute('aria-label')).toBe('7');
      expect(key(root, 'backspace').getAttribute('aria-label')).toBe('delete');
    });

    it('has a part for the group, tabs, suggestions, page, rows, keys of each kind and the status', async () => {
      const { root } = await render(<lk-math-keyboard />);
      const parts = new Set(
        [...shadow(root).querySelectorAll('[part]')].flatMap((n) =>
          (n.getAttribute('part') ?? '').split(/\s+/),
        ),
      );
      expect([...parts].sort()).toEqual(
        [
          'keys',
          'page-tabs',
          'page-tab',
          'suggestions',
          'page',
          'row',
          'key',
          'key-digit',
          'key-operator',
          'key-function',
          'key-letter',
          'key-control',
          'status',
        ].sort(),
      );
    });

    it('has a polite status line', async () => {
      const { root } = await render(<lk-math-keyboard />);
      const line = shadow(root).querySelector('[part="status"]');
      // An `output` element is a status.
      expect(line?.tagName).toBe('OUTPUT');
      expect(line?.getAttribute('aria-live')).toBe('polite');
    });
  });

  describe('layout', () => {
    it('has the pages of the preset', async () => {
      const { root, setProps } = await render(<lk-math-keyboard layout="basic" />);
      expect(tabs(root)).toHaveLength(2);
      await setProps({ layout: 'algebra' });
      expect(tabs(root)).toHaveLength(4);
      await setProps({ layout: 'full' });
      expect(tabs(root)).toHaveLength(6);
    });

    it('has no tabs on a numpad, which is one page', async () => {
      const { root } = await render(<lk-math-keyboard layout="numpad" />);
      expect(tabs(root)).toHaveLength(0);
      expect(shadow(root).querySelector('[part="page-tabs"]')).toBeNull();
      expect(ids(root)).toContain('digit-0');
      expect(ids(root)).not.toContain('sqrt');
    });

    it('reads an unknown layout as the full one', async () => {
      const { root } = await render(<lk-math-keyboard layout={'strange' as never} />);
      expect(tabs(root)).toHaveLength(6);
    });

    it('takes pages of its own', async () => {
      const own: KeyPage[] = [
        {
          id: 'mine',
          label: 'My keys',
          keys: [[KEYS['digit-1'] as never, KEYS['digit-2'] as never]],
        },
        { id: 'more', keys: [[KEYS['digit-3'] as never]] },
      ];
      const { root } = await render(<lk-math-keyboard layout={own} />);
      expect(tabs(root).map((t) => t.textContent)).toEqual(['My keys', 'more']);
      expect(ids(root)).toEqual(['digit-1', 'digit-2']);
    });

    it('leaves out the keys named in disabled-keys, as a list or an array', async () => {
      const { root, setProps } = await render(<lk-math-keyboard disabledKeys="sqrt, fraction" />);
      expect(ids(root)).not.toContain('sqrt');
      expect(ids(root)).not.toContain('fraction');
      expect(ids(root)).toContain('digit-1');
      await setProps({ disabledKeys: ['digit-1'] });
      expect(ids(root)).toContain('sqrt');
      expect(ids(root)).not.toContain('digit-1');
    });
  });

  describe('page', () => {
    it('shows the page it names, and falls back to the first for an unknown one', async () => {
      const { root, setProps } = await render(<lk-math-keyboard page="greek" />);
      expect(ids(root)).toContain('greek-pi');
      await setProps({ page: 'nothing' });
      expect(ids(root)).toContain('digit-1');
    });

    it('changes when a tab is pressed, and says so', async () => {
      const { root, waitForChanges } = await render(<lk-math-keyboard />);
      const events = listen(root, 'lk-page-change');
      tabs(root)[1]?.click();
      await waitForChanges();
      expect(root.getAttribute('page')).toBe('letters');
      expect(ids(root)).toContain('letter-a');
      expect(events.map((e) => e.detail)).toEqual([{ page: 'letters' }]);
      // The same page again is not a change.
      tabs(root)[1]?.click();
      expect(events).toHaveLength(1);
    });
  });

  describe('suggestions', () => {
    it('are a row of keys that fit the caret', async () => {
      const { root, setProps } = await render(<lk-math-keyboard />);
      expect(suggestion(root).map((b) => b.getAttribute('data-key'))).toEqual([
        'parens',
        'sqrt',
        'letter-x',
        'minus',
        'fraction',
      ]);
      await setProps({ value: '2' });
      expect(suggestion(root)[0]?.getAttribute('data-key')).toBe('letter-x');
      expect(shadow(root).querySelector('.suggestions')?.getAttribute('aria-label')).toBe(
        'Suggested keys',
      );
    });

    it('can be switched off', async () => {
      const { root } = await render(<lk-math-keyboard suggestions={false} />);
      expect(shadow(root).querySelector('[part~="suggestions"]')).toBeNull();
    });

    it('only offer keys of the layout', async () => {
      const { root } = await render(<lk-math-keyboard layout="numpad" />);
      expect(suggestion(root).map((b) => b.getAttribute('data-key'))).toEqual(['minus']);
      const none = await render(<lk-math-keyboard layout="numpad" disabledKeys="minus" />);
      expect(suggestion(none.root)).toEqual([]);
      expect(shadow(none.root).querySelector('.suggestions')).toBeNull();
    });
  });

  describe('locale', () => {
    it('names the keys in German with locale="de"', async () => {
      const { root } = await render(<lk-math-keyboard locale="de" />);
      expect(key(root, 'sqrt').getAttribute('aria-label')).toBe('Quadratwurzel');
      expect(shadow(root).querySelector('[part="keys"]')?.getAttribute('aria-label')).toBe(
        'Mathe-Tastatur',
      );
    });

    it('reads a locale it has no words for, or an empty one, as the language of the page', async () => {
      document.documentElement.setAttribute('lang', 'de');
      for (const locale of ['', 'xx', 'undefined']) {
        const { root } = await render(<lk-math-keyboard locale={locale as never} />);
        expect(key(root, 'sqrt').getAttribute('aria-label')).toBe('Quadratwurzel');
      }
    });

    it('follows the lang of the page, and falls back to English', async () => {
      document.documentElement.setAttribute('lang', 'de-AT');
      const german = await render(<lk-math-keyboard />);
      expect(key(german.root, 'sqrt').getAttribute('aria-label')).toBe('Quadratwurzel');
      document.documentElement.setAttribute('lang', 'fr');
      const french = await render(<lk-math-keyboard />);
      expect(key(french.root, 'sqrt').getAttribute('aria-label')).toBe('square root');
    });

    it('follows the lang of the nearest element that has one', async () => {
      const { root } = await render(
        <div lang="de">
          <lk-math-keyboard />
        </div>,
      );
      const inner = root.querySelector('lk-math-keyboard') as HTMLElement;
      expect(inner.shadowRoot?.querySelector('[data-key="sqrt"]')?.getAttribute('aria-label')).toBe(
        'Quadratwurzel',
      );
    });
  });

  describe('keys that would be a mistake', () => {
    it('are marked aria-disabled, not removed, so that the focus can stay on them', async () => {
      const { root, setProps } = await render(<lk-math-keyboard />);
      // A power of nothing.
      expect(key(root, 'power2').getAttribute('aria-disabled')).toBe('true');
      await setProps({ value: 'x', selectionStart: 1 });
      expect(key(root, 'power2').hasAttribute('aria-disabled')).toBe(false);
    });

    it('do nothing when pressed', async () => {
      const { root } = await render(<lk-math-keyboard />);
      const events = listen(root);
      press(root, 'power2');
      press(root, 'close-paren');
      expect(events).toHaveLength(0);
      expect(status(root)).toBe('');
    });

    it('are all dimmed, and nothing fires, with disabled', async () => {
      const { root } = await render(<lk-math-keyboard disabled value="x" />);
      expect(root.hasAttribute('disabled')).toBe(true);
      expect(key(root, 'digit-1').getAttribute('aria-disabled')).toBe('true');
      const events = listen(root);
      press(root, 'digit-1');
      expect(events).toHaveLength(0);
    });
  });

  describe('pressing a key', () => {
    it('fires lk-key with the key and what the text becomes', async () => {
      const { root } = await render(<lk-math-keyboard value="x" selectionStart={1} />);
      const events = listen(root);
      press(root, 'power2');
      expect(events).toHaveLength(1);
      const detail = events[0]?.detail as KeyPressDetail;
      expect(detail.id).toBe('power2');
      expect(detail.name).toBe('squared');
      expect(detail.action).toEqual({ type: 'operator', text: '^2' });
      expect(detail.result).toEqual({
        value: 'x^2',
        selectionStart: 3,
        selectionEnd: 3,
        removed: '',
      });
    });

    it('judges the key against the selection, or the end of the text if there is none', async () => {
      const { root } = await render(
        <lk-math-keyboard value="abc" selectionStart={0} selectionEnd={2} />,
      );
      const events = listen(root);
      press(root, 'digit-7');
      expect(detailOf(events).result.value).toBe('7c');
      const atEnd = await render(<lk-math-keyboard value="abc" />);
      const more = listen(atEnd.root);
      press(atEnd.root, 'digit-7');
      expect(detailOf(more).result.value).toBe('abc7');
    });

    it('bubbles out of the shadow root', async () => {
      const { root } = await render(<lk-math-keyboard />);
      const seen: string[] = [];
      document.body.addEventListener('lk-key', () => seen.push('body'));
      press(root, 'digit-1');
      expect(seen).toEqual(['body']);
    });

    it('says what the key did, in words', async () => {
      const { root, setProps } = await render(<lk-math-keyboard />);
      press(root, 'sqrt');
      await setProps({});
      expect(status(root)).toBe('square root');
      press(root, 'parens');
      await setProps({});
      expect(status(root)).toBe('brackets, cursor inside');
      press(root, 'digit-7');
      await setProps({});
      expect(status(root)).toBe('7');
    });

    it('says what was deleted, in words, and that everything was cleared', async () => {
      const { root, setProps } = await render(
        <lk-math-keyboard value="2sqrt(x)" selectionStart={9} />,
      );
      press(root, 'backspace');
      await setProps({});
      expect(status(root)).toBe('deleted close parenthesis');
      await setProps({ value: '2x^2', selectionStart: 4 });
      press(root, 'backspace');
      await setProps({});
      expect(status(root)).toBe('deleted 2');
      await setProps({ value: 'x^', selectionStart: 2 });
      press(root, 'backspace');
      await setProps({});
      expect(status(root)).toBe('deleted ^');
      press(root, 'clear');
      await setProps({});
      expect(status(root)).toBe('cleared');
    });

    it('says nothing when a delete removed nothing', async () => {
      const { root } = await render(
        <lk-math-keyboard layout="numpad" value="1" selectionStart={0} />,
      );
      press(root, 'backspace');
      expect(status(root)).toBe('');
    });

    it('in German', async () => {
      const { root, setProps } = await render(
        <lk-math-keyboard locale="de" value="12" selectionStart={2} />,
      );
      press(root, 'backspace');
      await setProps({});
      expect(status(root)).toBe('2 gelöscht');
    });

    it('can be cancelled, and the keyboard has no text of its own to change', async () => {
      const { root } = await render(<lk-math-keyboard value="x" selectionStart={1} />);
      root.addEventListener('lk-key', (event) => event.preventDefault());
      press(root, 'power2');
      expect(root.getAttribute('value')).toBeNull();
    });
  });

  describe('apply', () => {
    it('says what a key makes of a state, without pressing it', async () => {
      const { root } = await render(<lk-math-keyboard />);
      const el = root as HTMLElement & {
        apply: (
          state: { value: string; selectionStart: number; selectionEnd: number },
          id: string,
        ) => Promise<{
          value: string;
          selectionStart: number;
          selectionEnd: number;
          removed: string;
        }>;
      };
      const state = { value: '3x', selectionStart: 2, selectionEnd: 2 };
      expect(await el.apply(state, 'fraction')).toEqual({
        value: '3x/',
        selectionStart: 3,
        selectionEnd: 3,
        removed: '',
      });
      expect(await el.apply(state, 'greek-pi')).toMatchObject({ value: '3xpi' });
      expect(await el.apply(state, 'no-such-key')).toEqual({ ...state, removed: '' });
    });

    it('knows the keys of a layout of its own that are not in the table', async () => {
      const own: KeyPage[] = [
        {
          id: 'mine',
          keys: [
            [
              {
                id: 'bang',
                label: '!!',
                name: { text: 'bang' },
                action: { type: 'insert', text: '!!' },
                kind: 'operator',
              },
            ],
          ],
        },
      ];
      const { root } = await render(<lk-math-keyboard layout={own} />);
      const el = root as HTMLElement & {
        apply: (state: unknown, id: string) => Promise<{ value: string }>;
      };
      expect(
        (await el.apply({ value: 'a', selectionStart: 1, selectionEnd: 1 }, 'bang')).value,
      ).toBe('a!!');
    });
  });

  describe('for', () => {
    /** A stand-in for a native field: the test DOM has no selection and no editing commands. */
    function field(value: string, start: number, end = start) {
      const input = document.createElement('input') as HTMLInputElement & { events: string[] };
      input.id = 'answer';
      let text = value;
      let selection: [number, number] = [start, end];
      Object.defineProperties(input, {
        value: { get: () => text, set: (v: string) => (text = v), configurable: true },
        selectionStart: { get: () => selection[0], configurable: true },
        selectionEnd: { get: () => selection[1], configurable: true },
      });
      input.setSelectionRange = (a: number, b: number) => {
        selection = [a, b];
      };
      input.setRangeText = ((s: string, a: number, b: number) => {
        text = text.slice(0, a) + s + text.slice(b);
      }) as HTMLInputElement['setRangeText'];
      input.focus = vi.fn();
      document.body.appendChild(input);
      return input;
    }

    it('types into the field it names, and follows what is in it', async () => {
      vi.stubGlobal('InputEvent', Event);
      const input = field('3x', 2);
      const { root } = await render(<lk-math-keyboard for="answer" />);
      press(root, 'fraction');
      expect(input.value).toBe('3x/');
      expect(input.selectionStart).toBe(3);
      press(root, 'digit-2');
      expect(input.value).toBe('3x/2');
    });

    it('judges the keys by the text of the field, and again when it changes', async () => {
      const input = field('', 0);
      const { root, waitForChanges } = await render(<lk-math-keyboard for="answer" />);
      expect(key(root, 'power2').getAttribute('aria-disabled')).toBe('true');
      input.value = 'x';
      input.setSelectionRange(1, 1);
      input.dispatchEvent(new Event('input'));
      await waitForChanges();
      expect(key(root, 'power2').hasAttribute('aria-disabled')).toBe(false);
    });

    it('takes a field with no selection as having its caret at the end', async () => {
      const input = field('ab', 0);
      Object.defineProperty(input, 'selectionStart', { get: () => null });
      Object.defineProperty(input, 'selectionEnd', { get: () => null });
      const { root } = await render(<lk-math-keyboard for="answer" />);
      const events = listen(root);
      press(root, 'digit-1');
      expect(detailOf(events).result.value).toBe('ab1');
    });

    it('leaves the field alone when a handler cancels the event', async () => {
      const input = field('x', 1);
      const { root } = await render(<lk-math-keyboard for="answer" />);
      root.addEventListener('lk-key', (event) => event.preventDefault());
      press(root, 'power2');
      expect(input.value).toBe('x');
    });

    it('does nothing for an id that is not a text field, and when the id changes', async () => {
      const { root, setProps } = await render(
        <lk-math-keyboard for="missing" value="x" selectionStart={1} />,
      );
      const events = listen(root);
      press(root, 'power2');
      expect(events).toHaveLength(1);
      const div = document.createElement('div');
      div.id = 'plain';
      document.body.appendChild(div);
      await setProps({ for: 'plain' });
      press(root, 'power2');
      expect(events).toHaveLength(2);
      const input = field('y', 1);
      await setProps({ for: 'answer' });
      press(root, 'power2');
      expect(input.value).toBe('y^2');
      await setProps({ for: undefined });
      press(root, 'power2');
      expect(input.value).toBe('y^2');
    });

    it('lets go of the field when it is removed from the page', async () => {
      const input = field('x', 1);
      const remove = vi.spyOn(input, 'removeEventListener');
      const { root } = await render(<lk-math-keyboard for="answer" />);
      root.remove();
      expect(remove).toHaveBeenCalled();
    });

    it('gives the focus back to the field on Escape', async () => {
      const input = field('x', 1);
      const { root } = await render(<lk-math-keyboard for="answer" />);
      keydown(key(root, 'digit-7'), 'Escape');
      expect(input.focus).toHaveBeenCalled();
    });
  });

  describe('with nothing to show', () => {
    it('is an empty keyboard when every key has been left out', async () => {
      const every = Object.keys(KEYS).join(' ');
      const { root } = await render(<lk-math-keyboard layout="numpad" disabledKeys={every} />);
      expect(keyButtons(root)).toEqual([]);
      expect(shadow(root).querySelector('.page')).toBeNull();
      expect(tabs(root)).toEqual([]);
      expect(shadow(root).querySelector('[part="status"]')).not.toBeNull();
    });
  });

  describe('keyboard', () => {
    const stopOf = (root: HTMLElement) =>
      tabs(root)
        .concat(suggestion(root), keyButtons(root))
        .filter((b) => b.getAttribute('tabindex') === '0')
        .map((b) => b.getAttribute('data-stop'));

    it('is one tab stop: the first key, until another has had the focus', async () => {
      const { root, waitForChanges } = await render(<lk-math-keyboard />);
      expect(stopOf(root)).toEqual(['key:digit-7']);
      key(root, 'digit-5').dispatchEvent(
        new FocusEvent('focusin', { bubbles: true, composed: true }),
      );
      await waitForChanges();
      expect(stopOf(root)).toEqual(['key:digit-5']);
      tabs(root)[2]?.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
      await waitForChanges();
      expect(stopOf(root)).toEqual(['tab:functions']);
    });

    it('goes back to the first key when the one that had the stop is gone', async () => {
      const { root, setProps, waitForChanges } = await render(<lk-math-keyboard />);
      key(root, 'digit-5').dispatchEvent(
        new FocusEvent('focusin', { bubbles: true, composed: true }),
      );
      await waitForChanges();
      await setProps({ disabledKeys: 'digit-5' });
      expect(stopOf(root)).toEqual(['key:digit-7']);
    });

    it('moves with the arrow keys, over a row and between rows', async () => {
      const { root } = await render(<lk-math-keyboard suggestions={false} />);
      const focus = vi.fn();
      for (const button of [...keyButtons(root), ...tabs(root)]) {
        button.focus = () => focus(button.getAttribute('data-stop'));
      }
      const e = keydown(key(root, 'digit-7'), 'ArrowRight');
      expect(e.defaultPrevented).toBe(true);
      expect(focus).toHaveBeenLastCalledWith('key:digit-8');
      keydown(key(root, 'digit-8'), 'ArrowLeft');
      expect(focus).toHaveBeenLastCalledWith('key:digit-7');
      keydown(key(root, 'digit-8'), 'ArrowDown');
      expect(focus).toHaveBeenLastCalledWith('key:digit-5');
      keydown(key(root, 'digit-5'), 'ArrowUp');
      expect(focus).toHaveBeenLastCalledWith('key:digit-8');
      keydown(key(root, 'digit-7'), 'End');
      expect(focus).toHaveBeenLastCalledWith('key:backspace');
      keydown(key(root, 'backspace'), 'Home');
      expect(focus).toHaveBeenLastCalledWith('key:digit-7');
      // Up from the first key row goes to the tabs.
      keydown(key(root, 'digit-9'), 'ArrowUp');
      expect(focus).toHaveBeenLastCalledWith('tab:functions');
    });

    it('stops at the ends of a row, and keeps the other keys for the browser', async () => {
      const { root } = await render(<lk-math-keyboard suggestions={false} />);
      const focus = vi.fn();
      for (const button of keyButtons(root)) button.focus = () => focus();
      expect(keydown(key(root, 'digit-7'), 'ArrowLeft').defaultPrevented).toBe(true);
      expect(keydown(key(root, 'backspace'), 'ArrowRight').defaultPrevented).toBe(true);
      expect(focus).not.toHaveBeenCalled();
      expect(keydown(key(root, 'digit-7'), 'a').defaultPrevented).toBe(false);
      expect(keydown(key(root, 'digit-7'), 'Enter').defaultPrevented).toBe(false);
    });

    it('mirrors the arrows in a right-to-left layout', async () => {
      vi.stubGlobal('getComputedStyle', () => ({ direction: 'rtl' }));
      const { root } = await render(<lk-math-keyboard suggestions={false} />);
      const focus = vi.fn();
      for (const button of keyButtons(root))
        button.focus = () => focus(button.getAttribute('data-stop'));
      keydown(key(root, 'digit-8'), 'ArrowRight');
      expect(focus).toHaveBeenLastCalledWith('key:digit-7');
      keydown(key(root, 'digit-8'), 'ArrowLeft');
      expect(focus).toHaveBeenLastCalledWith('key:digit-9');
    });

    it('says it is done on Escape', async () => {
      const { root } = await render(<lk-math-keyboard />);
      const events = listen(root, 'lk-keyboard-exit');
      expect(keydown(key(root, 'digit-7'), 'Escape').defaultPrevented).toBe(true);
      expect(events).toHaveLength(1);
    });

    it('does nothing past the last row, and ignores focus that is not on a key', async () => {
      const { root, waitForChanges } = await render(<lk-math-keyboard suggestions={false} />);
      const last = shadow(root).querySelectorAll('.page .row').length - 1;
      const lastRow = shadow(root).querySelectorAll('.page .row')[last] as HTMLElement;
      const button = lastRow.querySelector('button') as HTMLElement;
      expect(keydown(button, 'ArrowDown').defaultPrevented).toBe(true);
      const before = root.shadowRoot?.innerHTML;
      shadow(root)
        .querySelector('.status')
        ?.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
      await waitForChanges();
      expect(root.shadowRoot?.innerHTML).toBe(before);
    });

    it('puts the focus back, next to where it was, when the key that was pressed goes away', async () => {
      const { root, setProps, waitForChanges } = await render(<lk-math-keyboard />);
      // The test DOM does not track focus: the stand-in says that a suggestion has it, until the render.
      let active: HTMLElement | null = suggestion(root)[1] as HTMLElement;
      Object.defineProperty(shadow(root), 'activeElement', {
        get: () => active,
        configurable: true,
      });
      const focused: string[] = [];
      const focus = vi
        .spyOn(Object.getPrototypeOf(suggestion(root)[0]), 'focus')
        .mockImplementation(function (this: HTMLElement) {
          focused.push(this.getAttribute('data-stop') ?? '');
        });
      try {
        // Pressing the second suggestion, `sqrt`, when it has the focus.
        press(root, 'sqrt');
        // After the render the focus is lost, as it is when a key vanishes.
        active = null;
        await setProps({ value: '2', selectionStart: 1 });
        await waitForChanges();
        // The second suggestion after `2` is `fraction`: the focus lands on the key in the same place.
        expect(focused).toEqual(['suggestion:fraction']);
        // While the focus is still somewhere inside, nothing is moved.
        active = suggestion(root)[0] as HTMLElement;
        press(root, 'digit-3');
        await setProps({ value: '23', selectionStart: 2 });
        await waitForChanges();
        expect(focused).toEqual(['suggestion:fraction']);
      } finally {
        focus.mockRestore();
      }
    });

    it('ignores key presses that are not on a button', async () => {
      const { root } = await render(<lk-math-keyboard />);
      const events = listen(root, 'lk-keyboard-exit');
      keydown(shadow(root).querySelector('.status') as HTMLElement, 'Escape');
      expect(events).toHaveLength(0);
    });

    it('does not take the focus from the field when a key is pressed with a pointer', async () => {
      const { root } = await render(<lk-math-keyboard />);
      const down = new Event('pointerdown', { bubbles: true, composed: true, cancelable: true });
      key(root, 'digit-7').dispatchEvent(down);
      expect(down.defaultPrevented).toBe(true);
      const elsewhere = new Event('pointerdown', {
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      shadow(root).querySelector('.status')?.dispatchEvent(elsewhere);
      expect(elsewhere.defaultPrevented).toBe(false);
    });
  });
});
