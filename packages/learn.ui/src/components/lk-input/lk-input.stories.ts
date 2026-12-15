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
  title: 'Components/Input',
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
