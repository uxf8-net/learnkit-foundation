import { test as base, expect, type Page } from '@playwright/test';
import { openStory } from './helpers';

// Keyboard behavior of every interactive component, in every browser: reachable with Tab, operable
// with the expected keys, skipped when disabled, and showing a visible focus indicator.

// Safari on macOS only moves focus to text fields and selects with Tab; buttons, checkboxes and
// radios need Option+Tab (a system setting reverses that). Linux and Windows WebKit focus everything.
// The `tab`/`shiftTab` fixtures press whichever key a keyboard user of that browser would.
const test = base.extend<{ tab: () => Promise<void>; shiftTab: () => Promise<void> }>({
  tab: async ({ page, browserName }, use) => {
    const prefix = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+' : '';
    await use(() => page.keyboard.press(`${prefix}Tab`));
  },
  shiftTab: async ({ page, browserName }, use) => {
    const prefix = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+' : '';
    await use(() => page.keyboard.press(`${prefix}Shift+Tab`));
  },
});

/** Presses Tab until `locator` has focus (at most a few times), so the test doesn't depend on the exact tab order. */
async function tabTo(
  tab: () => Promise<void>,
  locator: import('@playwright/test').Locator,
  max = 6,
) {
  for (let i = 0; i < max; i++) {
    await tab();
    if (
      await locator
        .evaluate(
          (el) =>
            el.matches(':focus') ||
            (el.getRootNode() instanceof ShadowRoot &&
              (el.getRootNode() as ShadowRoot).activeElement === el),
        )
        .catch(() => false)
    )
      return;
  }
  throw new Error('Could not reach the element with Tab');
}

const focused = (page: Page) =>
  page.evaluate(() => {
    let el: Element | null = document.activeElement;
    // Look through shadow roots to the element that really has focus.
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    return el
      ? { tag: el.tagName.toLowerCase(), value: el.getAttribute('value'), id: el.id }
      : null;
  });

test.describe('lk-button', () => {
  test('is activated by Enter and by Space', async ({ page, tab }) => {
    await openStory(page, 'components-forms-button--primary');
    await page.evaluate(() => {
      const w = window as unknown as { __clicks: number };
      w.__clicks = 0;
      document.querySelector('lk-button')?.addEventListener('click', () => {
        w.__clicks += 1;
      });
    });
    await tabTo(tab, page.getByRole('button'));
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    expect(await page.evaluate(() => (window as unknown as { __clicks: number }).__clicks)).toBe(2);
  });

  test('is skipped by Tab when disabled', async ({ page, tab }) => {
    await openStory(page, 'components-forms-button--disabled');
    await expect(page.getByRole('button')).toBeDisabled();
    await tab();
    await expect(page.getByRole('button')).not.toBeFocused();
  });
});

test.describe('lk-checkbox', () => {
  test('is toggled by Space', async ({ page, tab }) => {
    await openStory(page, 'components-forms-checkbox--playground');
    const box = page.getByRole('checkbox', { name: 'Show hints while I practice' });
    await tabTo(tab, box);
    await page.keyboard.press('Space');
    await expect(box).toBeChecked();
    await page.keyboard.press('Space');
    await expect(box).not.toBeChecked();
  });

  test('resolves the mixed state when toggled', async ({ page, tab }) => {
    await openStory(page, 'components-forms-checkbox--indeterminate');
    const box = page.getByRole('checkbox', { name: 'Select all topics' });
    await expect(box).toBeChecked({ indeterminate: true });
    await tabTo(tab, box);
    await page.keyboard.press('Space');
    await expect(box).toBeChecked();
  });

  test('cannot be toggled by the keyboard when read-only, but can still be focused', async ({
    page,
    tab,
  }) => {
    await openStory(page, 'components-forms-checkbox--read-only');
    const box = page.getByRole('checkbox');
    await tabTo(tab, box);
    await expect(box).toBeChecked();
    await page.keyboard.press('Space');
    await expect(box).toBeChecked();
  });

  test('is skipped by Tab when disabled', async ({ page, tab }) => {
    await openStory(page, 'components-forms-checkbox--disabled');
    await expect(page.getByRole('checkbox')).toBeDisabled();
    await tab();
    await expect(page.getByRole('checkbox')).not.toBeFocused();
  });
});

test.describe('lk-checkbox-group', () => {
  test('keeps every checkbox as its own tab stop, in order', async ({ page, tab }) => {
    await openStory(page, 'components-forms-checkbox-group--playground');
    const seen: Array<string | null | undefined> = [];
    for (let i = 0; i < 3; i++) {
      await tab();
      seen.push(
        (await focused(page))?.id
          ? await page.evaluate(() => document.activeElement?.getAttribute('value'))
          : null,
      );
    }
    expect(seen).toEqual(['fractions', 'decimals', 'percent']);
  });
});

