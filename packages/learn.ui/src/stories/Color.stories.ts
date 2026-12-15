import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { cssVar, getTokens } from './token-utils';

const meta: Meta = { title: 'Tokens/Color' };
export default meta;
type Story = StoryObj;

const HUES = ['primary', 'neutral', 'success', 'warning', 'error'];

const swatch = (name: string, value: string, color: string) => html`
  <div style="display:flex;align-items:center;gap:var(--lk-space-3);margin-block:var(--lk-space-1)">
    <div style="width:56px;height:32px;border-radius:4px;border:1px solid var(--lk-color-border);background:${color}"></div>
    <code style="min-width:240px">--${name}</code>
    <code style="color:var(--lk-color-text-muted)">${value}</code>
  </div>`;

export const Palette: Story = {
  render: () => {
    const all = getTokens('color-');
    return html`${HUES.map((hue) => {
      const tokens = all.filter((t) => t.name.startsWith(`lk-color-${hue}-`));
      return html`<h3 style="font-family:var(--lk-font-sans)">${hue}</h3>${tokens.map((t) => swatch(t.name, t.value, cssVar(t)))}`;
    })}`;
  },
};

export const Semantic: Story = {
  render: () => {
    const tokens = getTokens('color-').filter((t) => t.value.startsWith('var('));
    return html`${tokens.map((t) => swatch(t.name, t.value, cssVar(t)))}`;
  },
};
