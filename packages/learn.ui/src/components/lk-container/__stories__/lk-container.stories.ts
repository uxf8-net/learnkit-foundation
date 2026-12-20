import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  size: 'sm' | 'md' | 'lg' | 'xl';
  fluid: boolean;
}

/** Page background and content boxes make the container's width and padding visible. */
const demo = (size: string, fluid: boolean, label: string) => html`
  <div style="background:var(--lk-color-surface-subtle);margin-block:var(--lk-space-4)">
    <lk-container size=${size} ?fluid=${fluid}>
      <div
        style="padding:var(--lk-space-3);background:var(--lk-color-action-subtle);border:var(--lk-border-width-thin) solid var(--lk-color-action);color:var(--lk-color-text);font-family:var(--lk-font-sans)"
      >
        ${label}
      </div>
    </lk-container>
  </div>`;

const meta: Meta<Args> = {
  title: 'Components/Layout/Container',
  tags: ['autodocs'],
  component: 'lk-container',
  parameters: { layout: 'fullscreen' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'xl'] } },
  args: { size: 'lg', fluid: false },
  render: ({ size, fluid }) => demo(size, fluid, `size="${size}"${fluid ? ' fluid' : ''}`),
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Sizes: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The maximum width is a container token (`--lk-container-sm` to `-xl`). It includes the side padding, which grows at the `md` and `lg` breakpoints. Narrow viewports show the container filling the width.',
      },
    },
  },
  render: () =>
    html`${['sm', 'md', 'lg', 'xl'].map((size) => demo(size, false, `size="${size}"`))}`,
};

export const Fluid: Story = {
  args: { fluid: true },
  parameters: {
    docs: { description: { story: '`fluid` removes the maximum width; the side padding stays.' } },
  },
};
