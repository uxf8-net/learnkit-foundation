import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { mount } from './helpers';

// The theming contract, in a real browser. Components are themed only through the design tokens
// (CSS custom properties) and `::part`: tokens set on any ancestor reach every component, a few
// documented component properties fine-tune one component, every visible piece is a documented
// part that can be restyled from outside, and states are reachable through the host's reflected
// attributes. Forced colors, reduced motion and right-to-left must keep working.

const style = (page: Page, selector: string, property: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

const px = async (page: Page, selector: string, property: string) =>
  Number.parseFloat(await style(page, selector, property));

const height = async (page: Page, selector: string) =>
  (await page.locator(selector).first().boundingBox())?.height ?? 0;

// ---------------------------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------------------------

/** Each component with every optional piece switched on, so every part is rendered. */
const FULL: Record<string, string> = {
  'lk-button': '<lk-button>Go</lk-button>',
  'lk-card': '<lk-card><h3 slot="header">Title</h3>Body<div slot="footer">Footer</div></lk-card>',
  'lk-checkbox': '<lk-checkbox label="Label" hint="Hint" error="Error" required></lk-checkbox>',
  'lk-checkbox-group':
    '<lk-checkbox-group label="Group" hint="Hint" error="Error" required><lk-checkbox value="a" label="A"></lk-checkbox></lk-checkbox-group>',
  'lk-container': '<lk-container>Content</lk-container>',
  'lk-grid': '<lk-grid><lk-grid-item>One</lk-grid-item></lk-grid>',
  'lk-grid-item': '<lk-grid-item>One</lk-grid-item>',
  'lk-heading': '<lk-heading>Title</lk-heading>',
  'lk-input': '<lk-input label="Label" hint="Hint" error="Error" required></lk-input>',
  'lk-math-keyboard': '<lk-math-keyboard value="2" selection-start="1"></lk-math-keyboard>',
  'lk-math-input':
    '<lk-math-input label="Label" hint="Hint" error="Error" required value="x^2" keyboard="auto" keyboard-open keyboard-placement="docked"></lk-math-input>',
  'lk-paragraph': '<lk-paragraph>Text</lk-paragraph>',
  'lk-radio': '<lk-radio label="Label" hint="Hint"></lk-radio>',
  'lk-radio-group':
    '<lk-radio-group label="Group" hint="Hint" error="Error" required><lk-radio value="a" label="A"></lk-radio></lk-radio-group>',
  'lk-select':
    '<lk-select label="Label" hint="Hint" error="Error" required><option value="a">A</option></lk-select>',
  'lk-stack': '<lk-stack><div>One</div></lk-stack>',
  'lk-textarea': '<lk-textarea label="Label" hint="Hint" error="Error" required></lk-textarea>',
};

/** The parts a component documents, read from the readme Stencil generates from its JSDoc. */
function documentedParts(tag: string): string[] {
  const text = readFileSync(new URL(`../src/components/${tag}/readme.md`, import.meta.url), 'utf8');
  const section = text.split('## Shadow Parts')[1]?.split(/\n## |\n---/)[0] ?? '';
  return [...section.matchAll(/^\|\s*`"?([a-z-]+)"?`/gm)].map((m) => m[1] as string).sort();
}

/** Own parts, and the parts of a component inside that the component passes on with `exportparts`. */
const renderedParts = (page: Page, tag: string) =>
  page
    .locator(tag)
    .first()
    .evaluate((el) => {
      const inside = [...(el.shadowRoot?.querySelectorAll('*') ?? [])];
      const own = inside
        .flatMap((n) => (n.getAttribute('part') ?? '').split(/\s+/))
        .filter(Boolean);
      const passedOn = inside.flatMap((n) =>
        (n.getAttribute('exportparts') ?? '')
          .split(',')
          .map((name) => name.split(':').pop()?.trim() ?? '')
          .filter(Boolean),
      );
      return [...new Set([...own, ...passedOn])].sort();
    });

test.describe('parts', () => {
  for (const [tag, markup] of Object.entries(FULL)) {
    test(`${tag}: the parts it renders are exactly the parts it documents`, async ({ page }) => {
      await mount(page, markup);
      expect(await renderedParts(page, tag)).toEqual(documentedParts(tag));
    });

    const parts = documentedParts(tag);
    if (parts.length === 0) continue;

    test(`${tag}: every part can be restyled from outside, overriding the component's own styles`, async ({
      page,
    }) => {
      await mount(page, markup);
      await page.addStyleTag({
        content: parts
          .map((p) => `${tag}::part(${p}) { outline: 3px solid rgb(10, 20, 30); }`)
          .join('\n'),
      });
      const result = await page
        .locator(tag)
        .first()
        .evaluate((el, names) => {
          const failing: string[] = [];
          for (const name of names) {
            // A part that is passed on from a component inside is found in that component's tree.
            const target =
              el.shadowRoot?.querySelector(`[part~="${name}"]`) ??
              [...(el.shadowRoot?.querySelectorAll('[exportparts]') ?? [])]
                .find((inner) =>
                  (inner.getAttribute('exportparts') ?? '').split(',').includes(name),
                )
                ?.shadowRoot?.querySelector(`[part~="${name}"]`);
            const cs = target ? getComputedStyle(target) : null;
            if (cs?.outlineColor !== 'rgb(10, 20, 30)' || cs?.outlineWidth !== '3px')
              failing.push(name);
          }
          return failing;
        }, parts);
      expect(result, 'parts that outside styles could not reach').toEqual([]);
    });
  }

  test('layout components expose no parts: their host is the element to style', async ({
    page,
  }) => {
    for (const tag of ['lk-container', 'lk-grid', 'lk-grid-item', 'lk-stack']) {
      expect(documentedParts(tag), tag).toEqual([]);
      await mount(page, FULL[tag] as string);
      expect(await renderedParts(page, tag), tag).toEqual([]);
    }
  });
});

// ---------------------------------------------------------------------------------------------
// Tokens
// ---------------------------------------------------------------------------------------------

test.describe('tokens set on an ancestor reach the components', () => {
  const themed = (vars: string, inner: string) => `<div style="${vars}">${inner}</div>`;

  test('action color recolors the primary button and a checked checkbox', async ({ page }) => {
    await mount(
      page,
      themed(
        '--lk-color-action: rgb(10, 20, 30)',
        '<lk-button>Go</lk-button><lk-checkbox label="C" checked></lk-checkbox>',
      ),
    );
    expect(await style(page, 'lk-button button', 'background-color')).toBe('rgb(10, 20, 30)');
    expect(await style(page, 'lk-checkbox .box', 'background-color')).toBe('rgb(10, 20, 30)');
  });

  test('surface, text and border colors reach cards, paragraphs, headings and fields', async ({
    page,
  }) => {
    await mount(
      page,
      themed(
        '--lk-color-surface: rgb(1, 2, 3); --lk-color-text: rgb(4, 5, 6); --lk-color-border-strong: rgb(7, 8, 9)',
        '<lk-card>Card</lk-card><lk-paragraph>Text</lk-paragraph><lk-heading>Title</lk-heading><lk-input label="L"></lk-input>',
      ),
    );
    expect(await style(page, 'lk-card', 'background-color')).toBe('rgb(1, 2, 3)');
    expect(await style(page, 'lk-paragraph p', 'color')).toBe('rgb(4, 5, 6)');
    expect(await style(page, 'lk-heading h2', 'color')).toBe('rgb(4, 5, 6)');
    expect(await style(page, 'lk-input input', 'border-top-color')).toBe('rgb(7, 8, 9)');
  });

  test('radius tokens reach buttons and cards', async ({ page }) => {
    await mount(
      page,
      themed(
        '--lk-radius-md: 11px; --lk-radius-lg: 22px',
        '<lk-button>Go</lk-button><lk-card>Card</lk-card>',
      ),
    );
    expect(await style(page, 'lk-button button', 'border-top-left-radius')).toBe('11px');
    expect(await style(page, 'lk-card', 'border-top-left-radius')).toBe('22px');
  });

  test('the dark theme can be applied to one subtree, next to a light one', async ({ page }) => {
    await mount(
      page,
      '<div data-theme="dark"><lk-card>Dark</lk-card></div><lk-card>Light</lk-card>',
    );
    const [dark, light] = await page
      .locator('lk-card')
      .evaluateAll((cards) => cards.map((c) => getComputedStyle(c).backgroundColor));
    expect(dark).toBe('rgb(20, 23, 28)');
    expect(light).toBe('rgb(255, 255, 255)');
  });

  test('a light subtree stays light inside a dark page, and the other way round', async ({
    page,
  }) => {
    await mount(
      page,
      '<div data-theme="dark"><lk-card>Dark</lk-card><div data-theme="light"><lk-card>Light in dark</lk-card></div></div><div data-theme="light"><div data-theme="dark"><lk-card>Dark in light</lk-card></div></div>',
    );
    const colors = await page
      .locator('lk-card')
      .evaluateAll((cards) => cards.map((c) => getComputedStyle(c).backgroundColor));
    expect(colors).toEqual(['rgb(20, 23, 28)', 'rgb(255, 255, 255)', 'rgb(20, 23, 28)']);
  });

  test('follows the operating system theme, unless the page says otherwise', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await mount(
      page,
      '<lk-card>Auto</lk-card><div data-theme="light"><lk-card>Forced light</lk-card></div>',
    );
    const [auto, forced] = await page
      .locator('lk-card')
      .evaluateAll((cards) => cards.map((c) => getComputedStyle(c).backgroundColor));
    expect(auto).toBe('rgb(20, 23, 28)');
    expect(forced).toBe('rgb(255, 255, 255)');
  });
});

// ---------------------------------------------------------------------------------------------
// Sizes
// ---------------------------------------------------------------------------------------------

test.describe('sizes follow the size tokens', () => {
  const sized =
    '<lk-button size="sm">S</lk-button><lk-button>M</lk-button><lk-button size="lg">L</lk-button><lk-input label="I"></lk-input><lk-select label="S"><option>a</option></lk-select><lk-textarea label="T"></lk-textarea><lk-checkbox label="C" checked></lk-checkbox><lk-radio label="R" checked></lk-radio>';

  test('by default: 32/40/48px buttons, 40px fields, 20px choice boxes', async ({ page }) => {
    await mount(page, sized);
    const buttons = await page
      .locator('lk-button button')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect(buttons).toEqual([32, 40, 48]);
    expect(await height(page, 'lk-input input')).toBe(40);
    expect(await height(page, 'lk-select select')).toBe(40);
    expect(await px(page, 'lk-textarea textarea', 'min-height')).toBeGreaterThanOrEqual(40);
    expect(await px(page, 'lk-checkbox .box', 'width')).toBe(20);
    expect(await px(page, 'lk-radio .box', 'width')).toBe(20);
    expect(await px(page, 'lk-radio .dot', 'width')).toBe(8);
    expect(await px(page, 'lk-select .chevron', 'width')).toBe(8);
  });

  test('--lk-size-control-* resize buttons and fields together, and only their own size', async ({
    page,
  }) => {
    await mount(page, `<div style="--lk-size-control-md: 4rem">${sized}</div>`);
    const buttons = await page
      .locator('lk-button button')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect(buttons).toEqual([32, 64, 48]);
    expect(await height(page, 'lk-input input')).toBe(64);
    expect(await height(page, 'lk-select select')).toBe(64);
  });

  test('--lk-size-choice resizes checkboxes, radios and their marks', async ({ page }) => {
    await mount(page, `<div style="--lk-size-choice: 2rem">${sized}</div>`);
    expect(await px(page, 'lk-checkbox .box', 'width')).toBe(32);
    expect(await px(page, 'lk-radio .box', 'width')).toBe(32);
    expect(await px(page, 'lk-radio .dot', 'width')).toBeCloseTo(12.8, 1);
  });
});

// ---------------------------------------------------------------------------------------------
// Component custom properties
// ---------------------------------------------------------------------------------------------

test.describe('documented component custom properties', () => {
  test('--lk-button-height and --lk-button-padding-inline apply to every size', async ({
    page,
  }) => {
    await mount(
      page,
      '<lk-button size="sm" style="--lk-button-height: 100px; --lk-button-padding-inline: 40px">S</lk-button><lk-button style="--lk-button-height: 100px">M</lk-button><lk-button size="lg" style="--lk-button-height: 100px">L</lk-button>',
    );
    const heights = await page
      .locator('lk-button button')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect(heights).toEqual([100, 100, 100]);
    expect(await px(page, 'lk-button[size="sm"] button', 'padding-left')).toBe(40);
  });

  test('--lk-card-padding applies to every padding setting', async ({ page }) => {
    await mount(
      page,
      '<lk-card padding="lg" style="--lk-card-padding: 3px">A</lk-card><lk-card padding="none" style="--lk-card-padding: 5px">B</lk-card>',
    );
    const paddings = await page
      .locator('lk-card .body')
      .evaluateAll((els) => els.map((e) => getComputedStyle(e).paddingTop));
    expect(paddings).toEqual(['3px', '5px']);
  });

  test('--lk-container-padding applies at every viewport width', async ({ page }) => {
    for (const width of [400, 800, 1400]) {
      await page.setViewportSize({ width, height: 900 });
      await mount(page, '<lk-container style="--lk-container-padding: 7px">Content</lk-container>');
      expect(await style(page, 'lk-container', 'padding-left'), `${width}px`).toBe('7px');
    }
  });

  test('--lk-paragraph-measure sets the line length', async ({ page }) => {
    const text = 'word '.repeat(80);
    await mount(
      page,
      `<lk-paragraph>${text}</lk-paragraph><lk-paragraph style="--lk-paragraph-measure: 20ch">${text}</lk-paragraph>`,
    );
    const [wide, narrow] = await page
      .locator('lk-paragraph p')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
    expect(narrow).toBeLessThan((wide as number) / 2);
  });
});

// ---------------------------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------------------------

test.describe('states are reachable through the host attributes', () => {
  // The boxes transition their colors; without motion the new style is visible at once.
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('lk-checkbox[checked]::part(box) styles only the checked checkbox', async ({ page }) => {
    await mount(
      page,
      '<lk-checkbox label="On" checked></lk-checkbox><lk-checkbox label="Off"></lk-checkbox>',
    );
    await page.addStyleTag({
      content: 'lk-checkbox[checked]::part(box) { background: rgb(1, 2, 3); }',
    });
    const [on, off] = await page
      .locator('lk-checkbox .box')
      .evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor));
    expect(on).toBe('rgb(1, 2, 3)');
    expect(off).not.toBe('rgb(1, 2, 3)');
  });

  test('lk-input[invalid]::part(control) and [disabled] reach the control', async ({ page }) => {
    await mount(
      page,
      '<lk-input label="Bad" invalid></lk-input><lk-input label="Fine"></lk-input>',
    );
    await page.addStyleTag({
      content: 'lk-input[invalid]::part(control) { border-color: rgb(1, 2, 3); }',
    });
    const [bad, fine] = await page
      .locator('lk-input input')
      .evaluateAll((els) => els.map((e) => getComputedStyle(e).borderTopColor));
    expect(bad).toBe('rgb(1, 2, 3)');
    expect(fine).not.toBe('rgb(1, 2, 3)');
  });
});

