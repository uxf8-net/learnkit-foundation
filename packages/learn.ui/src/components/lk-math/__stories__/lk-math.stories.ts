import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { parse } from '../../../utils/math/parser';
import { toSpeech } from '../../../utils/math/to-speech';

interface Args {
  expression: string;
  display: 'inline' | 'block';
  locale: '' | 'en' | 'de';
  label: string;
}

const meta: Meta<Args> = {
  title: 'Components/Math',
  component: 'lk-math',
  argTypes: {
    expression: {
      control: 'text',
      description: 'The formula in plain text. See the "Math syntax" page for everything it reads.',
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
