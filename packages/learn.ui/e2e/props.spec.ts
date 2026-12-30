import { expect, type Page, test } from '@playwright/test';
import { mount } from './helpers';

// Every value of every enumerated prop must actually change the rendering. The TypeScript unions
// and the stylesheets are written separately, so a value that exists in one but not the other
// would otherwise go unnoticed: it would type-check, reflect to an attribute, and do nothing.

const STEPS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16]; // the spacing scale: --lk-space-<step> is step * 4px

/** A computed style of every element matching `selector`, in document order. */
const styles = (page: Page, selector: string, property: string) =>
  page
    .locator(selector)
    .evaluateAll((els, p) => els.map((el) => getComputedStyle(el).getPropertyValue(p)), property);

test.describe('lk-stack', () => {
  test('every gap step', async ({ page }) => {
    await mount(
      page,
      STEPS.map((n) => `<lk-stack gap="${n}"><div>a</div><div>b</div></lk-stack>`).join(''),
    );
    expect(await styles(page, 'lk-stack', 'row-gap')).toEqual(STEPS.map((n) => `${n * 4}px`));
  });

  test('direction, wrap, align and justify', async ({ page }) => {
    await mount(
      page,
      [
        '<lk-stack></lk-stack>',
        '<lk-stack direction="horizontal"></lk-stack>',
        '<lk-stack wrap></lk-stack>',
        ...['stretch', 'start', 'center', 'end'].map((a) => `<lk-stack align="${a}"></lk-stack>`),
        ...['start', 'center', 'end', 'between'].map((j) => `<lk-stack justify="${j}"></lk-stack>`),
      ].join(''),
    );
    const flex = await styles(page, 'lk-stack', 'flex-direction');
    expect(flex.slice(0, 2)).toEqual(['column', 'row']);
    expect((await styles(page, 'lk-stack', 'flex-wrap')).slice(2, 3)).toEqual(['wrap']);
    // Browsers serialize the flex-start/flex-end keywords differently (flex-* or flow-*).
    const [stretch, start, center, end] = (await styles(page, 'lk-stack', 'align-items')).slice(
      3,
      7,
    );
    expect(stretch).toBe('stretch');
    expect(start).toMatch(/^(flex|flow)-start$/);
    expect(center).toBe('center');
    expect(end).toMatch(/^(flex|flow)-end$/);
    const [jStart, jCenter, jEnd, jBetween] = (
      await styles(page, 'lk-stack', 'justify-content')
    ).slice(7, 11);
    expect(jStart).toMatch(/^(flex|flow)-start$/);
    expect(jCenter).toBe('center');
    expect(jEnd).toMatch(/^(flex|flow)-end$/);
    expect(jBetween).toBe('space-between');
  });
});

test.describe('lk-grid and lk-grid-item', () => {
  test('every gap step, and alignment', async ({ page }) => {
    await mount(
      page,
      [
        ...STEPS.map((n) => `<lk-grid gap="${n}"></lk-grid>`),
        ...['stretch', 'start', 'center', 'end'].map((a) => `<lk-grid align="${a}"></lk-grid>`),
      ].join(''),
    );
    const gaps = await styles(page, 'lk-grid', 'row-gap');
    expect(gaps.slice(0, STEPS.length)).toEqual(STEPS.map((n) => `${n * 4}px`));
    const align = await styles(page, 'lk-grid', 'align-items');
    expect(align.slice(STEPS.length)).toEqual(['stretch', 'start', 'center', 'end']);
  });

  test('is a 12-column grid', async ({ page }) => {
    await mount(page, '<lk-grid></lk-grid>');
    expect((await styles(page, 'lk-grid', 'grid-template-columns'))[0]?.split(' ')).toHaveLength(
      12,
    );
  });

  test('every column span, from 1 to 12, and the default of 12', async ({ page }) => {
    const spans = Array.from({ length: 12 }, (_, i) => i + 1);
    await mount(
      page,
      `<lk-grid>${spans.map((n) => `<lk-grid-item span="${n}">${n}</lk-grid-item>`).join('')}<lk-grid-item>default</lk-grid-item></lk-grid>`,
    );
    expect(await styles(page, 'lk-grid-item', 'grid-column-start')).toEqual([
      ...spans.map((n) => `span ${n}`),
      'span 12',
    ]);
  });

  test('every breakpoint span applies from its breakpoint up, mobile first', async ({ page }) => {
    const item =
      '<lk-grid><lk-grid-item span="12" sm="6" md="4" lg="3" xl="2">x</lk-grid-item></lk-grid>';
    const cases: Array<[number, string]> = [
      [500, 'span 12'],
      [700, 'span 6'], // sm: 40rem = 640px
      [800, 'span 4'], // md: 48rem = 768px
      [1100, 'span 3'], // lg: 64rem = 1024px
      [1400, 'span 2'], // xl: 80rem = 1280px
    ];
    for (const [width, expected] of cases) {
      await page.setViewportSize({ width, height: 900 });
      await mount(page, item);
      expect((await styles(page, 'lk-grid-item', 'grid-column-start'))[0], `${width}px`).toBe(
        expected,
      );
    }
  });
});

test.describe('lk-container', () => {
  test('every size, the default, and fluid', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await mount(
      page,
      [
        '<lk-container>default</lk-container>',
        ...['sm', 'md', 'lg', 'xl'].map((s) => `<lk-container size="${s}">${s}</lk-container>`),
        '<lk-container fluid>fluid</lk-container>',
      ].join(''),
    );
    expect(await styles(page, 'lk-container', 'max-inline-size')).toEqual([
      '1024px',
      '640px',
      '768px',
      '1024px',
      '1280px',
      'none',
    ]);
  });
});

