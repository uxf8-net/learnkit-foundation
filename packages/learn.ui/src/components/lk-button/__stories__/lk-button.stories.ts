import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  variant: 'primary' | 'secondary' | 'ghost';
  size: 'sm' | 'md' | 'lg';
  disabled: boolean;
  type: 'button' | 'submit' | 'reset';
  label: string;
}

const meta: Meta<Args> = {
  title: 'Components/Forms/Button',
  tags: ['autodocs'],
  component: 'lk-button',
  argTypes: {
    label: {
      description: 'The button text: the default slot of the element.',
      table: { category: 'content' },
    },
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    type: { control: 'inline-radio', options: ['button', 'submit', 'reset'] },
  },
  args: { variant: 'primary', size: 'md', disabled: false, type: 'button', label: 'Check answer' },
  render: ({ variant, size, disabled, type, label }) =>
    html`<lk-button variant=${variant} size=${size} type=${type} ?disabled=${disabled}>${label}</lk-button>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Disabled: Story = { args: { disabled: true } };

export const Sizes: Story = {
  render: () => html`
    <div style="display:flex;gap:var(--lk-space-3);align-items:center">
      <lk-button size="sm">Small</lk-button>
      <lk-button size="md">Medium</lk-button>
      <lk-button size="lg">Large</lk-button>
    </div>`,
};
