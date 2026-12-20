import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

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
}

const options = () => html`
  <option value="half">1/2</option>
  <option value="third">1/3</option>
  <option value="quarter">1/4</option>`;

const meta: Meta<Args> = {
  title: 'Components/Forms/Select',
  tags: ['autodocs'],
  component: 'lk-select',
  parameters: {
    docs: {
      description: {
        component:
          "Author the options as `<option>` and `<optgroup>` children. The component renders a native `<select>` in its shadow root, so keyboard handling, type-ahead, accessibility and mobile pickers are the platform's own. Single selection only.",
      },
    },
  },
  args: {
    label: 'Which fraction is largest?',
    hint: '',
    error: '',
    placeholder: 'Choose one',
    value: '',
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
  },
  render: (a) => html`<lk-select
    style="max-width:360px"
    label=${a.label}
    hint=${a.hint}
    error=${a.error}
    placeholder=${a.placeholder}
    value=${a.value}
    ?disabled=${a.disabled}
    ?readonly=${a.readonly}
    ?required=${a.required}
    ?invalid=${a.invalid}
  >${options()}</lk-select>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const WithValue: Story = { args: { value: 'third' } };
export const WithHint: Story = { args: { hint: 'Compare the fractions carefully' } };
export const WithError: Story = { args: { error: 'Choose an answer to continue' } };
export const Required: Story = { args: { required: true, hint: 'Required' } };
export const Disabled: Story = { args: { value: 'half', disabled: true } };
export const ReadOnly: Story = {
  args: { value: 'half', readonly: true, hint: 'Set by your teacher' },
};

export const DisabledOption: Story = {
  render:
    () => html`<lk-select label="Which fraction is largest?" placeholder="Choose one" style="max-width:360px">
    <option value="half">1/2</option>
    <option value="third" disabled>1/3 (not available)</option>
    <option value="quarter">1/4</option>
  </lk-select>`,
};

export const WithGroups: Story = {
  render: () => html`<lk-select label="Topic" placeholder="Choose a topic" style="max-width:360px">
    <optgroup label="Arithmetic">
      <option value="add">Addition</option>
      <option value="sub">Subtraction</option>
    </optgroup>
    <optgroup label="Algebra">
      <option value="lin">Linear equations</option>
      <option value="quad">Quadratic equations</option>
    </optgroup>
  </lk-select>`,
};

export const WithEmptyOption: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'An option with an empty value (here "None") acts as the "nothing selected" choice, so no extra placeholder option is added.',
      },
    },
  },
  render: () => html`<lk-select label="Hint level" style="max-width:360px">
    <option value="">None</option>
    <option value="light">Light hints</option>
    <option value="full">Full explanations</option>
  </lk-select>`,
};

export const DynamicOptions: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The component keeps up with its `<option>` children: adding, removing or relabelling them updates the select.',
      },
    },
  },
  render: () => {
    const add = (ev: Event) => {
      const root = (ev.currentTarget as HTMLElement).closest('[data-demo]') as HTMLElement;
      const select = root.querySelector('lk-select') as HTMLElement;
      const n = select.querySelectorAll('option').length + 1;
      const option = document.createElement('option');
      option.value = `option-${n}`;
      option.textContent = `Option ${n}`;
      select.appendChild(option);
    };
    const rename = (ev: Event) => {
      const root = (ev.currentTarget as HTMLElement).closest('[data-demo]') as HTMLElement;
      const first = root.querySelector('lk-select option') as HTMLElement;
      first.textContent = `${first.textContent} (renamed)`;
    };
    return html`<div data-demo style="max-width:360px">
      <lk-stack gap="3">
        <lk-select label="Options" placeholder="Choose one">
          <option value="option-1">Option 1</option>
          <option value="option-2">Option 2</option>
        </lk-select>
        <lk-stack direction="horizontal" gap="2">
          <lk-button size="sm" variant="secondary" @click=${add}>Add option</lk-button>
          <lk-button size="sm" variant="secondary" @click=${rename}>Rename first</lk-button>
        </lk-stack>
      </lk-stack>
    </div>`;
  },
};

export const InAForm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The selected value is submitted with the form. A required select blocks the submit until the user chooses, and `form.reset()` restores the initial value.',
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
        <lk-select name="answer" label="Which fraction is largest?" placeholder="Choose one" required>${options()}</lk-select>
        <lk-stack direction="horizontal" gap="2">
          <lk-button type="submit">Submit</lk-button>
          <lk-button type="reset" variant="secondary">Reset</lk-button>
        </lk-stack>
        <output style="font-family:var(--lk-font-mono);color:var(--lk-color-text)"></output>
      </lk-stack>
    </form>`;
  },
};
