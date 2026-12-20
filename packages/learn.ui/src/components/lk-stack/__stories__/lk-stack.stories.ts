import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  direction: 'vertical' | 'horizontal';
  gap: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16;
  align: 'stretch' | 'start' | 'center' | 'end';
  justify: 'start' | 'center' | 'end' | 'between';
  wrap: boolean;
}

/** Small colored boxes with varying heights, so alignment and gaps are easy to see. */
const boxes = (count = 3) =>
  Array.from(
    { length: count },
    (_, i) => html`<div
      style="padding:var(--lk-space-2) var(--lk-space-4);min-height:calc(var(--lk-space-6) + ${i} * var(--lk-space-3));background:var(--lk-color-action-subtle);border:var(--lk-border-width-thin) solid var(--lk-color-action);border-radius:var(--lk-radius-sm);color:var(--lk-color-text);font-family:var(--lk-font-sans)"
    >
      Item ${i + 1}
    </div>`,
  );

const meta: Meta<Args> = {
  title: 'Components/Layout/Stack',
  tags: ['autodocs'],
  component: 'lk-stack',
  argTypes: {
    direction: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    gap: { control: 'select', options: [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16] },
    align: { control: 'inline-radio', options: ['stretch', 'start', 'center', 'end'] },
    justify: { control: 'inline-radio', options: ['start', 'center', 'end', 'between'] },
  },
  args: { direction: 'vertical', gap: 4, align: 'stretch', justify: 'start', wrap: false },
  render: ({ direction, gap, align, justify, wrap }) =>
    html`<lk-stack direction=${direction} gap=${gap} align=${align} justify=${justify} ?wrap=${wrap}>${boxes()}</lk-stack>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Vertical: Story = {};
export const Horizontal: Story = { args: { direction: 'horizontal' } };

export const Gaps: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The gap is a step of the spacing scale: `gap="4"` is `--lk-space-4`. These rows use `wrap`, so they reflow on a narrow screen instead of scrolling sideways.',
      },
    },
  },
  render: () =>
    html`${[0, 1, 2, 4, 8, 16].map(
      (
        gap,
      ) => html`<p style="font-family:var(--lk-font-sans);color:var(--lk-color-text-muted);margin-block:var(--lk-space-4) var(--lk-space-1)">gap="${gap}"</p>
      <lk-stack direction="horizontal" wrap gap=${gap}>${boxes()}</lk-stack>`,
    )}`,
};

export const Alignment: Story = {
  args: { direction: 'horizontal', align: 'center', justify: 'between' },
  parameters: {
    docs: {
      description: { story: '`align` works across the stack direction, `justify` along it.' },
    },
  },
  render: ({ direction, gap, align, justify, wrap }) =>
    html`<lk-stack direction=${direction} gap=${gap} align=${align} justify=${justify} ?wrap=${wrap} style="min-height:160px;border:var(--lk-border-width-thin) dashed var(--lk-color-border-strong)">${boxes()}</lk-stack>`,
};

export const Wrapping: Story = {
  args: { direction: 'horizontal', wrap: true },
  render: ({ direction, gap, align, justify, wrap }) =>
    html`<lk-stack direction=${direction} gap=${gap} align=${align} justify=${justify} ?wrap=${wrap} style="max-width:320px">${boxes(6)}</lk-stack>`,
};
