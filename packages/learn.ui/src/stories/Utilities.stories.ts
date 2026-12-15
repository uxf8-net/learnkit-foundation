import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { getUtilityClasses } from './token-utils';

const meta: Meta = {
  title: 'Utilities',
  parameters: {
    docs: {
      description: {
        component:
          'Global utility classes, shipped in `learn-ui.css` together with the tokens. All are prefixed `lk-`, follow `lk-<utility>[-<breakpoint>]-<value>` (for example `lk-p-4` and `lk-p-md-8`), and are mobile first: a breakpoint variant applies from that breakpoint upwards (`sm` 40rem, `md` 48rem, `lg` 64rem, `xl` 80rem, the `--lk-breakpoint-*` tokens). Spacing steps are the spacing scale (`--lk-space-<step>`).',
      },
    },
  },
};
export default meta;
type Story = StoryObj;

const box =
  'background:var(--lk-color-action-subtle);border:var(--lk-border-width-thin) solid var(--lk-color-action);color:var(--lk-color-text);font-family:var(--lk-font-sans);border-radius:var(--lk-radius-sm)';
const code = (text: string) => html`<code style="color:var(--lk-color-text-muted)">${text}</code>`;
const caption = (text: string) =>
  html`<p style="margin:var(--lk-space-4) 0 var(--lk-space-1);font-family:var(--lk-font-sans);color:var(--lk-color-text)">${text}</p>`;

export const Spacing: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Margin (`m`) and padding (`p`): `lk-<m|p><side>[-<breakpoint>]-<step>`. Sides: none (all), `t` top, `b` bottom, `s` start, `e` end, `x` horizontal, `y` vertical. They use logical properties, so start and end follow the writing direction. Margins also accept `auto`.',
      },
    },
  },
  render: () => html`
    ${caption('Padding: lk-p-0 … lk-p-8')}
    <div class="lk-d-flex lk-gap-3 lk-items-start">
      ${[0, 2, 4, 6, 8].map((n) => html`<div style=${box}><div class="lk-p-${n}" style="background:var(--lk-color-surface)">p-${n}</div></div>`)}
    </div>
    ${caption('Sides: lk-pt-4, lk-px-6, lk-ms-8 …')}
    <div style=${box} class="lk-d-inline-block">
      <div class="lk-pt-4 lk-px-6" style="background:var(--lk-color-surface)">lk-pt-4 lk-px-6</div>
    </div>
    ${caption('Centering with auto margins: lk-mx-auto')}
    <div style=${box}><div class="lk-mx-auto" style="inline-size:12rem;background:var(--lk-color-surface);text-align:center">lk-mx-auto</div></div>
    ${caption('Responsive: lk-p-2 lk-p-md-6 lk-p-xl-10 (resize the viewport)')}
    <div style=${box}><div class="lk-p-2 lk-p-md-6 lk-p-xl-10" style="background:var(--lk-color-surface)">padding grows at md and xl</div></div>`,
};

export const Display: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`lk-d[-<breakpoint>]-<none|block|inline|inline-block|flex|inline-flex|grid>`. Resize the viewport to see the responsive ones change.',
      },
    },
  },
  render: () => html`
    <div class="lk-d-flex lk-flex-column lk-gap-2" style="font-family:var(--lk-font-sans);color:var(--lk-color-text)">
      <div class="lk-p-3 lk-d-block lk-d-md-none" style=${box}>Visible below md ${code('lk-d-block lk-d-md-none')}</div>
      <div class="lk-p-3 lk-d-none lk-d-md-block lk-d-xl-none" style=${box}>Visible from md up to xl ${code('lk-d-none lk-d-md-block lk-d-xl-none')}</div>
      <div class="lk-p-3 lk-d-none lk-d-xl-block" style=${box}>Visible from xl up ${code('lk-d-none lk-d-xl-block')}</div>
    </div>`,
};

