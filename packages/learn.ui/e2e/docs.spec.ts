import { expect, test } from '@playwright/test';

// The Storybook UI itself: what a reader of the documentation sees (the stories are tested elsewhere).

test.describe('Code panel', () => {
  /** The Code panel of a story. It first shows the story's source until the rendered markup arrives, so wait for a marker of the latter. */
  async function codeOf(page: import('@playwright/test').Page, id: string) {
    await page.goto(`/?path=/story/${id}`);
    await page.getByRole('tab', { name: 'Code' }).click();
    const panel = page.locator('[role=tabpanel]:visible');
    await expect(panel).toContainText('<lk-');
    await expect(panel).not.toContainText('render:');
    await expect(panel).not.toContainText('args:');
    return (await panel.textContent()) ?? '';
  }

  test('shows the web-component usage of a story that only sets args', async ({ page }) => {
    const code = await codeOf(page, 'components-forms-button--secondary');
    expect(code).toContain('<lk-button variant="secondary"');
    expect(code).not.toContain('args');
  });

  test('shows the markup of a story with its own render function', async ({ page }) => {
    const code = await codeOf(page, 'components-forms-button--sizes');
    expect(code).toContain('<lk-button size="lg">Large</lk-button>');
    expect(code).not.toContain('render:');
  });

  test('writes boolean attributes the way a person would', async ({ page }) => {
    const code = await codeOf(page, 'components-forms-select--in-a-form');
    expect(code).toMatch(/<lk-select[^>]* required[ >]/);
    expect(code).not.toContain('=""');
  });
});

test('documentation tables are HTML tables', async ({ page }) => {
  await page.goto('/iframe.html?id=theming-guide--docs&viewMode=docs');
  const table = page.locator('table', { hasText: '--lk-button-height' });
  await expect(table).toBeVisible();
  await expect(table.locator('th')).toHaveText(['Property', 'Component', 'Controls']);
  await expect(table.locator('tbody tr')).toHaveCount(5);
});

test('the sidebar shows the LearnKit mark, not the default Storybook logo', async ({ page }) => {
  await page.goto('/?path=/story/components-forms-button--primary');
  const logo = page.locator('img[src*="brand/learnkit-mark"]').first();
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test('the tab icon is the LearnKit mark', async ({ page }) => {
  await page.goto('/?path=/story/components-forms-button--primary');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    'href',
    './brand/learnkit-favicon.svg',
  );
  expect((await page.request.get('/brand/learnkit-favicon.svg')).ok()).toBe(true);
  // The fallback for browsers without SVG tab icons.
  await expect(page.locator('link[rel="alternate icon"]')).toHaveAttribute(
    'href',
    './brand/learnkit-favicon.png',
  );
  expect((await page.request.get('/brand/learnkit-favicon.png')).ok()).toBe(true);
});
