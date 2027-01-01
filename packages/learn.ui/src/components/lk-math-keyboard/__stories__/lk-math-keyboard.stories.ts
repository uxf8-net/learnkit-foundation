import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import type { KeyPage, KeyPressDetail } from '../../../utils/math/keys';

type Keyboard = HTMLElement & {
  apply(
    state: { value: string; selectionStart: number; selectionEnd: number },
    keyId: string,
  ): Promise<{ value: string; selectionStart: number; selectionEnd: number; removed: string }>;
};

/** The keyboard in a story, once it has rendered its keys. */
async function keyboardIn(canvas: HTMLElement, index = 0): Promise<Keyboard> {
  const hosts = canvas.querySelectorAll<Keyboard>('lk-math-keyboard');
  const host = hosts[index] as Keyboard;
  await waitFor(() => expect(host.shadowRoot?.querySelector('.page button')).not.toBeNull());
  return host;
}

const button = (host: HTMLElement, id: string) =>
  host.shadowRoot?.querySelector(`.page [data-key="${id}"]`) as HTMLButtonElement;
const tabs = (host: HTMLElement) => [...(host.shadowRoot?.querySelectorAll('.tab') ?? [])];
const keyIds = (host: HTMLElement) =>
  [...(host.shadowRoot?.querySelectorAll('.page button') ?? [])].map((b) =>
    b.getAttribute('data-key'),
  );

