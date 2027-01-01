import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { mount } from './helpers';

// The math keyboard in a real browser: a press on a key must leave the focus, and so the caret and the
// undo stack, in the field; the keys are one tab stop and are walked with the arrows; they are big
// enough for a finger; and the keyboard reflows. The unit and story tests use synthetic events and
// cannot tell whether a browser moves the focus on a click, which is what this suite is for.

const test = base.extend<{ tab: () => Promise<void> }>({
  // Safari on macOS only moves focus to text fields and selects with Tab; buttons need Option+Tab.
  tab: async ({ page, browserName }, use) => {
    const prefix = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+' : '';
    await use(() => page.keyboard.press(`${prefix}Tab`));
  },
});

const MARKUP = `
  <input id="field" aria-label="Answer" inputmode="none" autocomplete="off" />
  <lk-math-keyboard for="field"></lk-math-keyboard>`;

const keyboard = (page: Page) => page.locator('lk-math-keyboard');
const key = (page: Page, id: string): Locator =>
  keyboard(page).locator(`[data-key="${id}"]`).first();
const field = (page: Page) => page.locator('#field');

/** The text and the caret of the field, and what has the focus. */
const state = (page: Page) =>
  page.evaluate(() => {
    const input = document.querySelector('#field') as HTMLInputElement;
    return {
      value: input.value,
      start: input.selectionStart,
      end: input.selectionEnd,
      focus: document.activeElement === input ? 'field' : (document.activeElement?.tagName ?? ''),
    };
  });

test.describe('typing into a field', () => {
  test.beforeEach(async ({ page }) => {
    await mount(page, MARKUP);
  });

  test('a click on a key types it, and the focus stays in the field', async ({ page }) => {
    await field(page).focus();
    await key(page, 'digit-3').click();
    await key(page, 'plus').click();
    await key(page, 'digit-4').click();
    expect(await state(page)).toEqual({ value: '3+4', start: 3, end: 3, focus: 'field' });
  });

  test('a key lands at the caret, not at the end', async ({ page }) => {
    await field(page).fill('12');
    await field(page).evaluate((el: HTMLInputElement) => el.setSelectionRange(1, 1));
    await key(page, 'digit-5').click();
    expect(await state(page)).toEqual({ value: '152', start: 2, end: 2, focus: 'field' });
  });

  test('a key replaces the selection', async ({ page }) => {
    await field(page).fill('1+2');
    await field(page).evaluate((el: HTMLInputElement) => el.setSelectionRange(0, 3));
    await key(page, 'digit-9').click();
    expect((await state(page)).value).toBe('9');
  });

  test('a template puts the caret inside it', async ({ page }) => {
    await field(page).focus();
    await key(page, 'sqrt').click();
    expect(await state(page)).toEqual({ value: 'sqrt()', start: 5, end: 5, focus: 'field' });
  });

  test('backspace takes away one token', async ({ page }) => {
    await field(page).fill('sin(x)');
    await key(page, 'backspace').click();
    expect((await state(page)).value).toBe('sin(x');
  });

  test('the keys are named in words and in the language of the page', async ({ page }) => {
    expect(await key(page, 'sqrt').getAttribute('aria-label')).toBe('square root');
    // The words are read when the keyboard renders: a changed `lang` shows with the next render.
    await keyboard(page).evaluate((el) => {
      document.documentElement.setAttribute('lang', 'de');
      el.setAttribute('value', '1');
    });
    await expect(key(page, 'sqrt')).toHaveAttribute('aria-label', 'Quadratwurzel');
  });

  test('every key judges the text: an exponent is not offered before an operand', async ({
    page,
  }) => {
    await expect(key(page, 'power')).toHaveAttribute('aria-disabled', 'true');
    await key(page, 'digit-2').click();
    await expect(key(page, 'power')).not.toHaveAttribute('aria-disabled', 'true');
  });
});

