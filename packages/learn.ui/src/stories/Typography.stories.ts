import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { getTokens } from './token-utils';

const meta: Meta = { title: 'Tokens/Typography' };
export default meta;
type Story = StoryObj;

const row = (label: string, value: string, sample: unknown) => html`
  <div style="display:flex;align-items:baseline;gap:var(--lk-space-4);margin-block:var(--lk-space-2)">
    <code style="min-width:220px">--${label}</code>
    <code style="min-width:200px;color:var(--lk-color-text-muted)">${value}</code>
    ${sample}
  </div>`;

const SAMPLE = 'The quick brown fox jumps over the lazy dog';
const MATH_SAMPLE = '∫₀¹ x² dx = ⅓  ·  a² + b² = c²  ·  ∑ᵢ₌₁ⁿ i = n(n+1)/2';

export const FontFamilies: Story = {
  render: () =>
    html`${getTokens('font-').map((t) =>
      row(
        t.name,
        t.value,
        html`<span style="font-family:var(--${t.name});font-size:var(--lk-text-lg)">${t.name.endsWith('math') ? MATH_SAMPLE : SAMPLE}</span>`,
      ),
    )}`,
};

export const Sizes: Story = {
  render: () =>
    html`${getTokens('text-').map((t) => row(t.name, t.value, html`<span style="font-family:var(--lk-font-sans);font-size:var(--${t.name})">Sphinx of black quartz</span>`))}`,
};

export const Weights: Story = {
  render: () =>
    html`${getTokens('weight-').map((t) => row(t.name, t.value, html`<span style="font-family:var(--lk-font-sans);font-size:var(--lk-text-lg);font-weight:var(--${t.name})">Sphinx of black quartz</span>`))}`,
};

export const LineHeights: Story = {
  render: () =>
    html`${getTokens('leading-').map(
      (t) => html`
        <div style="margin-block:var(--lk-space-4)">
          <code>--${t.name}</code> <code style="color:var(--lk-color-text-muted)">${t.value}</code>
          <p style="font-family:var(--lk-font-sans);max-width:48ch;line-height:var(--${t.name})">
            Learning sticks when practice is spaced and varied. This paragraph wraps over several lines so the
            line height is easy to compare between tokens.
          </p>
        </div>`,
    )}`,
};

export const LetterSpacing: Story = {
  render: () =>
    html`${getTokens('tracking-').map((t) =>
      row(
        t.name,
        t.value,
        html`<span style="font-family:var(--lk-font-sans);font-size:var(--lk-text-lg);letter-spacing:var(--${t.name})">Sphinx of black quartz, judge my vow</span>`,
      ),
    )}`,
};
