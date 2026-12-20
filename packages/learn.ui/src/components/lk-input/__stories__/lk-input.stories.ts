import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  label: string;
  hint: string;
  error: string;
  type: 'text' | 'email' | 'number' | 'password' | 'search' | 'tel' | 'url';
  placeholder: string;
  value: string;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
}

const meta: Meta<Args> = {
  title: 'Components/Forms/Input',
  tags: ['autodocs'],
  component: 'lk-input',
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'number', 'password', 'search', 'tel', 'url'],
    },
  },
  args: {
    label: 'Your answer',
    hint: '',
    error: '',
    type: 'text',
    placeholder: '',
    value: '',
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
  },
  render: (a) => html`<lk-input
    style="max-width:360px"
    label=${a.label}
    hint=${a.hint}
    error=${a.error}
    type=${a.type}
    placeholder=${a.placeholder}
    value=${a.value}
    ?disabled=${a.disabled}
    ?readonly=${a.readonly}
    ?required=${a.required}
    ?invalid=${a.invalid}
  ></lk-input>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const WithHint: Story = {
  args: { label: 'Fraction', hint: 'Write it as a/b, for example 3/4' },
};
export const WithError: Story = {
  args: { label: 'Answer', value: 'abc', type: 'number', error: 'Enter a number' },
};
export const Required: Story = { args: { label: 'Name', required: true } };
export const Disabled: Story = { args: { label: 'Name', value: 'Ada', disabled: true } };
export const ReadOnly: Story = { args: { label: 'Student ID', value: 'LK-2041', readonly: true } };

export const Types: Story = {
  parameters: {
    docs: {
      description: {
        story: '`type` changes the keyboard on touch devices and the built-in validation.',
      },
    },
  },
  render: () => html`<lk-stack gap="4" style="max-width:360px">
    ${(['text', 'email', 'number', 'password', 'search', 'tel', 'url'] as const).map(
      (type) => html`<lk-input label=${type} type=${type} placeholder=${type}></lk-input>`,
    )}
  </lk-stack>`,
};

export const InAForm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The field is form-associated: its value is submitted with the form, `required` and `type="email"` block an invalid submit, `form.reset()` restores the initial value, and a `<fieldset disabled>` disables it.',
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
    return html`<form @submit=${onSubmit} style="max-width:360px">
      <lk-stack gap="4">
        <lk-input name="name" label="Name" required value="Ada"></lk-input>
        <lk-input name="email" label="Email" type="email" required hint="We never share it"></lk-input>
        <lk-stack direction="horizontal" gap="2">
          <lk-button type="submit">Submit</lk-button>
          <lk-button type="reset" variant="secondary">Reset</lk-button>
        </lk-stack>
        <output style="font-family:var(--lk-font-mono);color:var(--lk-color-text)"></output>
      </lk-stack>
    </form>`;
  },
};

export const Constraints: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Built-in browser validation, passed through to the field: `min`, `max` and `step` for numbers, `minlength`, `maxlength` and `pattern` for text, and `autocomplete` to help autofill. Submit the form to see the browser report a violation.',
      },
    },
  },
  render:
    () => html`<form style="max-width:360px" @submit=${(ev: SubmitEvent) => ev.preventDefault()}>
    <lk-stack gap="4">
      <lk-input label="Age" type="number" min="0" max="120" step="5" value="25" hint="0 to 120, in steps of 5"></lk-input>
      <lk-input label="Username" minlength="3" maxlength="12" pattern="[A-Za-z]+" hint="3 to 12 letters" autocomplete="username"></lk-input>
      <lk-input label="Email" type="email" autocomplete="email"></lk-input>
      <lk-button type="submit">Check</lk-button>
    </lk-stack>
  </form>`,
};