export const Flex: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Combine `lk-d-flex` with `lk-flex-<row|column|…>`, `lk-flex-<wrap|nowrap>`, `lk-justify-<start|center|end|between|around>`, `lk-items-<start|center|end|stretch|baseline>` and `lk-gap-<step>`. Direction, wrapping, justification and alignment have breakpoint variants.',
      },
    },
  },
  render: () => html`
    ${caption('lk-d-flex lk-justify-between lk-items-center lk-gap-4')}
    <div class="lk-d-flex lk-justify-between lk-items-center lk-gap-4" style="min-height:6rem;border:var(--lk-border-width-thin) dashed var(--lk-color-border-strong)">
      ${[1, 2, 3].map((n) => html`<div class="lk-p-3" style="${box};min-height:${n * 1.5 + 1.5}rem">${n}</div>`)}
    </div>
    ${caption('Column on small screens, row from md: lk-d-flex lk-flex-column lk-flex-md-row lk-gap-3')}
    <div class="lk-d-flex lk-flex-column lk-flex-md-row lk-gap-3">
      ${[1, 2, 3].map((n) => html`<div class="lk-p-3" style=${box}>${n}</div>`)}
    </div>`,
};

export const TextAlignment: Story = {
  parameters: {
    docs: {
      description: { story: '`lk-text[-<breakpoint>]-<start|center|end>`, with logical values.' },
    },
  },
  render: () => html`
    <div style="font-family:var(--lk-font-sans);color:var(--lk-color-text)" class="lk-d-flex lk-flex-column lk-gap-2">
      <div class="lk-text-start lk-p-2" style=${box}>lk-text-start</div>
      <div class="lk-text-center lk-p-2" style=${box}>lk-text-center</div>
      <div class="lk-text-end lk-p-2" style=${box}>lk-text-end</div>
      <div class="lk-text-start lk-text-md-center lk-text-xl-end lk-p-2" style=${box}>lk-text-start lk-text-md-center lk-text-xl-end</div>
    </div>`,
};

export const VisuallyHidden: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`lk-visually-hidden` hides content visually but keeps it in the accessibility tree, for example the label of an icon-only button. `lk-visually-hidden-focusable` is hidden until it receives focus, for a "skip to content" link: press Tab in the canvas.',
      },
    },
  },
  render: () => html`
    <a href="#content" class="lk-visually-hidden-focusable" style="font-family:var(--lk-font-sans)">Skip to content</a>
    ${caption('An icon-only button with a hidden label')}
    <lk-button variant="secondary"><span aria-hidden="true">✕</span><span class="lk-visually-hidden">Close dialog</span></lk-button>
    <p id="content" style="font-family:var(--lk-font-sans);color:var(--lk-color-text-muted)">Screen readers announce "Close dialog"; sighted users see only the icon.</p>`,
};

const GROUPS: Array<[string, RegExp, string]> = [
  ['Spacing', /^lk-[mp][tbsexy]?-/, 'lk-<m|p><side>[-<breakpoint>]-<step|auto>'],
  ['Display', /^lk-d-/, 'lk-d[-<breakpoint>]-<value>'],
  [
    'Flex and gap',
    /^lk-(flex|justify|items|gap)-/,
    'lk-<flex|justify|items|gap>[-<breakpoint>]-<value>',
  ],
  ['Text alignment', /^lk-text-/, 'lk-text[-<breakpoint>]-<value>'],
  ['Visually hidden', /^lk-visually-hidden/, 'lk-visually-hidden[-focusable]'],
];
const BREAKPOINT = /^lk-[a-z]+(-(sm|md|lg|xl))-/;

export const Reference: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Every utility class, read from the loaded stylesheet so this list can never drift from the code. Each class except the visually-hidden ones also has `sm`, `md`, `lg` and `xl` variants.',
      },
    },
  },
  render: () => {
    const all = getUtilityClasses();
    return html`${GROUPS.map(([title, pattern, pattern2]) => {
      const classes = all.filter((c) => pattern.test(c));
      const base = classes.filter((c) => !BREAKPOINT.test(c) || c.startsWith('lk-visually'));
      return html`
        <h3 style="font-family:var(--lk-font-sans);color:var(--lk-color-text);margin-block:var(--lk-space-6) var(--lk-space-1)">${title}</h3>
        <p style="margin:0 0 var(--lk-space-2)">${code(pattern2)} · ${classes.length} classes</p>
        <div class="lk-d-flex lk-flex-wrap lk-gap-1">
          ${base.map((c) => html`<code style="padding:0 var(--lk-space-1);background:var(--lk-color-surface-subtle);color:var(--lk-color-text);border-radius:var(--lk-radius-sm)">${c}</code>`)}
        </div>`;
    })}`;
  },
};
