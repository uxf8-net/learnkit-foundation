import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { mount } from './helpers';

// Highlighting and interaction in `lk-math`, in a real browser: the real keyboard (Tab into the list
// of buttons, Enter and Space), the pointer on the marks and past their edge, the focus drawn on the
// formula, and that none of it moves the layout. The story tests check the same things with
// synthetic events; the keyboard and the engines are what only this suite can.

// Safari on macOS only moves focus to text fields and selects with Tab; buttons need Option+Tab.
const test = base.extend<{
  tab: () => Promise<void>;
  shiftTab: () => Promise<void>;
  tabTo: (locator: Locator) => Promise<void>;
}>({
  // The first Tab of a page can land on the browser's own UI or the body: press until the target has focus.
  tabTo: async ({ page, browserName }, use) => {
    const prefix = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+' : '';
    await use(async (locator) => {
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press(`${prefix}Tab`);
        const focused = await locator.evaluate((el) => {
          const root = el.getRootNode();
          return (root instanceof ShadowRoot ? root.activeElement : document.activeElement) === el;
        });
        if (focused) return;
      }
      throw new Error('Tab did not reach the element');
    });
  },
  tab: async ({ page, browserName }, use) => {
    const prefix = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+' : '';
    await use(() => page.keyboard.press(`${prefix}Tab`));
  },
  shiftTab: async ({ page, browserName }, use) => {
    const prefix = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+' : '';
    await use(() => page.keyboard.press(`${prefix}Shift+Tab`));
  },
});

// The formulas are mounted on a blank page rather than opened as stories, because a story's own play
// function would click and focus things while the test runs.
const QUADRATIC = 'x = (-b +- sqrt(@disc(b^2 - 4ac))) / @den(2a)';
const PLAIN = 'x = (-b +- sqrt(b^2 - 4ac)) / (2a)';
const interactive = (extra = '') =>
  `<lk-math display="block" interactive expression="${QUADRATIC}" ${extra}></lk-math>`;

/** Records `lk-mark-activate` events on the page, as "id/origin". */
async function recordActivations(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __activations: string[] };
    w.__activations = [];
    document.addEventListener('lk-mark-activate', (event) => {
      const { id, origin } = (event as CustomEvent).detail;
      w.__activations.push(`${id}/${origin}`);
    });
  });
}

const activations = (page: Page) =>
  page.evaluate(() => (window as unknown as { __activations: string[] }).__activations);

const mark = (page: Page, id: string, host = 0): Locator =>
  page.locator('lk-math').nth(host).locator(`[data-mark="${id}"]`);

const outline = (locator: Locator) =>
  locator.evaluate((el) => {
    const style = getComputedStyle(el);
    return `${style.outlineStyle} ${style.outlineWidth}`;
  });

const buttonsOf = (page: Page) => page.locator('lk-math').first().locator('button');

type Box = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>;

test.describe('keyboard', () => {
  test('Tab reaches one button per mark, in the order of the formula, and Enter and Space activate', async ({
    page,
    tab,
    tabTo,
    shiftTab,
  }) => {
    await mount(page, interactive());
    await recordActivations(page);
    const buttons = buttonsOf(page);
    await expect(buttons).toHaveCount(2);

    await tabTo(buttons.nth(0));
    await expect(buttons.nth(0)).toBeFocused();
    await expect(buttons.nth(0)).toHaveText('b squared minus 4 a c');
    await tab();
    await expect(buttons.nth(1)).toBeFocused();
    await shiftTab();
    await expect(buttons.nth(0)).toBeFocused();

    await page.keyboard.press('Enter');
    await tab();
    await page.keyboard.press('Space');
    expect(await activations(page)).toEqual(['disc/keyboard', 'den/keyboard']);

    // Past the last button there is nothing more of the formula to tab through.
    await tab();
    await expect(buttons.nth(1)).not.toBeFocused();
  });

  test('draws the focus of a button on its mark', async ({ page, tab, tabTo }) => {
    await mount(page, interactive());
    const disc = mark(page, 'disc');
    const den = mark(page, 'den');
    expect(await outline(disc)).toMatch(/^none/);
    await tabTo(buttonsOf(page).first());
    expect(await outline(disc)).toBe('solid 2px');
    expect(await outline(den)).toMatch(/^none/);
    await tab();
    expect(await outline(disc)).toMatch(/^none/);
    expect(await outline(den)).toBe('solid 2px');
  });

  test('is not in the tab order unless interactive', async ({ page, tab }) => {
    await mount(page, `<lk-math expression="${QUADRATIC}" highlight="disc"></lk-math>`);
    for (let i = 0; i < 3; i++) await tab();
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  });
});

