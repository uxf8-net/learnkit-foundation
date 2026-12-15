import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { contrastRatio, pairs, type Rgb } from '../styles/tokens/contrast-pairs';
import { cssVar, getTokens } from './token-utils';

const meta: Meta = { title: 'Tokens/Color' };
export default meta;
type Story = StoryObj;

const HUES = ['primary', 'neutral', 'success', 'warning', 'error', 'info'];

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

/** Resolve a color role to RGB in the active theme, via the browser's computed style. */
function resolveRgb(role: string): Rgb {
  const probe = document.createElement('span');
  probe.style.color = `var(--lk-${role})`;
  document.body.appendChild(probe);
  const [r = 0, g = 0, b = 0] = (getComputedStyle(probe).color.match(/\d+(\.\d+)?/g) ?? []).map(
    Number,
  );
  probe.remove();
  return [r, g, b];
}

export const Contrast: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'WCAG 2.1 AA contrast of foreground/background roles in the active theme. Switch themes with the toolbar.',
      },
    },
  },
  render: () =>
    html`<table style="border-collapse:collapse;font-family:var(--lk-font-sans)">
      <thead><tr><th align="left">Sample</th><th align="left">Foreground on background</th><th align="right">Ratio</th><th align="right">Min</th></tr></thead>
      <tbody>${pairs.map(([fg, bg, min]) => {
        const ratio = contrastRatio(resolveRgb(fg), resolveRgb(bg));
        const pass = ratio >= min;
        return html`<tr>
          <td style="padding:var(--lk-space-1) var(--lk-space-3)"><span style="display:inline-block;padding:var(--lk-space-1) var(--lk-space-3);border:var(--lk-border-width-thin) solid var(--lk-color-border);background:var(--lk-${bg});color:var(--lk-${fg})">Aa 123</span></td>
          <td style="padding:var(--lk-space-1) var(--lk-space-3)"><code>${fg}</code> on <code>${bg}</code></td>
          <td align="right" style="padding:var(--lk-space-1) var(--lk-space-3)">${ratio.toFixed(2)} ${pass ? '✓' : '✗'}</td>
          <td align="right" style="padding:var(--lk-space-1) var(--lk-space-3)">${min}</td>
        </tr>`;
      })}</tbody>
    </table>`,
};

export const Semantic: Story = {
  render: () => {
    const tokens = getTokens('color-').filter((t) => t.value.startsWith('var('));
    return html`${tokens.map((t) => swatch(t.name, t.value, cssVar(t)))}`;
  },
};