// ---------------------------------------------------------------------------------------------
// Environment: forced colors, reduced motion, right-to-left
// ---------------------------------------------------------------------------------------------

test.describe('forced colors (Windows high contrast)', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
  });

  test('a checked radio is still distinguishable: its dot differs from the circle', async ({
    page,
  }) => {
    await mount(page, '<lk-radio label="R" checked></lk-radio>');
    expect(await style(page, 'lk-radio .dot', 'background-color')).not.toBe(
      await style(page, 'lk-radio .box', 'background-color'),
    );
  });

  test('a checked checkbox keeps a visible tick', async ({ page }) => {
    await mount(page, '<lk-checkbox label="C" checked></lk-checkbox>');
    expect(await style(page, 'lk-checkbox .tick', 'display')).toBe('block');
    expect(await style(page, 'lk-checkbox .icon', 'stroke')).not.toBe(
      await style(page, 'lk-checkbox .box', 'background-color'),
    );
  });

  test('an elevated card still has an edge, although shadows are removed', async ({ page }) => {
    await mount(page, '<lk-card>Card</lk-card>');
    expect(await px(page, 'lk-card', 'border-top-width')).toBeGreaterThanOrEqual(1);
  });

  test('the primary button is emphasised with a heavier border than the others', async ({
    page,
  }) => {
    await mount(
      page,
      '<lk-button>Primary</lk-button><lk-button variant="secondary">Secondary</lk-button>',
    );
    const [primary, secondary] = await page
      .locator('lk-button button')
      .evaluateAll((els) => els.map((e) => Number.parseFloat(getComputedStyle(e).borderTopWidth)));
    expect(primary).toBeGreaterThan(secondary as number);
  });
});

