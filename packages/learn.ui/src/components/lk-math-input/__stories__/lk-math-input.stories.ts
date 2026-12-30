import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';

type Field = HTMLElement & { value: string };

/** The field in a story, once it has rendered. */
async function fieldIn(canvas: HTMLElement, index = 0): Promise<Field> {
  const host = canvas.querySelectorAll<Field>('lk-math-input')[index] as Field;
  // `hydrated` comes after the first render, when the field has told its form how valid it is.
  await waitFor(() => expect(host.classList.contains('hydrated')).toBe(true));
  return host;
}

const control = (host: HTMLElement) => host.shadowRoot?.querySelector('input') as HTMLInputElement;
const part = (host: HTMLElement, name: string) =>
  host.shadowRoot?.querySelector(`[part~="${name}"]`) as HTMLElement | null;
const message = (host: HTMLElement) => host.shadowRoot?.querySelector('.error')?.textContent ?? '';

/** Puts the focus in the field. The page may need a moment before it takes it. */
async function focusControl(host: HTMLElement) {
  await waitFor(() => {
    control(host).focus();
    expect(host.shadowRoot?.activeElement).toBe(control(host));
  });
}

/** A press on a key of the field's own keyboard, once the keyboard has rendered it. */
async function press(host: HTMLElement, id: string) {
  const keyboard = host.shadowRoot?.querySelector('lk-math-keyboard') as HTMLElement;
  await waitFor(() =>
    expect(keyboard.shadowRoot?.querySelector(`[data-key="${id}"]`)).not.toBeNull(),
  );
  await userEvent.click(keyboard.shadowRoot?.querySelector(`[data-key="${id}"]`) as HTMLElement);
}

interface Args {
  label: string;
  hint: string;
  error: string;
  placeholder: string;
  value: string;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
  keyboard: 'auto' | 'always' | 'never';
  keyboardOpen: boolean;
  keyboardPlacement: 'inline' | 'docked';
  layout: 'numpad' | 'basic' | 'algebra' | 'full';
  disabledKeys: string;
  suggestions: boolean;
  preview: boolean;
  display: 'inline' | 'block';
  locale: '' | 'en' | 'de';
  enterkeyhint: 'done' | 'go' | 'next' | 'send';
}

