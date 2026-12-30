import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { mount } from './helpers';

// The math input field in a real browser: the keyboard inside the field, the focus and caret that
// must survive a press, the hardware keyboard beside it, validation on leaving and on submit, and
// what reaches the form. The unit and story tests use synthetic events and cannot show what a
// browser does with focus, `inputmode`, `requestSubmit` and `FormData`.

const test = base.extend<{ tab: () => Promise<void> }>({
  // Safari on macOS only moves focus to text fields and selects with Tab; buttons need Option+Tab.
  tab: async ({ page, browserName }, use) => {
    const prefix = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+' : '';
    await use(() => page.keyboard.press(`${prefix}Tab`));
  },
});

const FORM = `
  <form id="form">
    <lk-math-input id="answer" name="answer" label="Answer" keyboard="always" layout="basic"></lk-math-input>
    <button id="send" type="submit">Send</button>
    <output id="out"></output>
  </form>`;

const field = (page: Page) => page.locator('#answer');
const input = (page: Page): Locator => field(page).locator('input');
const key = (page: Page, id: string): Locator =>
  field(page).locator('lk-math-keyboard').locator(`[data-key="${id}"]`).first();

/** What the form would send, and how many times it was submitted. */
async function watchSubmit(page: Page) {
  await page.evaluate(() => {
    const form = document.querySelector('#form') as HTMLFormElement;
    (window as unknown as { __sent: string[] }).__sent = [];
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      (window as unknown as { __sent: string[] }).__sent.push(
        String(new FormData(form).get('answer')),
      );
    });
  });
}
const sent = (page: Page) =>
  page.evaluate(() => (window as unknown as { __sent: string[] }).__sent);

