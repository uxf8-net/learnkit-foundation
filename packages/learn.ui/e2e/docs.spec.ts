import { expect, test } from '@playwright/test';
import { listStories } from './stories';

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

test.describe('component docs pages', () => {
  const open = async (page: import('@playwright/test').Page, id: string) => {
    await page.goto(`/iframe.html?id=${id}&viewMode=docs`);
    await expect(page.locator('table.docblock-argstable').first()).toBeVisible();
  };

  test('show what the JSDoc says: description, properties, parts and CSS properties', async ({
    page,
  }) => {
    await open(page, 'components-forms-button--docs');
    await expect(
      page.getByText('A button for triggering actions or submitting forms.'),
    ).toBeVisible();
    const table = page.locator('table.docblock-argstable').first();
    for (const name of ['variant', 'size', 'disabled', '--lk-button-height', 'button']) {
      await expect(table.getByText(name, { exact: true }).first()).toBeVisible();
    }
    await expect(table).toContainText("'primary'");
    await expect(table).toContainText('css shadow parts');
    await expect(table).toContainText('css custom properties');
  });

  test('offer no control for what a story cannot set (parts, CSS properties, slots)', async ({
    page,
  }) => {
    await open(page, 'components-forms-input--docs');
    await expect(page.getByRole('button', { name: 'Set object' })).toHaveCount(0);
  });

  test('exist for every component', async ({ page }) => {
    const components = new Set(
      listStories()
        .filter((s) => s.id.startsWith('components-'))
        .map((s) => s.id.split('--')[0] as string),
    );
    for (const id of components) {
      await open(page, `${id}--docs`);
    }
  });

  test('list the properties of the grid item on the grid page', async ({ page }) => {
    await open(page, 'components-layout-grid--docs');
    await expect(page.getByText('lk-grid-item', { exact: true }).first()).toBeVisible();
  });
});

test('the components overview links to the docs page of a component', async ({ page }) => {
  await page.goto('/?path=/docs/components-overview--docs');
  await page
    .frameLocator('#storybook-preview-iframe')
    .getByRole('link', { name: 'lk-button' })
    .click();
  await expect(page).toHaveURL(/path=\/docs\/components-forms-button--docs/);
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
