import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import { parse } from '../../../utils/math/parser';
import { toSpeech } from '../../../utils/math/to-speech';

/** The `lk-math` elements in a story, once each has rendered its formula or the text it fell back to. */
async function formulas(canvas: HTMLElement): Promise<HTMLElement[]> {
  const hosts = [...canvas.querySelectorAll<HTMLElement>('lk-math')];
  for (const host of hosts) {
    await waitFor(() => expect(host.shadowRoot?.querySelector('[part]')).not.toBeNull());
  }
  return hosts;
}

const part = (host: HTMLElement, name: string) =>
  host.shadowRoot?.querySelector(`[part="${name}"]`);

/**
 * The widths (in px) at which punctuation written right behind a formula lands on a line of its own.
 * Chromium allows a line break between an inline `<math>` and the text after it, so it can leave a
 * lone "," at the start of a line. Narrows `container` step by step and measures where the marks fall.
 */
function strandedPunctuation(container: HTMLElement, hosts: HTMLElement[]): number[] {
  const widths: number[] = [];
  for (let width = 240; width <= 760; width += 2) {
    container.style.width = `${width}px`;
    const stranded = hosts.some((host) => {
      let next = host.nextSibling;
      // Lit leaves comment markers between the element and the text.
      while (next?.nodeType === Node.COMMENT_NODE) next = next.nextSibling;
      if (next?.nodeType !== Node.TEXT_NODE || !/^[,.;:]/.test((next as Text).data)) return false;
      const range = document.createRange();
      range.setStart(next, 0);
      range.setEnd(next, 1);
      const formula = host.shadowRoot?.querySelector('math')?.getBoundingClientRect();
      const mark = range.getClientRects()[0];
      return formula !== undefined && mark !== undefined && mark.top > formula.bottom - 2;
    });
    if (stranded) widths.push(width);
  }
  container.style.width = '';
  return widths;
}

interface Args {
  expression: string;
  display: 'inline' | 'block';
  locale: '' | 'en' | 'de';
  label: string;
}

