import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { getTokens } from './token-utils';

const meta: Meta = { title: 'Tokens/Motion' };
export default meta;
type Story = StoryObj;

const play = (e: Event) => {
  const box = (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>('.box');
  box?.classList.toggle('moved');
};

const demo = (label: string, value: string, transition: string) => html`
  <div style="margin-block:var(--lk-space-3)">
    <button type="button" @click=${play}>Play</button>
    <code style="margin-inline:var(--lk-space-3)">--${label}</code>
    <code style="color:var(--lk-color-text-muted)">${value}</code>
    <div style="width:320px;margin-top:var(--lk-space-2);background:var(--lk-color-surface-subtle);border-radius:4px">
      <div class="box" style="width:32px;height:32px;border-radius:4px;background:var(--lk-color-primary-500);transition:${transition}"></div>
    </div>
  </div>
  <style>
    .box.moved { transform: translateX(288px); }
  </style>`;

export const Durations: Story = {
  render: () =>
    html`${getTokens('duration-').map((t) => demo(t.name, t.value, `transform var(--${t.name}) var(--lk-ease-standard)`))}`,
};

export const Easings: Story = {
  render: () =>
    html`${getTokens('ease-').map((t) => demo(t.name, t.value, `transform var(--lk-duration-slow) var(--${t.name})`))}`,
};