test.describe('lk-radio-group', () => {
  test('has a single tab stop: Tab leaves the group, and Shift+Tab comes back to the selected radio', async ({
    page,
    tab,
    shiftTab,
  }) => {
    await openStory(page, 'components-forms-radio-group--in-a-form');
    await page.getByRole('radio', { name: '1/3' }).check();
    await page.getByRole('radio', { name: '1/3' }).focus();
    await tab();
    await expect(page.getByRole('button', { name: 'Submit' })).toBeFocused();
    await shiftTab();
    await expect(page.getByRole('radio', { name: '1/3' })).toBeFocused();
  });

  test('enters on the first radio while nothing is selected', async ({ page, tab }) => {
    await openStory(page, 'components-forms-radio-group--playground');
    await tab();
    await expect(page.getByRole('radio', { name: '1/2' })).toBeFocused();
  });

  test('moves the selection and the focus with the arrow keys, wrapping at both ends', async ({
    page,
    tab,
  }) => {
    await openStory(page, 'components-forms-radio-group--playground');
    await tab();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: '1/3' })).toBeChecked();
    await expect(page.getByRole('radio', { name: '1/3' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: '1/4' })).toBeChecked();
    await page.keyboard.press('ArrowDown'); // wraps to the first
    await expect(page.getByRole('radio', { name: '1/2' })).toBeChecked();
    await page.keyboard.press('ArrowUp'); // wraps to the last
    await expect(page.getByRole('radio', { name: '1/4' })).toBeChecked();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('radio', { name: '1/3' })).toBeChecked();
  });

  test('skips disabled options with the arrow keys', async ({ page, tab }) => {
    await openStory(page, 'components-forms-radio-group--with-hints-and-disabled-option');
    await tab();
    await page.keyboard.press('ArrowDown'); // Timed -> Relaxed
    await page.keyboard.press('ArrowDown'); // Relaxed -> (Duel is disabled) -> Review
    await expect(page.getByRole('radio', { name: /Review mistakes/ })).toBeChecked();
    await expect(page.getByRole('radio', { name: /Duel/ })).not.toBeChecked();
  });

  test('does not change a read-only selection with the arrow keys', async ({ page, tab }) => {
    await openStory(page, 'components-forms-radio-group--read-only');
    await tab();
    await expect(page.getByRole('radio', { name: '1/3' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: '1/3' })).toBeChecked();
    await expect(page.getByRole('radio', { name: '1/4' })).not.toBeChecked();
  });

  test('is skipped by Tab when disabled', async ({ page, tab }) => {
    await openStory(page, 'components-forms-radio-group--disabled');
    await tab();
    await expect(page.getByRole('radio').first()).not.toBeFocused();
  });
});

test.describe('lk-select', () => {
  test('can be reached with Tab', async ({ page, tab }) => {
    await openStory(page, 'components-forms-select--playground');
    await tabTo(tab, page.getByRole('combobox'));
    await expect(page.getByRole('combobox')).toBeFocused();
  });

  test('cannot be changed when read-only, even by code that sets the value and fires events', async ({
    page,
  }) => {
    await openStory(page, 'components-forms-select--read-only');
    await expect(page.getByRole('combobox')).toHaveValue('half');
    await page.getByRole('combobox').evaluate((select: HTMLSelectElement) => {
      select.value = 'third';
      select.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await expect(page.getByRole('combobox')).toHaveValue('half');
  });
});

test.describe('lk-textarea', () => {
  test('Enter adds a line break and does not commit; change fires when focus leaves', async ({
    page,
  }) => {
    await openStory(page, 'components-forms-textarea--playground');
    await page.evaluate(() => {
      const w = window as unknown as { __changes: string[] };
      w.__changes = [];
      document.querySelector('lk-textarea')?.addEventListener('change', (e) => {
        w.__changes.push((e as CustomEvent<string>).detail);
      });
    });
    const area = page.getByLabel('Explain your reasoning');
    await area.pressSequentially('ab');
    await page.keyboard.press('Enter');
    await area.pressSequentially('cd');
    expect(
      await page.evaluate(() => (window as unknown as { __changes: string[] }).__changes),
    ).toEqual([]);
    await area.blur();
    expect(
      await page.evaluate(() => (window as unknown as { __changes: string[] }).__changes),
    ).toEqual(['ab\ncd']);
  });
});

test.describe('visible focus', () => {
  // Each interactive component must show a focus indicator when it is reached with the keyboard.
  const cases: Array<[string, string, string]> = [
    ['lk-button', 'components-forms-button--primary', 'lk-button button'],
    ['lk-input', 'components-forms-input--playground', 'lk-input input'],
    ['lk-textarea', 'components-forms-textarea--playground', 'lk-textarea textarea'],
    ['lk-checkbox', 'components-forms-checkbox--playground', 'lk-checkbox .box'],
    ['lk-radio', 'components-forms-radio-group--playground', 'lk-radio .box'],
    ['lk-select', 'components-forms-select--playground', 'lk-select select'],
  ];
  for (const [name, story, selector] of cases) {
    test(`${name} shows a focus ring when focused with the keyboard`, async ({ page, tab }) => {
      await openStory(page, story);
      await tab();
      const indicator = page.locator(selector).first();
      await expect(indicator).toHaveCSS('outline-style', 'solid');
      await expect(indicator).toHaveCSS('outline-width', '2px');
    });
  }
});
