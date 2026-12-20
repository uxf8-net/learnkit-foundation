import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  label: string;
  hint: string;
  name: string;
  value: string;
  checked: boolean;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
  tabbable: boolean;
}

const meta: Meta<Args> = {
  title: 'Components/Forms/Radio',
  tags: ['autodocs'],
  component: 'lk-radio',
  parameters: {
    docs: {
      description: {
        component:
          'One option of a single-choice question. Use it inside `lk-radio-group`, which provides the exclusive selection, arrow-key navigation and the single tab stop. On its own a radio can be selected but not deselected.',
      },
    },
  },
  args: {
    label: '1/2',
    hint: '',
    name: '',
    value: 'half',
    checked: false,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    tabbable: true,
  },
  argTypes: {
    required: { description: 'Set by `lk-radio-group`, which requires one option of the group.' },
    tabbable: {
      description: 'Set by `lk-radio-group`, so that only one radio of a group is a tab stop.',
    },
  },
  render: (a) => html`<lk-radio
    label=${a.label}
    hint=${a.hint}
    name=${a.name}
    value=${a.value}
    .tabbable=${a.tabbable}
    ?checked=${a.checked}
    ?disabled=${a.disabled}
    ?readonly=${a.readonly}
    ?required=${a.required}
    ?invalid=${a.invalid}
  ></lk-radio>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const Checked: Story = { args: { checked: true } };
export const WithHint: Story = { args: { label: 'One half', hint: '0.5, or 50%' } };
export const Disabled: Story = { args: { checked: true, disabled: true } };
export const ReadOnly: Story = { args: { checked: true, readonly: true } };
export const Invalid: Story = { args: { invalid: true } };

export const RichLabel: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Labels that need markup go in the slot; the `label` prop is for plain text.',
      },
    },
  },
  render: () => html`<lk-radio value="half"><strong>1/2</strong> (one half)</lk-radio>`,
};
export const Required: Story = {
  args: { required: true },
  parameters: {
    docs: {
      description: {
        story:
          '`required` makes the browser block a form submit until the radio is selected. Normally `lk-radio-group` sets it on all its radios while none is selected.',
      },
    },
  },
};

export const FocusFromCode: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`setFocus()` moves keyboard focus to the radio, for example to guide the user to the next question. `lk-radio-group` uses it to follow the arrow keys.',
      },
    },
  },
  render: () => {
    const focus = (ev: Event) => {
      const radio = (ev.currentTarget as HTMLElement).parentElement?.querySelector(
        'lk-radio',
      ) as HTMLElement & { setFocus: () => Promise<void> };
      void radio.setFocus();
    };
    return html`<lk-stack gap="3" align="start">
      <lk-radio label="1/2" value="half"></lk-radio>
      <lk-button size="sm" variant="secondary" @click=${focus}>Move focus to the radio</lk-button>
    </lk-stack>`;
  },
};
