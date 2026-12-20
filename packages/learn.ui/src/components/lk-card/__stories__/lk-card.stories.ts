import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  variant: 'elevated' | 'outlined';
  padding: 'none' | 'sm' | 'md' | 'lg';
}

const meta: Meta<Args> = {
  title: 'Components/Layout/Card',
  tags: ['autodocs'],
  component: 'lk-card',
  argTypes: {
    variant: { control: 'inline-radio', options: ['elevated', 'outlined'] },
    padding: { control: 'inline-radio', options: ['none', 'sm', 'md', 'lg'] },
  },
  args: { variant: 'elevated', padding: 'md' },
  render: ({ variant, padding }) =>
    html`<lk-card variant=${variant} padding=${padding} style="max-width:360px">
      Solve for x: 2x + 3 = 11
    </lk-card>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Elevated: Story = {};
export const Outlined: Story = { args: { variant: 'outlined' } };

export const WithHeaderAndFooter: Story = {
  render: ({ variant, padding }) =>
    html`<lk-card variant=${variant} padding=${padding} style="max-width:360px">
      <h3 slot="header" style="margin:0;font-size:inherit">Exercise 1</h3>
      Solve for x: 2x + 3 = 11
      <lk-button slot="footer" size="sm">Check answer</lk-button>
    </lk-card>`,
};
