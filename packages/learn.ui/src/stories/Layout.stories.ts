import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { getTokens } from './token-utils';

const meta: Meta = { title: 'Tokens/Layout' };
export default meta;
type Story = StoryObj;

const bar = (name: string, value: string, width: string) => html`
  <div style="margin-block:var(--lk-space-3)">
    <div style="display:flex;gap:var(--lk-space-4);margin-bottom:var(--lk-space-1)">
      <code style="min-width:220px">--${name}</code>
      <code style="color:var(--lk-color-text-muted)">${value}</code>
    </div>
    <div style="width:${width};max-width:100%;height:24px;background:var(--lk-color-action-subtle);border:var(--lk-border-width-thin) solid var(--lk-color-action);border-radius:var(--lk-radius-sm)"></div>
  </div>`;

export const Breakpoints: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Mobile-first minimum widths. CSS custom properties cannot be used in media queries, so in Sass use `@include layout.up(md)` from `styles/tokens/_layout.scss`; both come from the same map.',
      },
    },
  },
  render: () =>
    html`${getTokens('breakpoint-').map((t) => bar(t.name, t.value, `var(--${t.name})`))}`,
};

export const Containers: Story = {
  parameters: {
    docs: {
      description: { story: 'Maximum content widths for `lk-container`, one per breakpoint.' },
    },
  },
  render: () =>
    html`${getTokens('container-').map((t) => bar(t.name, t.value, `var(--${t.name})`))}`,
};
