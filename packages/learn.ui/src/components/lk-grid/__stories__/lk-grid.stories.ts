import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  gap: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16;
  align: 'stretch' | 'start' | 'center' | 'end';
}

const CELL_STYLE =
  'padding:var(--lk-space-3);min-height:var(--lk-space-10);background:var(--lk-color-action-subtle);border:var(--lk-border-width-thin) solid var(--lk-color-action);border-radius:var(--lk-radius-sm);color:var(--lk-color-text);font-family:var(--lk-font-sans);box-sizing:border-box';

const cell = (label: string) => html`<div style=${CELL_STYLE}>${label}</div>`;

const meta: Meta<Args> = {
  title: 'Components/Layout/Grid',
  tags: ['autodocs'],
  component: 'lk-grid',
  // The docs page also lists the properties of the grid item.
  subcomponents: { 'lk-grid-item': 'lk-grid-item' },
  argTypes: {
    gap: { control: 'select', options: [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16] },
    align: { control: 'inline-radio', options: ['stretch', 'start', 'center', 'end'] },
  },
  args: { gap: 4, align: 'stretch' },
  render: ({ gap, align }) => html`
    <lk-grid gap=${gap} align=${align}>
      <lk-grid-item span="12" md="6" lg="4">${cell('span 12 / md 6 / lg 4')}</lk-grid-item>
      <lk-grid-item span="12" md="6" lg="4">${cell('span 12 / md 6 / lg 4')}</lk-grid-item>
      <lk-grid-item span="12" md="12" lg="4">${cell('span 12 / md 12 / lg 4')}</lk-grid-item>
    </lk-grid>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Responsive: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Spans are mobile first: `span` applies everywhere and `sm`/`md`/`lg`/`xl` override it from that breakpoint up. Resize the viewport to see these items go from one to two to three per row.',
      },
    },
  },
};

export const TwelveColumns: Story = {
  parameters: {
    docs: { description: { story: 'The grid has 12 equal columns; each item below spans one.' } },
  },
  render: ({ gap, align }) => html`
    <lk-grid gap=${gap} align=${align}>
      ${Array.from({ length: 12 }, (_, i) => html`<lk-grid-item span="1">${cell(String(i + 1))}</lk-grid-item>`)}
    </lk-grid>`,
};

export const MixedSpans: Story = {
  render: ({ gap, align }) => html`
    <lk-grid gap=${gap} align=${align}>
      <lk-grid-item span="6">${cell('6')}</lk-grid-item>
      <lk-grid-item span="6">${cell('6')}</lk-grid-item>
      <lk-grid-item span="4">${cell('4')}</lk-grid-item>
      <lk-grid-item span="4">${cell('4')}</lk-grid-item>
      <lk-grid-item span="4">${cell('4')}</lk-grid-item>
      <lk-grid-item span="3">${cell('3')}</lk-grid-item>
      <lk-grid-item span="9">${cell('9')}</lk-grid-item>
      <lk-grid-item span="8">${cell('8')}</lk-grid-item>
      <lk-grid-item span="4">${cell('4')}</lk-grid-item>
    </lk-grid>`,
};

export const Alignment: Story = {
  args: { align: 'center' },
  parameters: {
    docs: {
      description: {
        story: '`align` positions items vertically within their row when heights differ.',
      },
    },
  },
  render: ({ gap, align }) => html`
    <lk-grid gap=${gap} align=${align}>
      <lk-grid-item span="4"><div style="${CELL_STYLE};min-height:120px">Tall</div></lk-grid-item>
      <lk-grid-item span="4">${cell('Short')}</lk-grid-item>
      <lk-grid-item span="4"><div style="${CELL_STYLE};min-height:80px">Medium</div></lk-grid-item>
    </lk-grid>`,
};

export const Nested: Story = {
  parameters: {
    docs: { description: { story: 'A grid inside a grid item starts its own 12 columns.' } },
  },
  render: ({ gap, align }) => html`
    <lk-grid gap=${gap} align=${align}>
      <lk-grid-item span="12" md="8">
        <lk-grid gap="2">
          <lk-grid-item span="6">${cell('nested 6')}</lk-grid-item>
          <lk-grid-item span="6">${cell('nested 6')}</lk-grid-item>
        </lk-grid>
      </lk-grid-item>
      <lk-grid-item span="12" md="4">${cell('4')}</lk-grid-item>
    </lk-grid>`,
};

export const AllBreakpoints: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'An item takes a `span` for every width, and `sm`, `md`, `lg` and `xl` override it from that breakpoint up (mobile first). This one goes 12, 6, 4, 3 and 2 columns wide as the viewport grows.',
      },
    },
  },
  render: ({ gap, align }) => html`
    <lk-grid gap=${gap} align=${align}>
      ${Array.from({ length: 6 }, (_, i) => html`<lk-grid-item span="12" sm="6" md="4" lg="3" xl="2">${cell(`item ${i + 1}`)}</lk-grid-item>`)}
    </lk-grid>`,
};