const meta: Meta<Args> = {
  title: 'Components/Math input/Math input',
  tags: ['autodocs'],
  component: 'lk-math-input',
  argTypes: {
    keyboard: { control: 'inline-radio', options: ['auto', 'always', 'never'] },
    keyboardPlacement: { control: 'inline-radio', options: ['inline', 'docked'] },
    layout: { control: 'inline-radio', options: ['numpad', 'basic', 'algebra', 'full'] },
    disabledKeys: {
      control: 'text',
      description: 'Ids of keys to leave out, separated by spaces: `sqrt fraction`.',
    },
    display: { control: 'inline-radio', options: ['inline', 'block'] },
    locale: {
      control: 'inline-radio',
      options: ['', 'en', 'de'],
      description: "Language of the keyboard and the spoken form. Empty uses the page's `lang`.",
    },
    enterkeyhint: { control: 'inline-radio', options: ['done', 'go', 'next', 'send'] },
  },
  args: {
    label: 'Your answer',
    hint: '',
    error: '',
    placeholder: '',
    value: '',
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    keyboard: 'auto',
    keyboardOpen: false,
    keyboardPlacement: 'inline',
    layout: 'full',
    disabledKeys: '',
    suggestions: true,
    preview: true,
    display: 'inline',
    locale: '',
    enterkeyhint: 'done',
  },
  render: (a) => html`<lk-math-input
    style="max-width:480px"
    label=${a.label}
    hint=${a.hint}
    error=${a.error}
    placeholder=${a.placeholder}
    value=${a.value}
    ?disabled=${a.disabled}
    ?readonly=${a.readonly}
    ?required=${a.required}
    ?invalid=${a.invalid}
    keyboard=${a.keyboard}
    ?keyboard-open=${a.keyboardOpen}
    keyboard-placement=${a.keyboardPlacement}
    layout=${a.layout}
    disabled-keys=${a.disabledKeys}
    .suggestions=${a.suggestions}
    .preview=${a.preview}
    display=${a.display}
    locale=${a.locale || undefined}
    enterkeyhint=${a.enterkeyhint}
  ></lk-math-input>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  args: { keyboard: 'always', value: '3x/2' },
  play: async ({ canvasElement }) => {
    const host = await fieldIn(canvasElement);
    expect(control(host).value).toBe('3x/2');
    // The preview is the typeset formula, and the field is described by how it reads aloud.
    expect(part(host, 'preview')?.querySelector('lk-math')).not.toBeNull();
    expect(host.shadowRoot?.querySelector('.spoken')?.textContent).toContain('3 x');
  },
};

export const WithHint: Story = {
  args: {
    label: 'Solve for x',
    hint: 'Write a fraction as a/b, a power as x^2',
    keyboard: 'never',
  },
};

export const Required: Story = { args: { required: true, keyboard: 'never' } };

export const Disabled: Story = {
  args: { value: 'x^2 + 1', disabled: true, keyboard: 'always' },
  play: async ({ canvasElement }) => {
    const host = await fieldIn(canvasElement);
    expect(control(host).disabled).toBe(true);
    const keyboard = host.shadowRoot?.querySelector('lk-math-keyboard') as HTMLElement & {
      disabled: boolean;
    };
    expect(keyboard.disabled).toBe(true);
  },
};

export const ReadOnly: Story = {
  args: { value: 'a^2 + b^2 = c^2', readonly: true, keyboard: 'never' },
};

export const WithPlaceholder: Story = {
  args: { placeholder: 'for example 1/2', keyboard: 'never' },
};

export const OnScreenKeyboard: Story = {
  args: { keyboard: 'always' },
  parameters: {
    docs: {
      description: {
        story:
          'With `keyboard="always"` the keyboard is shown whatever the pointer. A press on a key writes into the field, which keeps its focus and caret; the device\'s own keyboard stays away (`inputmode="none"`) until "Device keyboard" is pressed.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const host = await fieldIn(canvasElement);
    expect(control(host).getAttribute('inputmode')).toBe('none');
    await userEvent.click(control(host));
    await press(host, 'digit-3');
    await press(host, 'letter-x');
    await press(host, 'power2');
    await waitFor(() => expect(host.value).toBe('3x^2'));
    // The field still has the focus, so the caret is where the next key writes.
    expect(host.shadowRoot?.activeElement).toBe(control(host));
    expect(part(host, 'preview')?.querySelector('lk-math')).not.toBeNull();
    // The device's own keyboard can be asked for.
    await userEvent.click(part(host, 'device-keyboard') as HTMLElement);
    await waitFor(() => expect(control(host).hasAttribute('inputmode')).toBe(false));
    control(host).blur();
  },
};

export const KeyboardModes: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`auto` (the default) shows the keyboard at once when the main pointer is a finger, and behind a "Keyboard" button with a mouse; `always` shows it for both; `never` leaves a formula field with a preview. `keyboard-open` opens the `auto` keyboard from the start.',
      },
    },
  },
  render: () => html`<lk-stack gap="6" style="max-width:480px">
    <lk-math-input label="never" keyboard="never"></lk-math-input>
    <lk-math-input label="auto (mouse: behind the button)" keyboard="auto"></lk-math-input>
    <lk-math-input label="auto, opened" keyboard="auto" keyboard-open layout="numpad"></lk-math-input>
    <lk-math-input label="always" keyboard="always" layout="numpad"></lk-math-input>
  </lk-stack>`,
  play: async ({ canvasElement }) => {
    const never = await fieldIn(canvasElement, 0);
    const auto = await fieldIn(canvasElement, 1);
    const opened = await fieldIn(canvasElement, 2);
    const always = await fieldIn(canvasElement, 3);
    const keyboardOf = (host: HTMLElement) => host.shadowRoot?.querySelector('lk-math-keyboard');
    expect(keyboardOf(never)).toBeNull();
    expect(keyboardOf(opened)).not.toBeNull();
    expect(keyboardOf(always)).not.toBeNull();
    // A mouse gets the button; a touch screen gets the keyboard at once.
    const touch = matchMedia('(pointer: coarse)').matches;
    expect(keyboardOf(auto) !== null).toBe(touch);
    if (!touch) {
      const toggle = part(auto, 'keyboard-toggle') as HTMLElement;
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      await userEvent.click(toggle);
      await waitFor(() => expect(keyboardOf(auto)).not.toBeNull());
      expect(part(auto, 'keyboard-toggle')?.getAttribute('aria-expanded')).toBe('true');
    }
  },
};

export const DockedKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`keyboard-placement="docked"` lays the keyboard over the bottom of the viewport, so the page does not move. With a mouse an icon button in the field opens it; with a finger it is there while the field has focus.',
      },
    },
  },
  args: { keyboardPlacement: 'docked', layout: 'basic' },
};

export const Layouts: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`layout`, `disabled-keys` and `suggestions` go to the keyboard as they are. A number field needs only the `numpad`.',
      },
    },
  },
  render: () => html`<lk-math-input
    style="max-width:360px"
    label="Distance in km"
    keyboard="always"
    layout="numpad"
    disabled-keys="plus"
    .suggestions=${false}
    enterkeyhint="go"
  ></lk-math-input>`,
  play: async ({ canvasElement }) => {
    const host = await fieldIn(canvasElement);
    const keyboard = host.shadowRoot?.querySelector('lk-math-keyboard') as HTMLElement;
    await waitFor(() => expect(keyboard.shadowRoot?.querySelector('.page button')).not.toBeNull());
    expect(keyboard.shadowRoot?.querySelector('[data-key="plus"]')).toBeNull();
    expect(keyboard.shadowRoot?.querySelector('.suggestions')).toBeNull();
    expect(keyboard.shadowRoot?.querySelectorAll('.tab')).toHaveLength(0);
  },
};

export const PreviewBlock: Story = {
  args: { value: 'int(0..1) x^2 dx = 1/3', display: 'block', keyboard: 'never' },
};

export const WithoutPreview: Story = {
  args: { value: 'x^2', preview: false, keyboard: 'never' },
  play: async ({ canvasElement }) => {
    const host = await fieldIn(canvasElement);
    expect(part(host, 'preview')).toBeNull();
  },
};

export const ErrorWhenLeft: Story = {
  args: { keyboard: 'never' },
  parameters: {
    docs: {
      description: {
        story:
          "An unfinished formula is the normal state while typing: `x^` is on the way to `x^2`. So the message waits until the field is left, Enter is pressed, or the form is submitted. Until then the preview keeps the last formula that could be read, dimmed; then it shows the text as typed with the part that can't be read underlined.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const host = await fieldIn(canvasElement);
    await userEvent.type(control(host), 'x+1');
    await userEvent.type(control(host), '^');
    expect(message(host)).toBe('');
    await waitFor(() => expect(part(host, 'preview')?.classList.contains('is-stale')).toBe(true));
    expect(message(host)).toBe('');
    await userEvent.tab();
    await waitFor(() => expect(message(host)).toContain('end of expression'));
    expect(control(host).getAttribute('aria-invalid')).toBe('true');
    expect(part(host, 'preview')?.querySelector('.at')).not.toBeNull();
    // Fixing the text takes the message back.
    await userEvent.type(control(host), '{Backspace}2');
    await waitFor(() => expect(message(host)).toBe(''));
  },
};

export const DecimalComma: Story = {
  args: { keyboard: 'never' },
  parameters: {
    docs: {
      description: {
        story:
          'A learner who writes `0,5` has written the list "0, 5". The field leaves the value alone, and when it is left it says in its hint how to write a decimal number. The hint is not an error, so the form can still be sent.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const host = await fieldIn(canvasElement);
    await userEvent.type(control(host), '0,5');
    expect(host.shadowRoot?.querySelector('.hint')).toBeNull();
    await userEvent.tab();
    await waitFor(() =>
      expect(host.shadowRoot?.querySelector('.hint')?.textContent).toContain('use a point: 0.5'),
    );
    expect(message(host)).toBe('');
    expect(control(host).getAttribute('aria-invalid')).toBeNull();
  },
};

export const German: Story = {
  args: { locale: 'de', value: 'x^2', label: 'Deine Antwort', keyboard: 'always' },
  play: async ({ canvasElement }) => {
    const host = await fieldIn(canvasElement);
    expect(host.shadowRoot?.querySelector('.spoken')?.textContent).toBe('Gelesen: x zum Quadrat');
    expect(part(host, 'device-keyboard')?.textContent).toBe('Gerätetastatur');
  },
};

export const EnterKeyHints: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "`enterkeyhint` is what the Enter key of the device's own keyboard says: `done`, `go`, `next` or `send`. Enter submits the surrounding form.",
      },
    },
  },
  render: () => html`<lk-stack gap="4" style="max-width:360px">
    ${(['done', 'go', 'next', 'send'] as const).map(
      (hint) =>
        html`<lk-math-input label=${hint} keyboard="never" enterkeyhint=${hint}></lk-math-input>`,
    )}
  </lk-stack>`,
  play: async ({ canvasElement }) => {
    const hints = ['done', 'go', 'next', 'send'];
    for (const [i, hint] of hints.entries()) {
      expect(control(await fieldIn(canvasElement, i)).getAttribute('enterkeyhint')).toBe(hint);
    }
  },
};

export const InAForm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The field is form-associated: its value is submitted with the form, `required` and a formula that can't be read block a submit and say why, Enter submits, `form.reset()` restores the initial value, and a `<fieldset disabled>` disables it.",
      },
    },
  },
  render: () => {
    const onSubmit = (ev: SubmitEvent) => {
      ev.preventDefault();
      const form = ev.currentTarget as HTMLFormElement;
      const out = form.querySelector('output') as HTMLOutputElement;
      out.textContent = JSON.stringify(Object.fromEntries(new FormData(form)));
    };
    return html`<form @submit=${onSubmit} style="max-width:480px">
      <lk-stack gap="4">
        <lk-math-input name="answer" label="Answer" required keyboard="always" layout="basic"></lk-math-input>
        <lk-stack direction="horizontal" gap="2">
          <lk-button type="submit">Submit</lk-button>
          <lk-button type="reset" variant="secondary">Reset</lk-button>
        </lk-stack>
        <output style="font-family:var(--lk-font-mono);color:var(--lk-color-text)"></output>
      </lk-stack>
    </form>`;
  },
  play: async ({ canvasElement }) => {
    const host = await fieldIn(canvasElement);
    const form = canvasElement.querySelector('form') as HTMLFormElement;
    const output = form.querySelector('output') as HTMLOutputElement;
    // Empty: `required` makes the form invalid (checkValidity, so no browser bubble takes the focus).
    expect(form.checkValidity()).toBe(false);
    // Unreadable: stopped too, and the field says why.
    await focusControl(host);
    await userEvent.keyboard('2 + (');
    form.requestSubmit();
    await waitFor(() => expect(message(host)).not.toBe(''));
    expect(output.textContent).toBe('');
    // Readable: Enter sends it.
    await focusControl(host);
    control(host).setSelectionRange(5, 5);
    await userEvent.keyboard('{Backspace>5/}');
    await userEvent.keyboard('2 + 3{Enter}');
    await waitFor(() => expect(output.textContent).toBe('{"answer":"2 + 3"}'));
    // Reset puts the initial (empty) value back.
    form.reset();
    await waitFor(() => expect(control(host).value).toBe(''));
    control(host).blur();
  },
};
