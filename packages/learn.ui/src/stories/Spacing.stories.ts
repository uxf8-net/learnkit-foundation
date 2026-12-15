import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { getTokens } from './token-utils';

const meta: Meta = { title: 'Tokens/Spacing' };
export default meta;
type Story = StoryObj;

export const Scale: Story = {
  render: () =>
    html`${getTokens('space-').map(
      (t) => html`
        <div style="display:flex;align-items:center;gap:var(--lk-space-4);margin-block:var(--lk-space-1)">
          <code style="min-width:130px">--${t.name}</code>
          <code style="min-width:80px;color:var(--lk-color-text-muted)">${t.value}</code>
          <div style="height:16px;width:var(--${t.name});background:var(--lk-color-primary-500);border-radius:2px"></div>
        </div>`,
    )}`,
};
