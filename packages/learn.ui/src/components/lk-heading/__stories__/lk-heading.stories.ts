import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  size: '' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  text: string;
}

const meta: Meta<Args> = {
  title: 'Components/Typography/Heading',
  tags: ['autodocs'],
  component: 'lk-heading',
  argTypes: {
    text: {
      description: 'The heading text: the default slot of the element.',
      table: { category: 'content' },
    },
    level: { control: 'inline-radio', options: [1, 2, 3, 4, 5, 6] },
    size: {
      control: 'select',
      options: ['', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'],
      description: 'Visual size. Empty uses the default for the level.',
    },
  },
  args: { level: 2, size: '', text: 'Fractions and decimals' },
  render: ({ level, size, text }) =>
    html`<lk-heading level=${level} size=${size || undefined}>${text}</lk-heading>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const Levels: Story = {
  parameters: {
    docs: {
      description: { story: 'Each level renders the matching `h1`–`h6` with its default size.' },
    },
  },
  render: () =>
    html`${[1, 2, 3, 4, 5, 6].map(
      (level) => html`<lk-heading level=${level}>Level ${level} heading</lk-heading>`,
    )}`,
};

export const IndependentSize: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Visual size does not change the semantic level: all of these are `h2` elements, so the document outline stays the same.',
      },
    },
  },
  render: () =>
    html`${['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'].map(
      (size) => html`<lk-heading level="2" size=${size}>Size ${size}</lk-heading>`,
    )}`,
};
