import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  label: string;
  hint: string;
  error: string;
  placeholder: string;
  value: string;
  rows: number;
  resize: 'vertical' | 'none';
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
}

const meta: Meta<Args> = {
  title: 'Components/Forms/Textarea',
  tags: ['autodocs'],
  component: 'lk-textarea',
  argTypes: { resize: { control: 'inline-radio', options: ['vertical', 'none'] } },
  args: {
    label: 'Explain your reasoning',
    hint: '',
    error: '',
    placeholder: '',
    value: '',
    rows: 3,
    resize: 'vertical',
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
  },
  render: (a) => html`<lk-textarea
    style="max-width:480px"
    label=${a.label}
    hint=${a.hint}
    error=${a.error}
    placeholder=${a.placeholder}
    value=${a.value}
    rows=${a.rows}
    resize=${a.resize}
    ?disabled=${a.disabled}
    ?readonly=${a.readonly}
    ?required=${a.required}
    ?invalid=${a.invalid}
  ></lk-textarea>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const WithHint: Story = { args: { hint: 'Show each step of your calculation' } };
export const WithError: Story = { args: { value: 'x', error: 'Write at least one full sentence' } };
export const Required: Story = { args: { required: true } };
export const Disabled: Story = {
  args: { value: 'This answer was already submitted.', disabled: true },
};
export const ReadOnly: Story = {
  args: { value: 'Read-only feedback from your teacher.', readonly: true },
};
export const FixedSize: Story = { args: { rows: 6, resize: 'none' } };

export const InAForm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Form-associated like `lk-input`: the value (with its line breaks) is submitted with the form, `required` and `minlength` block an invalid submit, and `form.reset()` restores the initial value.',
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
        <lk-textarea name="answer" label="Your answer" required minlength="10" hint="At least 10 characters"></lk-textarea>
        <lk-stack direction="horizontal" gap="2">
          <lk-button type="submit">Submit</lk-button>
          <lk-button type="reset" variant="secondary">Reset</lk-button>
        </lk-stack>
        <output style="font-family:var(--lk-font-mono);color:var(--lk-color-text);white-space:pre-wrap"></output>
      </lk-stack>
    </form>`;
  },
};

export const WithLimits: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`minlength` and `maxlength` are passed through to the field, and `autocomplete` can be turned off for free-form answers.',
      },
    },
  },
  render: () =>
    html`<lk-textarea style="max-width:480px" label="Your answer" minlength="20" maxlength="200" autocomplete="off" hint="Between 20 and 200 characters"></lk-textarea>`,
};