interface Args {
  layout: 'numpad' | 'basic' | 'algebra' | 'full';
  disabledKeys: string;
  page: string;
  suggestions: boolean;
  locale: '' | 'en' | 'de';
  disabled: boolean;
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

const meta: Meta<Args> = {
  title: 'Components/Math input/Math keyboard',
  tags: ['autodocs'],
  component: 'lk-math-keyboard',
  argTypes: {
    layout: { control: 'inline-radio', options: ['numpad', 'basic', 'algebra', 'full'] },
    disabledKeys: {
      control: 'text',
      description: 'Ids of keys to leave out, separated by spaces: `sqrt fraction`.',
    },
    page: {
      control: 'select',
      options: ['', 'numbers', 'letters', 'functions', 'greek', 'relations', 'calculus'],
      description: 'The page of keys that is shown. Empty is the first page.',
    },
    suggestions: { control: 'boolean', description: 'The row of suggested keys.' },
    locale: {
      control: 'inline-radio',
      options: ['', 'en', 'de'],
      description: "Language of the key names. Empty uses the page's `lang`.",
    },
    disabled: { control: 'boolean' },
    value: {
      control: 'text',
      description: 'The text the keys are judged against: a power key is dimmed after a plus sign.',
    },
    selectionStart: { control: 'number', description: 'Where the caret is in `value`.' },
    selectionEnd: { control: 'number', description: 'Where the selection ends in `value`.' },
  },
  args: {
    layout: 'full',
    disabledKeys: '',
    page: '',
    suggestions: true,
    locale: '',
    disabled: false,
    value: '',
    selectionStart: 0,
    selectionEnd: 0,
  },
  render: ({
    layout,
    disabledKeys,
    page,
    suggestions,
    locale,
    disabled,
    value,
    selectionStart,
    selectionEnd,
  }) =>
    html`<lk-math-keyboard
      layout=${layout}
      disabled-keys=${disabledKeys}
      page=${page}
      .suggestions=${suggestions}
      locale=${locale || undefined}
      ?disabled=${disabled}
      value=${value}
      .selectionStart=${selectionStart}
      .selectionEnd=${selectionEnd}
    ></lk-math-keyboard>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    // Every key is a button named in words; the glyph on it is hidden from assistive technology.
    expect(button(host, 'sqrt').getAttribute('aria-label')).toBe('square root');
    expect(tabs(host)).toHaveLength(6);
  },
};

export const Numpad: Story = {
  args: { layout: 'numpad' },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    expect(tabs(host)).toHaveLength(0);
    expect(keyIds(host)).toContain('digit-0');
    expect(keyIds(host)).not.toContain('sqrt');
  },
  parameters: {
    docs: {
      description: {
        story:
          '`layout="numpad"` is for answers that are numbers: digits, the point, plus and minus.',
      },
    },
  },
};

export const Basic: Story = {
  args: { layout: 'basic' },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    expect(tabs(host)).toHaveLength(2);
  },
};

export const Algebra: Story = {
  args: { layout: 'algebra' },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    expect(tabs(host)).toHaveLength(4);
  },
};

export const Letters: Story = {
  args: { page: 'letters' },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    expect(keyIds(host)).toContain('letter-z');
  },
};

export const FollowsTheText: Story = {
  args: { value: 'x + ', selectionStart: 4, selectionEnd: 4 },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    // A power of nothing, and a bracket that closes nothing, are mistakes: those keys are dimmed.
    expect(button(host, 'power2').getAttribute('aria-disabled')).toBe('true');
    expect(button(host, 'close-paren').getAttribute('aria-disabled')).toBe('true');
    expect(button(host, 'digit-2').hasAttribute('aria-disabled')).toBe(false);
  },
  parameters: {
    docs: {
      description: {
        story:
          'The keyboard is given the text and the caret (`value`, `selectionStart`, `selectionEnd`) and judges its keys by them. A field sets them again after every key.',
      },
    },
  },
};

export const WithoutSuggestions: Story = {
  args: { suggestions: false },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    expect(host.shadowRoot?.querySelector('.suggestions')).toBeNull();
  },
};

export const LeavingKeysOut: Story = {
  args: { disabledKeys: 'sqrt fraction power power2' },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    expect(keyIds(host)).not.toContain('sqrt');
    expect(keyIds(host)).not.toContain('fraction');
    expect(keyIds(host)).toContain('digit-1');
  },
  parameters: {
    docs: {
      description: {
        story:
          '`disabledKeys` hides keys by id, so an exercise about whole numbers does not offer a square root. They are hidden, not dimmed: a dimmed key would say that there is something to find.',
      },
    },
  },
};

export const German: Story = {
  args: { locale: 'de' },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    expect(button(host, 'sqrt').getAttribute('aria-label')).toBe('Quadratwurzel');
    expect(tabs(host)[0]?.getAttribute('aria-label')).toBe('123 Zahlen');
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    const events = fn();
    host.addEventListener('lk-key', events);
    button(host, 'digit-1').click();
    expect(events).not.toHaveBeenCalled();
    expect(button(host, 'digit-1').getAttribute('aria-disabled')).toBe('true');
  },
};

const OWN_LAYOUT: KeyPage[] = [
  {
    id: 'yes-no',
    label: 'Answers',
    keys: [
      [
        {
          id: 'true',
          label: 'true',
          name: { text: 'true' },
          action: { type: 'insert', text: 'true' },
          kind: 'letter',
        },
        {
          id: 'false',
          label: 'false',
          name: { text: 'false' },
          action: { type: 'insert', text: 'false' },
          kind: 'letter',
        },
      ],
    ],
  },
];

export const OwnLayout: Story = {
  render: () =>
    html`<lk-math-keyboard .layout=${OWN_LAYOUT} .suggestions=${false}></lk-math-keyboard>`,
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    expect(keyIds(host)).toEqual(['true', 'false']);
    expect(host.shadowRoot?.querySelector('.page')?.getAttribute('aria-label')).toBe('Answers');
  },
  parameters: {
    docs: {
      description: {
        story:
          'Set the `layout` property to an array of pages for keys of your own: each key has an `id`, a `label` to draw, a `name` for assistive technology and an `action`.',
      },
    },
  },
};

export const TypingIntoAField: Story = {
  render: () => {
    const id = `answer-${Math.random().toString(36).slice(2)}`;
    return html`
      <div style="display: grid; gap: 0.5rem; max-width: 28rem">
        <label for=${id}>Your answer</label>
        <input id=${id} inputmode="none" autocomplete="off" />
        <lk-math-keyboard for=${id}></lk-math-keyboard>
      </div>
    `;
  },
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    const input = canvasElement.querySelector('input') as HTMLInputElement;
    input.focus();
    await userEvent.click(button(host, 'digit-3'));
    await userEvent.click(button(host, 'letter-x'));
    await userEvent.click(button(host, 'fraction'));
    await userEvent.click(button(host, 'digit-2'));
    expect(input.value).toBe('3x/2');
    // A press on a key leaves the focus, and so the caret, in the field.
    expect(document.activeElement).toBe(input);
    await userEvent.click(button(host, 'backspace'));
    expect(input.value).toBe('3x/');
    // Pressing Escape on a key gives the focus back to the field.
    button(host, 'digit-1').focus();
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(input);
  },
  parameters: {
    docs: {
      description: {
        story:
          '`for` names a native `input` or `textarea` to type into. The field has focus the whole time, and a hardware keyboard keeps working. `inputmode="none"` keeps the phone\'s own keyboard away; it is the page\'s choice and is not set by the keyboard.',
      },
    },
  },
};

export const UsingTheKeysAndTheEvent: Story = {
  play: async ({ canvasElement }) => {
    const host = await keyboardIn(canvasElement);
    const seen: KeyPressDetail[] = [];
    host.addEventListener('lk-key', (event) =>
      seen.push((event as CustomEvent<KeyPressDetail>).detail),
    );
    // One tab stop: the arrow keys move over the keys, Enter presses.
    button(host, 'digit-1').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
    expect(host.shadowRoot?.activeElement?.getAttribute('data-key')).toBe('digit-6');
    await userEvent.keyboard('{ArrowLeft}{ArrowDown}{ArrowDown}{ArrowLeft}');
    expect(host.shadowRoot?.activeElement?.getAttribute('data-key')).toBe('digit-0');
    await userEvent.keyboard('{Enter}');
    expect(seen).toHaveLength(1);
    expect(seen[0]?.id).toBe('digit-0');
    expect(seen[0]?.name).toBe('0');
    expect(seen[0]?.result.value).toBe('0');
    // `apply` says what a key makes of a state, without pressing it.
    const result = await host.apply(
      { value: '3x', selectionStart: 2, selectionEnd: 2 },
      'fraction',
    );
    expect(result.value).toBe('3x/');
  },
  parameters: {
    docs: {
      description: {
        story:
          'A press fires `lk-key` with the key, its name, and `result`: the text and selection the field should have afterwards. The `apply` method answers the same question for any state, without a press.',
      },
    },
  },
};
