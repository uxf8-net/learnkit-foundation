import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  label: string;
  hint: string;
  error: string;
  direction: 'vertical' | 'horizontal';
  disabled: boolean;
  required: boolean;
  invalid: boolean;
}

const options = () => html`
  <lk-checkbox value="fractions" label="Fractions"></lk-checkbox>
  <lk-checkbox value="decimals" label="Decimals"></lk-checkbox>
  <lk-checkbox value="percent" label="Percentages"></lk-checkbox>`;

const meta: Meta<Args> = {
  title: 'Components/Forms/Checkbox group',
  tags: ['autodocs'],
  component: 'lk-checkbox-group',
  argTypes: { direction: { control: 'inline-radio', options: ['vertical', 'horizontal'] } },
  args: {
    label: 'Topics to practice',
    hint: '',
    error: '',
    direction: 'vertical',
    disabled: false,
    required: false,
    invalid: false,
  },
  render: (a) => html`<lk-checkbox-group
    label=${a.label}
    hint=${a.hint}
    error=${a.error}
    direction=${a.direction}
    ?disabled=${a.disabled}
    ?required=${a.required}
    ?invalid=${a.invalid}
  >${options()}</lk-checkbox-group>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const WithHint: Story = { args: { hint: 'Choose as many as you like' } };
export const Required: Story = { args: { required: true, hint: 'Pick at least one' } };
export const WithError: Story = { args: { error: 'Pick at least one topic' } };
export const Disabled: Story = { args: { disabled: true } };
export const Horizontal: Story = { args: { direction: 'horizontal' } };

export const WithValue: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Set `value` (an array, so as a property) to check options by their `value`. `change` carries the array of checked values.',
      },
    },
  },
  render: () => {
    const onChange = (ev: Event) => {
      const out = (ev.currentTarget as HTMLElement).parentElement?.querySelector(
        'output',
      ) as HTMLOutputElement;
      out.textContent = JSON.stringify((ev as CustomEvent<string[]>).detail);
    };
    return html`<div>
      <lk-checkbox-group label="Topics to practice" .value=${['decimals']} @change=${onChange}>${options()}</lk-checkbox-group>
      <output style="display:block;margin-top:var(--lk-space-3);font-family:var(--lk-font-mono);color:var(--lk-color-text)">["decimals"]</output>
    </div>`;
  },
};

export const InAForm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Each checked checkbox submits its own `value` under the group `name`, so read them with `FormData.getAll`. A required group blocks the submit until at least one is checked.',
      },
    },
  },
  render: () => {
    const onSubmit = (ev: SubmitEvent) => {
      ev.preventDefault();
      const form = ev.currentTarget as HTMLFormElement;
      const out = form.querySelector('output') as HTMLOutputElement;
      out.textContent = JSON.stringify(new FormData(form).getAll('topics'));
    };
    return html`<form @submit=${onSubmit}>
      <lk-stack gap="4">
        <lk-checkbox-group name="topics" label="Topics to practice" required hint="Pick at least one">${options()}</lk-checkbox-group>
        <lk-stack direction="horizontal" gap="2">
          <lk-button type="submit">Submit</lk-button>
          <lk-button type="reset" variant="secondary">Reset</lk-button>
        </lk-stack>
        <output style="font-family:var(--lk-font-mono);color:var(--lk-color-text)"></output>
      </lk-stack>
    </form>`;
  },
};