test.describe('pointer', () => {
  test('a click on a mark, and a little beside it, fires the event', async ({ page }) => {
    await mount(page, interactive());
    await recordActivations(page);
    const disc = mark(page, 'disc');
    const box = (await disc.boundingBox()) as Box;
    const middle = box.y + box.height / 2;
    await disc.click();
    // A few pixels outside of the box, on either side.
    await page.mouse.click(box.x - 3, middle);
    await page.mouse.click(box.x + box.width + 3, middle);
    // Far from any mark nothing is activated.
    await page.mouse.click(box.x - 120, middle);
    expect(await activations(page)).toEqual(['disc/pointer', 'disc/pointer', 'disc/pointer']);
  });

  test('a lone letter in running text is a target of at least 24 by 24 px', async ({ page }) => {
    await mount(
      page,
      `<p style="margin:2em 0">With <lk-math interactive expression="1 + @a(y) + 1"></lk-math> in a sentence.</p>`,
    );
    await recordActivations(page);
    const box = (await mark(page, 'a').boundingBox()) as Box;
    // The area a click counts for: the mark's box and up to 8 px beyond it, as far as the element reaches.
    // Inline, that is the line box plus 8 px above and below, and where the mark sits in the line differs
    // by platform (on Linux Chromium it has 14 px above and only 7 below). So the vertical probes use 6 px,
    // what a 12 px tall letter needs to reach 24 px, not the full 8.
    expect(box.width + 16).toBeGreaterThanOrEqual(24);
    expect(box.height + 16).toBeGreaterThanOrEqual(24);
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    // Each side on its own, so a failure names the side, with the boxes that decide it (the host's
    // box, padding included, is as far as a click reaches).
    const host = (await page.locator('lk-math').boundingBox()) as Box;
    const sides: Array<[string, number, number, number]> = [
      ['left', box.x - 7, middle.y, 7],
      ['right', box.x + box.width + 7, middle.y, 7],
      ['above', middle.x, box.y - 6, 6],
      ['below', middle.x, box.y + box.height + 6, 6],
    ];
    for (const [side, x, y, distance] of sides) {
      const before = (await activations(page)).length;
      await page.mouse.click(x, y);
      expect(
        (await activations(page)).length,
        `a click ${distance} px ${side} the mark; mark ${JSON.stringify(box)}, host ${JSON.stringify(host)}`,
      ).toBe(before + 1);
    }
    // Beyond that, nothing: the paragraph's text next to it keeps its clicks.
    await page.mouse.click(box.x - 25, middle.y);
    expect(await activations(page)).toEqual(['a/pointer', 'a/pointer', 'a/pointer', 'a/pointer']);
  });

  test('the innermost of nested marks takes the click', async ({ page }) => {
    await mount(
      page,
      `<lk-math display="block" interactive expression="@outer(@x(x) + @inner(y) + z) = @x(x)"></lk-math>`,
    );
    await recordActivations(page);
    await mark(page, 'inner').click();
    // The outer mark's own area: its right edge, past the last thing inside it.
    const outer = (await mark(page, 'outer').boundingBox()) as Box;
    await page.mouse.click(outer.x + outer.width - 1.5, outer.y + outer.height / 2);
    expect(await activations(page)).toEqual(['inner/pointer', 'outer/pointer']);
  });
});

