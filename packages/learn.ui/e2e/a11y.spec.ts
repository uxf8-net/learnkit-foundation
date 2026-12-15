import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { listStories, storyUrl, type Theme } from './stories';

// Automated WCAG 2.1 A/AA audit of every story, in both themes. axe looks into shadow roots, so the
// components' internals are covered. Automation finds roughly a third of accessibility problems:
// keyboard behavior and the accessibility tree are checked in the behavior specs.
const themes: Theme[] = ['light', 'dark'];

for (const story of listStories()) {
  for (const theme of themes) {
    test(`${story.title} / ${story.name} (${theme}) has no WCAG A/AA violations`, async ({
      page,
      browserName,
    }) => {
      // The engine's findings don't depend on the browser: run once, in Chromium.
      test.skip(browserName !== 'chromium', 'accessibility audit runs in Chromium only');

      await page.goto(storyUrl(story.id, theme));
      await page.waitForFunction(() => {
        const elements = [...document.querySelectorAll('*')].filter((el) =>
          el.tagName.startsWith('LK-'),
        );
        return elements.every((el) => el.classList.contains('hydrated'));
      });

      const results = await new AxeBuilder({ page })
        .include('#storybook-root')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      const summary = results.violations.map(
        (v) =>
          `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `    ${n.target.join(' ')}\n      ${n.failureSummary?.replace(/\n/g, '\n      ')}`).join('\n')}`,
      );
      expect(summary, summary.join('\n')).toEqual([]);
    });
  }
}
