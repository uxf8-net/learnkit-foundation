import { expect, test } from '@playwright/test';
import { listStories, storyUrl } from './stories';

// Cross-browser smoke test: every story renders in Chromium, Firefox and WebKit, its custom elements
// upgrade, and nothing throws or logs an error.
for (const story of listStories()) {
  test(`${story.title} / ${story.name} renders`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error' && !/favicon/.test(message.text())) {
        problems.push(`console: ${message.text()}`);
      }
    });
    page.on('response', (response) => {
      if (response.status() >= 400 && !/favicon/.test(response.url())) {
        problems.push(`${response.status()} ${response.url()}`);
      }
    });

    await page.goto(storyUrl(story.id));
    // (Not `toBeEmpty`, which looks for text: components keep their content in shadow roots.)
    await expect(page.locator('#storybook-root > *').first()).toBeAttached();
    await expect(page.locator('.sb-errordisplay:visible')).toHaveCount(0);

    // Every lk-* element on the page must have been upgraded and rendered by Stencil.
    await page.waitForFunction(() => {
      const elements = [...document.querySelectorAll('*')].filter((el) =>
        el.tagName.startsWith('LK-'),
      );
      return elements.every((el) => el.classList.contains('hydrated'));
    });

    expect(problems).toEqual([]);
  });
}
