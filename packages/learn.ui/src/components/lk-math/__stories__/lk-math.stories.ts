import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';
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
  highlight: string;
  interactive: boolean;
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
    highlight: {
      control: 'text',
      description:
        'Ids of the marks (`@id(...)` in the expression) to light up, separated by spaces: `disc`, or with a tone `disc:success`. Tones: accent, success, warning, error, info, muted.',
    },
    interactive: {
      control: 'boolean',
      description:
        'Makes the marks activatable: a click on one fires `lk-mark-activate`, and a hidden list of buttons does the same for the keyboard.',
    },
  },
  args: {
    expression: 'x = (-b +- sqrt(@disc(b^2 - 4ac))) / @den(2a)',
    display: 'block',
    locale: '',
    label: '',
    highlight: '',
    interactive: false,
  },
  render: ({ expression, display, locale, label, highlight, interactive }) =>
    html`<lk-math
      expression=${expression}
      display=${display}
      locale=${locale || undefined}
      label=${label || undefined}
      highlight=${highlight || undefined}
      ?interactive=${interactive}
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
    // Safari (WebKit) breaks the line after an inline math box whatever the markup: nothing in the shadow
    // root prevents it (no-wrap, inline-block, word joiner and others were tried), so it can strand a
    // "," in a 2px window of widths. The check holds for the engines where the no-wrap box works.
    const isWebKit =
      /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium/.test(navigator.userAgent);
    if (!isWebKit) expect(strandedPunctuation(paragraph, hosts)).toEqual([]);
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

/** The marks of a formula as drawn, in order. */
const marks = (host: HTMLElement) => [
  ...(host.shadowRoot?.querySelectorAll<HTMLElement>('[data-mark]') ?? []),
];

/** The background of a mark, which is transparent unless it is lit. */
const tint = (mark: HTMLElement) => getComputedStyle(mark).backgroundColor;
const UNLIT = 'rgba(0, 0, 0, 0)';

export const Highlighted: Story = {
  play: async ({ canvasElement }) => {
    const hosts = await formulas(canvasElement);
    expect(hosts).toHaveLength(7);
    // Drawn with a tint: a lit mark is not transparent, an unlit one is.
    const [accent, ...others] = hosts as [HTMLElement, ...HTMLElement[]];
    expect(tint(marks(accent)[0] as HTMLElement)).not.toBe(UNLIT);
    expect(tint(marks(accent)[1] as HTMLElement)).toBe(UNLIT);
    // Every tone has its own look, and the lit part is announced too.
    const tints = new Set(others.slice(0, 5).map((host) => tint(marks(host)[0] as HTMLElement)));
    expect(tints.size).toBe(5);
    expect(part(accent, 'math')?.getAttribute('aria-label')).toContain(
      'highlighted: b squared minus 4 a c, end highlighted',
    );
    // Highlighting moves nothing: the formula is as wide as the same formula with no marks.
    const plain = hosts[6] as HTMLElement;
    const width = (host: HTMLElement) =>
      host.shadowRoot?.querySelector('math')?.getBoundingClientRect().width;
    expect(width(accent)).toBeCloseTo(width(plain) as number, 1);
  },
  parameters: {
    docs: {
      description: {
        story:
          'Parts of a formula are named in the expression, `@id(...)`, and `highlight` lights them up. `id:tone` picks the color: `accent` (the default), `success`, `warning`, `error`, `info` or `muted`. A highlight is a tint and a line under the part, so it does not rest on color alone, and it is part of the spoken form. The last formula has no marks and is there for comparison: the two have the same width.',
      },
    },
  },
  render: () => html`
    <lk-math
      display="block"
      expression="x = (-b +- sqrt(@disc(b^2 - 4ac))) / @den(2a)"
      highlight="disc"
    ></lk-math>
    ${(['success', 'warning', 'error', 'info', 'muted'] as const).map(
      (tone) => html`
        <lk-paragraph variant="small"><code>highlight="disc:${tone}"</code></lk-paragraph>
        <lk-math
          display="block"
          expression="x = (-b +- sqrt(@disc(b^2 - 4ac))) / @den(2a)"
          highlight="disc:${tone}"
        ></lk-math>
      `,
    )}
    <lk-paragraph variant="small">No marks</lk-paragraph>
    <lk-math display="block" expression="x = (-b +- sqrt(b^2 - 4ac)) / (2a)"></lk-math>
  `,
};

/** Solving 2x + 6 = 14, one expression per step, each with the part it is about. */
const STEPS: Array<[expression: string, highlight: string]> = [
  ['2x + @six(6) = 14', 'six'],
  ['2x + 6 - @s(6) = 14 - @s(6)', 's'],
  ['@l(2x) = @r(8)', 'l:success r:success'],
  ['x = @q(8 / 2)', 'q:warning'],
  ['x = @ans(4)', 'ans:success'],
];

const SOLUTION = 'f(x) = x^2 - @first(3x) + @second(2x) - 6';

export const SolutionSteps: Story = {
  play: async ({ canvasElement }) => {
    const [host] = await formulas(canvasElement);
    const lk = host as HTMLElement & { highlight: string };
    const first = marks(lk)[0] as HTMLElement;
    expect(tint(first)).not.toBe(UNLIT);
    // Moving the highlight does not draw the formula again: it is the same element, repainted.
    lk.highlight = 'second';
    await waitFor(() => expect(tint(marks(lk)[1] as HTMLElement)).not.toBe(UNLIT));
    expect(marks(lk)[0]).toBe(first);
    await waitFor(() => expect(tint(first)).toBe(UNLIT));
    expect(part(lk, 'math')?.getAttribute('aria-label')).toBe(
      toSpeech(parse(SOLUTION), 'en', new Set(['second'])),
    );
    // A repeated id lights every place, so both sides of a step can be shown at once.
    const step = (await formulas(canvasElement))[2] as HTMLElement;
    expect(marks(step).map((mark) => tint(mark) !== UNLIT)).toEqual([true, true]);
  },
  parameters: {
    docs: {
      description: {
        story:
          'A solution is a series of expressions, each pointing at a part. Within one expression `highlight` moves from one mark to the next without drawing the formula again, and the lit part is drawn and announced; the fade follows the motion tokens and is off for people who asked for reduced motion. A mark wraps a whole operand (`3x`, not `- 3x`), and an id used twice lights both places. Below, the steps of a solution as separate expressions.',
      },
    },
  },
  render: () => html`
    <lk-math display="block" expression=${SOLUTION} highlight="first"></lk-math>
    <lk-paragraph variant="small">Each step with its own highlight:</lk-paragraph>
    ${STEPS.map(
      ([expression, highlight]) => html`
        <lk-math display="block" expression=${expression} highlight=${highlight}></lk-math>
      `,
    )}
  `,
};

export const Interactive: Story = {
  play: async ({ canvasElement }) => {
    const [host] = await formulas(canvasElement);
    const lk = host as HTMLElement;
    const log = canvasElement.querySelector('output') as HTMLOutputElement;
    const [disc, den] = marks(lk) as [HTMLElement, HTMLElement];

    // A click on a mark.
    await userEvent.click(disc);
    await waitFor(() => expect(log.textContent).toBe('disc (pointer): b^2 - 4ac'));
    // A real tab stop for each mark, named by what it says, with the focus drawn on the mark.
    expect(lk.shadowRoot?.querySelector('fieldset')?.getAttribute('aria-label')).toBe(
      'Parts of the formula',
    );
    const buttons = [...(lk.shadowRoot?.querySelectorAll('button') ?? [])];
    expect(buttons.map((b) => b.textContent)).toEqual(['b squared minus 4 a c', '2 a']);
    // (The testing library can't Tab into a shadow root: the real keyboard is in the Playwright suite.)
    (buttons[0] as HTMLElement).focus();
    expect(lk.shadowRoot?.activeElement).toBe(buttons[0]);
    expect(getComputedStyle(disc).outlineStyle).toBe('solid');
    expect(getComputedStyle(den).outlineStyle).toBe('none');
    (buttons[1] as HTMLElement).focus();
    expect(getComputedStyle(disc).outlineStyle).toBe('none');
    expect(getComputedStyle(den).outlineStyle).toBe('solid');
    (buttons[1] as HTMLElement).click();
    await waitFor(() => expect(log.textContent).toBe('den (keyboard): 2a'));
    (buttons[1] as HTMLElement).blur();
    expect(getComputedStyle(den).outlineStyle).toBe('none');
  },
  parameters: {
    docs: {
      description: {
        story:
          '`interactive` makes the marks activatable. A click on a mark fires `lk-mark-activate`, with the `id`, the `source` and the `spoken` words of the mark and its `origin`. As the drawing is hidden from assistive technology, the keyboard gets a real button for each mark, which fires the same event; focus on a button is drawn on the formula. The component keeps no selection: the page decides what an activation does, here it only writes it down.',
      },
    },
  },
  render: () => html`
    <lk-math
      display="block"
      interactive
      expression="x = (-b +- sqrt(@disc(b^2 - 4ac))) / @den(2a)"
      @lk-mark-activate=${(event: CustomEvent) => {
        const { id, origin, source } = event.detail;
        const log = (event.currentTarget as HTMLElement).parentElement?.querySelector('output');
        if (log) log.textContent = `${id} (${origin}): ${source}`;
      }}
    ></lk-math>
    <lk-paragraph variant="small">Last activated: <output>nothing yet</output></lk-paragraph>
  `,
};

export const InteractiveNested: Story = {
  play: async ({ canvasElement }) => {
    const [host] = await formulas(canvasElement);
    const lk = host as HTMLElement;
    const log = canvasElement.querySelector('output') as HTMLOutputElement;
    const [outer, , inner] = marks(lk) as [HTMLElement, HTMLElement, HTMLElement];
    // The innermost mark under the pointer wins; the outer one has its own button.
    await userEvent.click(inner);
    await waitFor(() => expect(log.textContent).toBe('inner'));
    expect(
      [...(lk.shadowRoot?.querySelectorAll('button') ?? [])].map((b) => b.textContent),
    ).toEqual(['x plus y plus z', 'x', 'y', 'x']);
    expect(outer.contains(inner)).toBe(true);
  },
  parameters: {
    docs: {
      description: {
        story:
          'Marks can nest, and one id can mark several places (here `x`). A click takes the innermost mark; every mark, the outer ones too, has a button, one per place.',
      },
    },
  },
  render: () => html`
    <lk-math
      display="block"
      interactive
      expression="@outer(@x(x) + @inner(y) + z) = @x(x)"
      @lk-mark-activate=${(event: CustomEvent) => {
        const log = (event.currentTarget as HTMLElement).parentElement?.querySelector('output');
        if (log) log.textContent = event.detail.id;
      }}
    ></lk-math>
    <lk-paragraph variant="small">Last activated: <output>nothing yet</output></lk-paragraph>
  `,
};
