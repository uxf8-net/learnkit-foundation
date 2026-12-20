import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  label: string;
  hint: string;
  error: string;
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
}

const meta: Meta<Args> = {
  title: 'Components/Forms/Checkbox',
  tags: ['autodocs'],
  component: 'lk-checkbox',
  args: {
    label: 'Show hints while I practice',
    hint: '',
    error: '',
    checked: false,
    indeterminate: false,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
  },
  render: (a) => html`<lk-checkbox
    label=${a.label}
    hint=${a.hint}
    error=${a.error}
    ?checked=${a.checked}
    ?indeterminate=${a.indeterminate}
    ?disabled=${a.disabled}
    ?readonly=${a.readonly}
    ?required=${a.required}
    ?invalid=${a.invalid}
  ></lk-checkbox>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const Checked: Story = { args: { checked: true } };
export const Indeterminate: Story = { args: { label: 'Select all topics', indeterminate: true } };
export const WithHint: Story = { args: { hint: 'You can turn this off in settings later' } };
export const WithError: Story = {
  args: { label: 'I accept the terms', error: 'You need to accept to continue' },
};
export const Required: Story = { args: { label: 'I accept the terms', required: true } };
export const Disabled: Story = { args: { checked: true, disabled: true } };
export const ReadOnly: Story = {
  args: { checked: true, readonly: true, hint: 'Set by your teacher' },
};

export const RichLabel: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Labels that need markup go in the slot; the `label` prop is for plain text.',
      },
    },
  },
  render: () => html`<lk-checkbox>I have read the <a href="#terms">terms of use</a></lk-checkbox>`,
};

export const SelectAll: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`indeterminate` shows a mixed state, for example on a "select all" checkbox. It is visual only: toggling clears it, and `checked` decides what is submitted.',
      },
    },
  },
  render: () => {
    const sync = (ev: Event) => {
      const root = (ev.currentTarget as HTMLElement).closest('[data-select-all]') as HTMLElement;
      const all = root.querySelector('#all') as HTMLElement & {
        checked: boolean;
        indeterminate: boolean;
      };
      const items = Array.from(root.querySelectorAll('.item')) as Array<
        HTMLElement & { checked: boolean }
      >;
      const checked = items.filter((i) => i.checked).length;
      all.checked = checked === items.length;
      all.indeterminate = checked > 0 && checked < items.length;
    };
    const toggleAll = (ev: Event) => {
      const root = (ev.currentTarget as HTMLElement).closest('[data-select-all]') as HTMLElement;
      const all = ev.currentTarget as HTMLElement & { checked: boolean };
      for (const item of Array.from(root.querySelectorAll('.item')) as Array<
        HTMLElement & { checked: boolean }
      >) {
        item.checked = all.checked;
      }
    };
    return html`<lk-stack gap="2" data-select-all>
      <lk-checkbox id="all" label="Select all topics" indeterminate @change=${toggleAll}></lk-checkbox>
      <lk-stack gap="2" style="padding-inline-start:var(--lk-space-6)">
        <lk-checkbox class="item" label="Fractions" checked @change=${sync}></lk-checkbox>
        <lk-checkbox class="item" label="Decimals" @change=${sync}></lk-checkbox>
        <lk-checkbox class="item" label="Percentages" @change=${sync}></lk-checkbox>
      </lk-stack>
    </lk-stack>`;
  },
};

export const InAForm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'While checked, `value` is submitted under `name` (a checkbox with no `value` submits "on", like a native one). `required` blocks the submit until it is checked, and `form.reset()` restores the initial state.',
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
    return html`<form @submit=${onSubmit}>
      <lk-stack gap="4">
        <lk-checkbox name="terms" value="accepted" label="I accept the terms" required></lk-checkbox>
        <lk-checkbox name="newsletter" label="Send me practice reminders"></lk-checkbox>
        <lk-stack direction="horizontal" gap="2">
          <lk-button type="submit">Submit</lk-button>
          <lk-button type="reset" variant="secondary">Reset</lk-button>
        </lk-stack>
        <output style="font-family:var(--lk-font-mono);color:var(--lk-color-text)"></output>
      </lk-stack>
    </form>`;
  },
};