test.describe('typing', () => {
  test.beforeEach(async ({ page }) => {
    await mount(page, FORM);
  });

  test('the keys and the hardware keyboard write into the same field, and the caret survives both', async ({
    page,
  }) => {
    await input(page).click();
    await page.keyboard.type('1+');
    await key(page, 'digit-2').click();
    await page.keyboard.type('=3');
    expect(await input(page).inputValue()).toBe('1+2=3');
    // The caret is where the next key writes, not at the end.
    await input(page).evaluate((el: HTMLInputElement) => el.setSelectionRange(1, 1));
    await key(page, 'digit-9').click();
    expect(await input(page).inputValue()).toBe('19+2=3');
    // The field kept the focus all along.
    expect(await field(page).evaluate((el) => el.shadowRoot?.activeElement?.tagName)).toBe('INPUT');
  });

  test('the preview and the spoken description follow the keys', async ({ page }) => {
    await input(page).click();
    await key(page, 'digit-3').click();
    await key(page, 'letter-x').click();
    await key(page, 'power2').click();
    await expect
      .poll(() =>
        field(page)
          .locator('[part="preview"] lk-math')
          .evaluate((el) => (el as unknown as { expression: string }).expression),
      )
      .toBe('3x^2');
    const spoken = await field(page).evaluate(
      (el) => el.shadowRoot?.querySelector('.spoken')?.textContent,
    );
    expect(spoken).toContain('squared');
    const describedBy = await input(page).getAttribute('aria-describedby');
    expect(describedBy).toContain(
      (await field(page).evaluate((el) => el.shadowRoot?.querySelector('.spoken')?.id)) as string,
    );
  });

  test('the device keyboard is kept away while the keys are shown, and can be asked for', async ({
    page,
  }) => {
    await expect(input(page)).toHaveAttribute('inputmode', 'none');
    await field(page).locator('[part="device-keyboard"]').click();
    await expect(input(page)).not.toHaveAttribute('inputmode', /.*/);
    await expect(field(page).locator('[part="device-keyboard"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('Escape on a key gives the focus back to the field', async ({ page }) => {
    await key(page, 'digit-7').focus();
    await page.keyboard.press('Escape');
    expect(await field(page).evaluate((el) => el.shadowRoot?.activeElement?.tagName)).toBe('INPUT');
  });
});

test.describe('validation', () => {
  test.beforeEach(async ({ page }) => {
    await mount(page, FORM);
    await watchSubmit(page);
  });

  test('a formula that is not finished is no error until the field is left', async ({
    page,
    tab,
  }) => {
    await input(page).click();
    await page.keyboard.type('x+1^');
    await expect(field(page).locator('.error')).toHaveText('');
    await expect(field(page).locator('[part="preview"]')).toHaveClass(/is-stale/);
    await tab();
    await expect(field(page).locator('.error')).toContainText('end of expression');
    await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(field(page).locator('[part="preview"] .at')).toBeVisible();
    // Fixing it takes the message back.
    await input(page).click();
    await page.keyboard.press('End');
    await page.keyboard.type('2');
    await expect(field(page).locator('.error')).toHaveText('');
  });

  test('Enter sends a readable formula and shows what is wrong with an unreadable one', async ({
    page,
  }) => {
    await input(page).click();
    await page.keyboard.type('2 + 3');
    await page.keyboard.press('Enter');
    expect(await sent(page)).toEqual(['2 + 3']);

    await page.keyboard.type(' *');
    await page.keyboard.press('Enter');
    await expect(field(page).locator('.error')).not.toHaveText('');
    // An unreadable formula is not sent.
    expect(await sent(page)).toEqual(['2 + 3']);
  });

  test('the Enter key of the keyboard sends too', async ({ page }) => {
    await input(page).click();
    await key(page, 'digit-4').click();
    await key(page, 'enter').click();
    expect(await sent(page)).toEqual(['4']);
  });

  test('0,5 gets a hint when the field is left, and is still sent', async ({ page, tab }) => {
    await input(page).click();
    await page.keyboard.type('0,5');
    await expect(field(page).locator('.hint')).toHaveCount(0);
    await tab();
    await expect(field(page).locator('.hint')).toContainText('use a point: 0.5');
    await expect(field(page).locator('.error')).toHaveText('');
    await page.locator('#send').click();
    expect(await sent(page)).toEqual(['0,5']);
  });

  test('change is emitted once, when the field is left', async ({ page, tab }) => {
    await page.evaluate(() => {
      (window as unknown as { __changes: unknown[] }).__changes = [];
      document.querySelector('#answer')?.addEventListener('change', (e) => {
        (window as unknown as { __changes: unknown[] }).__changes.push((e as CustomEvent).detail);
      });
    });
    await input(page).click();
    await key(page, 'digit-8').click();
    await key(page, 'digit-5').click();
    expect(
      await page.evaluate(() => (window as unknown as { __changes: unknown[] }).__changes),
    ).toEqual([]);
    await tab();
    await tab();
    expect(
      await page.evaluate(() => (window as unknown as { __changes: unknown[] }).__changes),
    ).toEqual(['85']);
  });

  test('required stops the submit and reset puts the initial value back', async ({ page }) => {
    await page.evaluate(() => document.querySelector('#answer')?.setAttribute('required', ''));
    expect(
      await page.evaluate(() =>
        (document.querySelector('#form') as HTMLFormElement).checkValidity(),
      ),
    ).toBe(false);
    await input(page).click();
    await page.keyboard.type('7');
    expect(
      await page.evaluate(() =>
        (document.querySelector('#form') as HTMLFormElement).checkValidity(),
      ),
    ).toBe(true);
    await page.evaluate(() => (document.querySelector('#form') as HTMLFormElement).reset());
    await expect(input(page)).toHaveValue('');
  });
});

test.describe('keyboard modes', () => {
  test('a mouse gets a button for the keyboard, and the keys appear when it is pressed', async ({
    page,
  }) => {
    await mount(page, '<lk-math-input id="answer" label="Answer" keyboard="auto"></lk-math-input>');
    const toggle = field(page).locator('[part="keyboard-toggle"]');
    await expect(field(page).locator('lk-math-keyboard')).toHaveCount(0);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(field(page).locator('lk-math-keyboard')).toHaveCount(1);
    await key(page, 'digit-1').click();
    await expect(input(page)).toHaveValue('1');
  });

  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true, isMobile: true });

    test('the keyboard is there at once', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'only Chromium emulates a coarse pointer here');
      await mount(
        page,
        '<lk-math-input id="answer" label="Answer" keyboard="auto"></lk-math-input>',
      );
      await expect(field(page).locator('lk-math-keyboard')).toHaveCount(1);
      await expect(field(page).locator('[part="keyboard-toggle"]')).toHaveCount(0);
      await expect(input(page)).toHaveAttribute('inputmode', 'none');
    });
  });

  test('a docked keyboard lies at the bottom of the viewport and moves nothing', async ({
    page,
  }) => {
    await mount(
      page,
      '<lk-math-input id="answer" label="Answer" keyboard-placement="docked"></lk-math-input><p id="after">after</p>',
    );
    const toggle = field(page).locator('[part="keyboard-toggle"]');
    const top = () => page.locator('#after').evaluate((el) => el.getBoundingClientRect().top);
    const before = await top();
    await toggle.click();
    const dock = field(page).locator('[part="dock"]');
    await expect(dock).toBeVisible();
    const height = page.viewportSize()?.height ?? 0;
    await expect
      .poll(() => dock.evaluate((el) => Math.round(el.getBoundingClientRect().bottom)))
      .toBe(height);
    expect(await top()).toBe(before);
    await key(page, 'digit-1').click();
    await expect(input(page)).toHaveValue('1');
    await input(page).press('Escape');
    await expect(dock).toHaveCount(0);
  });

  test('it fits 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await mount(page, FORM);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
