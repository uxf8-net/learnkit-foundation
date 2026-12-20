import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  variant: 'body' | 'lead' | 'small';
  text: string;
}

const LOREM =
  'Learning sticks when practice is spaced and varied. Short, focused exercises build fluency, while mixed review keeps older skills fresh and shows where a concept still needs attention.';

const meta: Meta<Args> = {
  title: 'Components/Typography/Paragraph',
  tags: ['autodocs'],
  component: 'lk-paragraph',
  argTypes: {
    text: {
      description: 'The paragraph text: the default slot of the element.',
      table: { category: 'content' },
    },
    variant: { control: 'inline-radio', options: ['body', 'lead', 'small'] },
  },
  args: { variant: 'body', text: LOREM },
  render: ({ variant, text }) => html`<lk-paragraph variant=${variant}>${text}</lk-paragraph>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Body: Story = {};
export const Lead: Story = { args: { variant: 'lead' } };
export const Small: Story = { args: { variant: 'small' } };

export const Rhythm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Consecutive paragraphs and headings are separated by one spacing step; the last child has no trailing margin. Line length is capped at 65ch (override with `--lk-paragraph-measure`).',
      },
    },
  },
  render: () => html`
    <lk-heading level="2">Spaced repetition</lk-heading>
    <lk-paragraph variant="lead">${LOREM}</lk-paragraph>
    <lk-paragraph>${LOREM} ${LOREM}</lk-paragraph>
    <lk-paragraph variant="small">${LOREM}</lk-paragraph>`,
};

export const CustomMeasure: Story = {
  render: () => html`<lk-paragraph style="--lk-paragraph-measure: 40ch">${LOREM}</lk-paragraph>`,
};