test.describe('lk-button', () => {
  test('every variant has its own look', async ({ page }) => {
    await mount(
      page,
      '<lk-button>Primary</lk-button><lk-button variant="secondary">Secondary</lk-button><lk-button variant="ghost">Ghost</lk-button>',
    );
    const bg = await styles(page, 'lk-button button', 'background-color');
    const border = await styles(page, 'lk-button button', 'border-top-color');
    expect(bg).toEqual(['rgb(31, 74, 216)', 'rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)']);
    expect(border[1]).toBe('rgb(31, 74, 216)'); // secondary is outlined in the action color
    expect(border[2]).toBe('rgba(0, 0, 0, 0)'); // ghost has no visible border
  });

  test('every size, and the default', async ({ page }) => {
    await mount(
      page,
      '<lk-button>d</lk-button><lk-button size="sm">s</lk-button><lk-button size="md">m</lk-button><lk-button size="lg">l</lk-button>',
    );
    const heights = await page
      .locator('lk-button button')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect(heights).toEqual([40, 32, 40, 48]);
  });
});

test.describe('lk-card', () => {
  test('elevated has a shadow and no border, outlined has a border and no shadow', async ({
    page,
  }) => {
    await mount(page, '<lk-card>a</lk-card><lk-card variant="outlined">b</lk-card>');
    const shadow = await styles(page, 'lk-card', 'box-shadow');
    const border = await styles(page, 'lk-card', 'border-top-width');
    expect(shadow[0]).not.toBe('none');
    expect(border[0]).toBe('0px');
    expect(shadow[1]).toBe('none');
    expect(border[1]).toBe('1px');
  });

  test('every padding setting', async ({ page }) => {
    await mount(
      page,
      ['none', 'sm', 'md', 'lg'].map((p) => `<lk-card padding="${p}">${p}</lk-card>`).join(''),
    );
    expect(await styles(page, 'lk-card .body', 'padding-top')).toEqual([
      '0px',
      '8px',
      '16px',
      '24px',
    ]);
  });
});

test.describe('lk-heading', () => {
  const SIZES: Array<[string, number]> = [
    ['xs', 12],
    ['sm', 14],
    ['md', 16],
    ['lg', 20],
    ['xl', 25],
    ['2xl', 31.248],
    ['3xl', 39.056],
  ];

  test('every visual size', async ({ page }) => {
    await mount(page, SIZES.map(([s]) => `<lk-heading size="${s}">${s}</lk-heading>`).join(''));
    // (Firefox rounds computed sizes to two decimals, so compare to a tenth of a pixel.)
    const rendered = (await styles(page, 'lk-heading .heading', 'font-size')).map(
      Number.parseFloat,
    );
    for (const [i, [, px]] of SIZES.entries()) expect(rendered[i]).toBeCloseTo(px, 1);
  });

  test('every level has its default size', async ({ page }) => {
    await mount(
      page,
      [1, 2, 3, 4, 5, 6].map((l) => `<lk-heading level="${l}">h${l}</lk-heading>`).join(''),
    );
    const rendered = (await styles(page, 'lk-heading .heading', 'font-size')).map(
      Number.parseFloat,
    );
    // 1 -> 3xl, 2 -> 2xl, 3 -> xl, 4 -> lg, 5 -> md, 6 -> sm
    for (const [i, px] of [39.056, 31.248, 25, 20, 16, 14].entries())
      expect(rendered[i]).toBeCloseTo(px, 1);
  });
});

test.describe('lk-paragraph', () => {
  test('every variant has its own size', async ({ page }) => {
    await mount(
      page,
      ['body', 'lead', 'small']
        .map((v) => `<lk-paragraph variant="${v}">${v}</lk-paragraph>`)
        .join(''),
    );
    expect(await styles(page, 'lk-paragraph p', 'font-size')).toEqual(['16px', '20px', '14px']);
  });
});

test.describe('lk-textarea', () => {
  test('resize modes and rows', async ({ page }) => {
    await mount(
      page,
      '<lk-textarea label="a"></lk-textarea><lk-textarea label="b" resize="none"></lk-textarea><lk-textarea label="c" rows="2"></lk-textarea><lk-textarea label="d" rows="8"></lk-textarea>',
    );
    expect((await styles(page, 'lk-textarea textarea', 'resize')).slice(0, 2)).toEqual([
      'vertical',
      'none',
    ]);
    const heights = await page
      .locator('lk-textarea textarea')
      .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    expect(heights[2]).toBeLessThan(heights[0] as number);
    expect(heights[3]).toBeGreaterThan(heights[0] as number);
  });
});

test.describe('group direction', () => {
  for (const [tag, child] of [
    ['lk-checkbox-group', 'lk-checkbox'],
    ['lk-radio-group', 'lk-radio'],
  ] as const) {
    test(`${tag}: vertical stacks the options, horizontal puts them in a row`, async ({ page }) => {
      const group = (direction: string) =>
        `<${tag} label="G" direction="${direction}"><${child} value="a" label="A"></${child}><${child} value="b" label="B"></${child}></${tag}>`;
      await mount(page, group('vertical') + group('horizontal'));
      const tops = await page
        .locator(child)
        .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
      expect(tops[0]).not.toBe(tops[1]); // vertical: one below the other
      expect(tops[2]).toBe(tops[3]); // horizontal: side by side
    });
  }
});

test('lk-math-input: a docked keyboard is fixed to the viewport, an inline one is in the flow', async ({
  page,
}) => {
  await mount(
    page,
    ['inline', 'docked']
      .map(
        (p) =>
          `<lk-math-input label="A" keyboard="always" keyboard-placement="${p}"></lk-math-input>`,
      )
      .join(''),
  );
  expect(await styles(page, '.panel', 'position')).toEqual(['static', 'fixed']);
});