const meta: Meta<Args> = {
  title: 'Components/Math display/Math',
  tags: ['autodocs'],
  component: 'lk-math',
  argTypes: {
    expression: {
      control: 'text',
      description: 'The formula in plain text. See the "Syntax" page for everything it reads.',
    },
    display: { control: 'inline-radio', options: ['inline', 'block'] },
    locale: {
      control: 'inline-radio',
      options: ['', 'en', 'de'],
      description: "Language of the spoken form. Empty uses the page's `lang`.",
    },
    label: {
      control: 'text',
      description: 'Replaces the generated spoken form as the accessible name.',
    },
  },
  args: {
    expression: 'x = (-b +- sqrt(b^2 - 4ac)) / (2a)',
    display: 'block',
    locale: '',
    label: '',
  },
  render: ({ expression, display, locale, label }) =>
    html`<lk-math
      expression=${expression}
      display=${display}
      locale=${locale || undefined}
      label=${label || undefined}
    ></lk-math>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};

export const InText: Story = {
  play: async ({ canvasElement }) => {
    const hosts = await formulas(canvasElement);
    expect(hosts).toHaveLength(7);
    // Each formula is a named math element, next to the words of the sentence.
    for (const host of hosts) expect(part(host, 'math')?.getAttribute('role')).toBe('math');
    // Wherever the line breaks, "," and "." stay with the formula they follow.
    const paragraph = canvasElement.querySelector('lk-paragraph') as HTMLElement;
    expect(strandedPunctuation(paragraph, hosts)).toEqual([]);
  },
  parameters: {
    docs: {
      description: {
        story:
          'The default `display="inline"` sits in running text and takes its size and color from the sentence around it.',
      },
    },
  },
  render: () => html`
    <lk-paragraph>
      A straight line has the form <lk-math expression="y = m x + c"></lk-math>, where
      <lk-math expression="m"></lk-math> is the slope. The area of a circle is
      <lk-math expression="A = pi r^2"></lk-math>, and for a right triangle
      <lk-math expression="a^2 + b^2 = c^2"></lk-math> holds. The sum
      <lk-math expression="sum(i=1..n) i"></lk-math> of the first
      <lk-math expression="n"></lk-math> numbers is
      <lk-math expression="n(n+1)/2"></lk-math>.
    </lk-paragraph>
  `,
};

const EQUATIONS: Array<[caption: string, expression: string]> = [
  ['Polynomial', 'f(x) = 0.5x^2 + 2x - 1/2'],
  ['Quadratic formula', 'x = (-b +- sqrt(b^2 - 4ac)) / (2a)'],
  ['Pythagoras', 'a^2 + b^2 = c^2'],
  ['Sum of the first n squares', 'sum(i=1..n) i^2 = n(n+1)(2n+1)/6'],
  ['Trigonometry', 'sin^2(x) + cos^2(x) = 1'],
  ['Derivative', "f'(x) = lim(h->0) (f(x+h) - f(x)) / h"],
  ['Integral', 'int(0..1) x^2 dx = 1/3'],
  ['Binomial coefficient', 'binom(n, k) = n! / (k! (n-k)!)'],
  ['Kinetic energy', 'E = 1/2 m v^2'],
  ['Newton, as vectors', 'vec(F) = m vec(a)'],
  ['Speed', 'v = Delta s / Delta t'],
  ['Matrix', 'A = mat(a, b; c, d)'],
];

export const Equations: Story = {
  play: async ({ canvasElement }) => {
    const hosts = await formulas(canvasElement);
    expect(hosts).toHaveLength(EQUATIONS.length);
    for (const host of hosts) {
      expect(part(host, 'math')?.getAttribute('aria-label')).toBeTruthy();
      // The browser has laid the MathML out: a formula that failed to render would have no size.
      const box = host.shadowRoot?.querySelector('math')?.getBoundingClientRect();
      expect(box?.width).toBeGreaterThan(0);
      expect(box?.height).toBeGreaterThan(0);
    }
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `display="block"` an equation stands on its own line: centered, with fractions drawn full size and sum limits above and below.',
      },
    },
  },
  render: () => html`
    ${EQUATIONS.map(
      ([caption, expression]) => html`
        <lk-paragraph variant="small">${caption}</lk-paragraph>
        <lk-math expression=${expression} display="block"></lk-math>
      `,
    )}
  `,
};

export const Languages: Story = {
  play: async ({ canvasElement }) => {
    const hosts = await formulas(canvasElement);
    expect(hosts).toHaveLength(6);
    // The first formula of each language is the same one, named in that language.
    expect(part(hosts[0] as HTMLElement, 'math')?.getAttribute('aria-label')).toBe(
      'f of x equals 0.5 x squared plus 2 x minus 1 over 2',
    );
    expect(part(hosts[3] as HTMLElement, 'math')?.getAttribute('aria-label')).toBe(
      'f von x gleich 0,5 x zum Quadrat plus 2 x minus 1 durch 2',
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Assistive technology reads a spoken form of the formula, in the language of the page (`lang`), or of `locale` if set. The text under each formula is that spoken form, as set in the accessible name.',
      },
    },
  },
  render: () => html`
    ${(['en', 'de'] as const).map(
      (locale) => html`
        <lk-paragraph variant="small"><code>locale="${locale}"</code></lk-paragraph>
        ${[
          'f(x) = 0.5x^2 + 2x - 1/2',
          'x = (-b +- sqrt(b^2 - 4ac)) / (2a)',
          'int(0..1) x^2 dx = 1/3',
        ].map(
          (expression) => html`
            <lk-math expression=${expression} display="block" locale=${locale}></lk-math>
            <lk-paragraph variant="small">${toSpeech(parse(expression), locale)}</lk-paragraph>
          `,
        )}
      `,
    )}
  `,
};

export const CustomLabel: Story = {
  play: async ({ canvasElement }) => {
    const [host] = await formulas(canvasElement);
    expect(part(host as HTMLElement, 'math')?.getAttribute('aria-label')).toBe(
      "Einstein's mass-energy equivalence",
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'Where the generated wording is not what you want to be heard, `label` replaces it. Here the formula is announced by its name.',
      },
    },
  },
  render: () => html`
    <lk-math expression="E = m c^2" display="block" label="Einstein's mass-energy equivalence"></lk-math>
  `,
};

export const InvalidExpression: Story = {
  play: async ({ canvasElement }) => {
    const hosts = await formulas(canvasElement);
    expect(hosts).toHaveLength(4);
    for (const host of hosts) {
      // Shown as typed, with the reason in the tooltip, and nothing typeset.
      expect(part(host, 'raw')?.textContent).toBeTruthy();
      expect(part(host, 'raw')?.getAttribute('title')).toBeTruthy();
      expect(host.shadowRoot?.querySelector('math')).toBeNull();
    }
  },
  parameters: {
    docs: {
      description: {
        story:
          'A formula that cannot be read is shown as typed instead of breaking the page, with the reason as a tooltip and a warning in the console that names the position.',
      },
    },
  },
  render: () => html`
    <lk-paragraph>
      <lk-math expression="2 3"></lk-math>,
      <lk-math expression="x^2^3"></lk-math>,
      <lk-math expression="mat(1, 2; 3)"></lk-math>,
      <lk-math expression="(x + 1"></lk-math>
    </lk-paragraph>
  `,
};
