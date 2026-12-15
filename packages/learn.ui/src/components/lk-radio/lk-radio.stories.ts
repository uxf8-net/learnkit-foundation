import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  label: string;
  hint: string;
  checked: boolean;
  disabled: boolean;
  readonly: boolean;
  invalid: boolean;
}

const meta: Meta<Args> = {
  title: 'Components/Radio',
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
    checked: false,
    disabled: false,
    readonly: false,
    invalid: false,
  },
  render: (a) => html`<lk-radio
    label=${a.label}
    hint=${a.hint}
    ?checked=${a.checked}
    ?disabled=${a.disabled}
    ?readonly=${a.readonly}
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