test.describe('layout', () => {
  test('marks, highlights and the interactive mode move nothing', async ({ page }) => {
    await mount(
      page,
      `<lk-math display="block" expression="${QUADRATIC}" highlight="disc"></lk-math>
       <lk-math display="block" expression="${PLAIN}"></lk-math>`,
    );
    const size = (host: Locator) =>
      host.evaluate((el) => {
        const math = el.shadowRoot?.querySelector('math') as Element;
        const { width, height } = math.getBoundingClientRect();
        const outer = el.getBoundingClientRect().height;
        return [
          Math.round(width * 10) / 10,
          Math.round(height * 10) / 10,
          Math.round(outer * 10) / 10,
        ];
      });
    const marked = page.locator('lk-math').first();
    const reference = await size(page.locator('lk-math').last());
    expect(await size(marked)).toEqual(reference);
    await marked.evaluate((el) => {
      (el as HTMLElement & { interactive: boolean }).interactive = true;
    });
    await expect.poll(() => size(marked)).toEqual(reference);
    await marked.evaluate((el) => {
      (el as HTMLElement & { highlight: string }).highlight = 'disc:error den:success';
    });
    await expect.poll(() => size(marked)).toEqual(reference);
  });
});

test.describe('how a highlight looks', () => {
  test('is a tint with no line under it, in both themes', async ({ page }) => {
    await mount(
      page,
      `<lk-math display="block" expression="${QUADRATIC}" highlight="disc"></lk-math>`,
    );
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const style = await mark(page, 'disc').evaluate((el) => {
        const s = getComputedStyle(el);
        return { background: s.backgroundColor, shadow: s.boxShadow };
      });
      expect(style.background, theme).not.toBe('rgba(0, 0, 0, 0)');
      expect(style.shadow, theme).toBe('none');
    }
  });

  test('keeps the text readable on every tint: 4.5:1 for every tone, in both themes', async ({
    page,
  }) => {
    const tones = ['accent', 'success', 'warning', 'error', 'info', 'muted'];
    await mount(
      page,
      tones.map((t) => `<lk-math expression="@m(2a)" highlight="m:${t}"></lk-math>`).join(' '),
    );
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      // [text, tint] of each tone as the browser computed them
      const colors = await page.locator('lk-math').evaluateAll((hosts) =>
        hosts.map((host) => {
          const style = getComputedStyle(host.shadowRoot?.querySelector('[data-mark]') as Element);
          return [style.color, style.backgroundColor];
        }),
      );
      const channels = (css: string) =>
        (css.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as [number, number, number];
      const luminance = ([r, g, b]: [number, number, number]) => {
        const [lr, lg, lb] = [r, g, b].map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        }) as [number, number, number];
        return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
      };
      colors.forEach(([text, tint], i) => {
        const [hi, lo] = [
          luminance(channels(text as string)),
          luminance(channels(tint as string)),
        ].sort((a, b) => b - a) as [number, number];
        expect((hi + 0.05) / (lo + 0.05), `${tones[i]} in ${theme}`).toBeGreaterThanOrEqual(4.5);
      });
    }
  });

  test('is a dashed outline under forced colors, and the focus a solid one', async ({
    page,
    tab,
    tabTo,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await mount(page, interactive('highlight="den"'));
    const den = mark(page, 'den');
    await expect.poll(() => outline(den)).toBe('dashed 2px');
    await tabTo(buttonsOf(page).first());
    await tab();
    expect(await outline(den)).toBe('solid 2px');
  });

  test('does not fade for people who asked for reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mount(
      page,
      `<lk-math display="block" expression="${QUADRATIC}" highlight="disc"></lk-math>`,
    );
    const duration = await mark(page, 'disc').evaluate(
      (el) => getComputedStyle(el).transitionDuration,
    );
    expect(duration.split(',').every((d) => Number.parseFloat(d) === 0)).toBe(true);
  });
});
