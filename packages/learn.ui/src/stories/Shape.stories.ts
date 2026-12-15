import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { getTokens } from './token-utils';

const meta: Meta = { title: 'Tokens/Shape & Elevation' };
export default meta;
type Story = StoryObj;

const label = (name: string, value: string) => html`
  <code style="min-width:240px">--${name}</code>
  <code style="min-width:260px;color:var(--lk-color-text-muted)">${value}</code>`;

const row = (content: unknown) => html`
  <div style="display:flex;align-items:center;gap:var(--lk-space-4);margin-block:var(--lk-space-3)">${content}</div>`;

export const BorderWidths: Story = {
  render: () =>
    html`${getTokens('border-width-').map((t) =>
      row(html`${label(t.name, t.value)}
        <div style="width:96px;height:40px;border:var(--${t.name}) solid var(--lk-color-border-strong)"></div>`),
    )}`,
};

export const Radius: Story = {
  render: () =>
    html`${getTokens('radius-').map((t) =>
      row(html`${label(t.name, t.value)}
        <div style="width:96px;height:48px;background:var(--lk-color-action-subtle);border:var(--lk-border-width-thin) solid var(--lk-color-action);border-radius:var(--${t.name})"></div>`),
    )}`,
};

export const Shadows: Story = {
  render: () =>
    html`${getTokens('shadow-').map((t) =>
      row(html`${label(t.name, t.value)}
        <div style="width:96px;height:48px;background:var(--lk-color-surface);border-radius:var(--lk-radius-md);box-shadow:var(--${t.name})"></div>`),
    )}`,
};

export const ZIndex: Story = {
  render: () => html`${getTokens('z-').map((t) => row(html`${label(t.name, t.value)}`))}`,
};

export const FocusRing: Story = {
  render: () => html`
    <p style="font-family:var(--lk-font-sans)">
      Focus ring: <code>--lk-focus-ring-width</code>, <code>--lk-focus-ring-offset</code> and the semantic color
      <code>--lk-color-border-focus</code>. Tab to the button to see it.
    </p>
    ${getTokens('focus-ring-').map((t) => row(label(t.name, t.value)))}
    <button type="button" class="demo">Focusable element</button>
    <style>
      .demo { padding: var(--lk-space-2) var(--lk-space-4); }
      .demo:focus-visible {
        outline: var(--lk-focus-ring-width) solid var(--lk-color-border-focus);
        outline-offset: var(--lk-focus-ring-offset);
      }
    </style>`,
};