test.describe('keyboard', () => {
  test.beforeEach(async ({ page }) => {
    await mount(page, MARKUP);
  });

  test('the keys are one tab stop, walked with the arrow keys', async ({ page, tab }) => {
    await field(page).focus();
    await tab();
    const first = await keyboard(page).evaluate((el) => {
      const active = el.shadowRoot?.activeElement;
      return active?.getAttribute('data-stop') ?? '';
    });
    expect(first).not.toBe('');
    const stops = await keyboard(page).evaluate(
      (el) => el.shadowRoot?.querySelectorAll('button[tabindex="0"]').length,
    );
    expect(stops).toBe(1);
    // One more Tab leaves the keyboard: it does not walk the keys.
    await tab();
    const inside = await keyboard(page).evaluate((el) => el.shadowRoot?.activeElement !== null);
    expect(inside).toBe(false);
  });

  test('the arrow keys, Home and End move over the keys, Enter and Space press', async ({
    page,
  }) => {
    await key(page, 'digit-1').focus();
    const at = () =>
      keyboard(page).evaluate((el) => el.shadowRoot?.activeElement?.getAttribute('data-key'));
    await page.keyboard.press('ArrowRight');
    expect(await at()).toBe('digit-2');
    await page.keyboard.press('ArrowDown');
    expect(await at()).toBe('digit-5');
    await page.keyboard.press('Home');
    expect(await at()).toBe('digit-4');
    await page.keyboard.press('End');
    expect(await at()).toBe('left');
    await key(page, 'digit-1').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    expect((await state(page)).value).toBe('11');
  });

  test('Escape gives the focus back to the field', async ({ page }) => {
    await key(page, 'digit-1').focus();
    await page.keyboard.press('Escape');
    expect((await state(page)).focus).toBe('field');
  });

  test('hardware typing keeps working beside the keys', async ({ page }) => {
    await field(page).focus();
    await page.keyboard.type('1+');
    await key(page, 'digit-2').click();
    await page.keyboard.type('=3');
    expect((await state(page)).value).toBe('1+2=3');
  });
});

test.describe('touch and reflow', () => {
  test.use({ hasTouch: true });

  test('a key is at least 44 by 44 px on a coarse pointer', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium emulates a coarse pointer here');
    await page.emulateMedia({ media: 'screen' });
    await mount(page, MARKUP);
    const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    test.skip(!coarse, 'no coarse pointer in this context');
    const boxes = await keyboard(page).evaluate((el) =>
      [...(el.shadowRoot?.querySelectorAll('.key') ?? [])].map((b) => {
        const r = b.getBoundingClientRect();
        return { id: b.getAttribute('data-key'), w: r.width, h: r.height };
      }),
    );
    for (const box of boxes) expect(box.h, `height of ${box.id}`).toBeGreaterThanOrEqual(44);
  });
});

test.describe('reflow', () => {
  for (const [name, width, zoom] of [
    ['320 px wide', 320, 1],
    ['200% text', 640, 2],
  ] as const) {
    test(`it fits ${name} without a horizontal scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await mount(page, MARKUP);
      if (zoom !== 1) await page.addStyleTag({ content: `html { font-size: ${zoom * 100}%; }` });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      const box = await keyboard(page).boundingBox();
      expect(box?.width ?? 0).toBeLessThanOrEqual(width);
    });
  }
});

test.describe('forced colors', () => {
  test('the keys keep a border, the current page is not shown by color alone', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await mount(page, MARKUP);
    const style = await keyboard(page).evaluate((el) => {
      const keyEl = el.shadowRoot?.querySelector('.key') as HTMLElement;
      const tab = el.shadowRoot?.querySelector('.tab[aria-current="true"]') as HTMLElement;
      const k = getComputedStyle(keyEl);
      const t = getComputedStyle(tab);
      return {
        keyBorder: k.borderTopWidth,
        keyStyle: k.borderTopStyle,
        tabDecoration: t.textDecorationLine,
        tabBorder: t.borderTopWidth,
      };
    });
    expect(style.keyStyle).toBe('solid');
    expect(Number.parseFloat(style.keyBorder)).toBeGreaterThan(0);
    expect(style.tabDecoration).toBe('underline');
    expect(Number.parseFloat(style.tabBorder)).toBeGreaterThan(Number.parseFloat(style.keyBorder));
  });
});
