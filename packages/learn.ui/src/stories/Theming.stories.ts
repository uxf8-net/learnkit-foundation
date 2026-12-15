import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

const meta: Meta = {
  title: 'Theming/Examples',
  parameters: {
    docs: {
      description: {
        component:
          'Live examples of the three theming layers. See **Theming / Guide** for the explanation.',
      },
    },
  },
};
export default meta;
type Story = StoryObj;

const sample = html`
  <lk-card style="max-width:420px">
    <lk-heading slot="header" level="3" size="md">Practice settings</lk-heading>
    <lk-stack gap="4">
      <lk-input label="Your name" hint="Shown on your certificate" value="Ada" required></lk-input>
      <lk-select label="Difficulty" placeholder="Choose one"><option>Easy</option><option>Hard</option></lk-select>
      <lk-checkbox label="Show hints" checked></lk-checkbox>
      <lk-radio-group label="Mode" value="timed">
        <lk-radio value="timed" label="Timed"></lk-radio>
        <lk-radio value="relaxed" label="Relaxed"></lk-radio>
      </lk-radio-group>
    </lk-stack>
    <lk-stack slot="footer" direction="horizontal" gap="2">
      <lk-button>Save</lk-button>
      <lk-button variant="secondary">Cancel</lk-button>
    </lk-stack>
  </lk-card>`;

export const Default: Story = { render: () => sample };

export const BrandTokens: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A few semantic tokens and a radius token recolor and reshape every component in the subtree. A brand color needs a value for **each theme**: the same purple that works on a light surface fails contrast on a dark one, so the dark theme gets a lighter shade.',
      },
    },
  },
  render: () => html`
    <style>
      .brand {
        --lk-color-action: #7a2fd0;
        --lk-color-action-hover: #5f22a8;
        --lk-color-action-subtle: #f1e8fb;
        --lk-color-border-focus: #7a2fd0;
        --lk-radius-md: 999px;
      }
      /* The same brand on a dark surface: lighter shades keep the contrast. */
      [data-theme='dark'] .brand,
      [data-theme='dark'].brand {
        --lk-color-action: #c9a7f2;
        --lk-color-action-hover: #dcc4f8;
        --lk-color-action-subtle: #3a2a52;
        --lk-color-border-focus: #c9a7f2;
      }
    </style>
    <div class="brand">${sample}</div>`,
};

export const LargerControls: Story = {
  parameters: {
    docs: {
      description: { story: 'Size tokens resize buttons, fields and choice boxes together.' },
    },
  },
  render: () =>
    html`<div style="--lk-size-control-md:3.25rem;--lk-size-choice:1.75rem">${sample}</div>`,
};

export const DarkInLight: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`data-theme` on any element sets the theme of that subtree, here a dark panel inside the light page, with a light card nested again inside it.',
      },
    },
  },
  render:
    () => html`<div data-theme="dark" style="background:var(--lk-color-surface);padding:var(--lk-space-4);border-radius:var(--lk-radius-lg);max-width:480px">
    <p style="color:var(--lk-color-text);font-family:var(--lk-font-sans);margin-block:0 var(--lk-space-3)">A dark panel</p>
    <div data-theme="light"><lk-card><lk-paragraph>A light card inside it</lk-paragraph></lk-card></div>
  </div>`,
};

export const ComponentProperties: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Documented component properties: `--lk-button-height`, `--lk-card-padding`, `--lk-paragraph-measure`.',
      },
    },
  },
  render: () => html`<lk-stack gap="4" style="max-width:420px">
    <lk-button size="sm" style="--lk-button-height:4rem;--lk-button-padding-inline:2.5rem">Tall button</lk-button>
    <lk-card style="--lk-card-padding:var(--lk-space-10)">Roomy card</lk-card>
    <lk-paragraph style="--lk-paragraph-measure:24ch">A narrow paragraph: the line length is set with one property on the element.</lk-paragraph>
  </lk-stack>`,
};

export const RestyledParts: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`::part()` restyles the pieces inside components: the labels and hints of the fields, the shape of the checkbox box, and the legend of the group. States use the host attributes, e.g. `lk-checkbox[checked]::part(box)`.',
      },
    },
  },
  render: () => html`
    <style>
      .parts-demo lk-input::part(label),
      .parts-demo lk-radio-group::part(legend) { font-weight: 700; text-transform: uppercase; letter-spacing: var(--lk-tracking-wide); }
      .parts-demo lk-input::part(hint) { font-style: italic; }
      .parts-demo lk-checkbox::part(box) { border-radius: 50%; }
      .parts-demo lk-checkbox[checked]::part(box) { background: var(--lk-color-success); border-color: var(--lk-color-success); }
      .parts-demo lk-card::part(header) { background: var(--lk-color-action-subtle); }
    </style>
    <div class="parts-demo">${sample}</div>`,
};
