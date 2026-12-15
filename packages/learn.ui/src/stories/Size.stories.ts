import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { getTokens } from './token-utils';

const meta: Meta = { title: 'Tokens/Size' };
export default meta;
type Story = StoryObj;

const row = (name: string, value: string, sample: unknown) => html`
  <div style="display:flex;align-items:center;gap:var(--lk-space-4);margin-block:var(--lk-space-3)">
    <code style="min-width:240px">--${name}</code>
    <code style="min-width:80px;color:var(--lk-color-text-muted)">${value}</code>
    ${sample}
  </div>`;

export const ControlHeights: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Minimum heights of buttons and form fields, which are also their touch-target sizes. `--lk-size-control-md` is the default height of every button and field; override it on any element to resize them all at once.',
      },
    },
  },
  render: () =>
    html`${getTokens('size-control-').map((t) =>
      row(
        t.name,
        t.value,
        html`<div style="inline-size:var(--lk-space-16);block-size:var(--${t.name});background:var(--lk-color-action-subtle);border:var(--lk-border-width-thin) solid var(--lk-color-action);border-radius:var(--lk-radius-md)"></div>`,
      ),
    )}`,
};

export const ChoiceSize: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`--lk-size-choice` is the size of the box of a checkbox or radio. The tick, the dash and the radio dot are derived from it, so they scale with it.',
      },
    },
  },
  render: () =>
    html`${getTokens('size-choice').map((t) =>
      row(
        t.name,
        t.value,
        html`<lk-stack direction="horizontal" gap="4" align="center"><lk-checkbox label="Checkbox" checked></lk-checkbox><lk-radio label="Radio" checked></lk-radio></lk-stack>`,
      ),
    )}`,
};