test('reduced motion turns the transition tokens off, and components follow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mount(page, '<lk-button>Go</lk-button>');
  // (Browsers serialize `0ms` as `0s`.)
  expect((await style(page, 'html', '--lk-duration-fast')).trim()).toMatch(/^0m?s$/);
  expect(await style(page, 'lk-button button', 'transition-duration')).toBe('0s, 0s');
});

test.describe('right-to-left', () => {
  test.beforeEach(async ({ page }) => {
    await mount(
      page,
      '<lk-select label="S"><option>a</option></lk-select><lk-checkbox label="Label text"></lk-checkbox>',
    );
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl';
    });
  });

  test('the select arrow moves to the start side, which is the left', async ({ page }) => {
    const select = await page.locator('lk-select select').boundingBox();
    const chevron = await page.locator('lk-select .chevron').boundingBox();
    expect((chevron?.x ?? 0) + (chevron?.width ?? 0) / 2).toBeLessThan(
      (select?.x ?? 0) + (select?.width ?? 0) / 2,
    );
  });

  test('the checkbox box moves to the right of its label', async ({ page }) => {
    const box = await page.locator('lk-checkbox .box').boundingBox();
    const label = await page.locator('lk-checkbox .text').boundingBox();
    expect(box?.x ?? 0).toBeGreaterThan(label?.x ?? 0);
  });
});
