import { expect, type Page, test } from '@playwright/test';
import { openStory } from './helpers';
import { listStories } from './stories';

// WCAG 2.1 AA criteria that axe cannot judge but a browser can be told to simulate: reflow (1.4.10),
// resizing text (1.4.4), text spacing (1.4.12) and no keyboard trap (2.1.2). Each runs against every
// component story. (The rest of the audit is in a11y.spec.ts, keyboard.spec.ts and aria.spec.ts, and
// docs/ACCESSIBILITY.md lists what is covered by which.)

const stories = listStories().filter((s) => s.id.startsWith('components-'));

/**
 * Demos that are two-dimensional layouts by design, which success criterion 1.4.10 exempts from
 * reflow: twelve narrow columns side by side. (Everything else must reflow.)
 */
const TWO_DIMENSIONAL = new Set(['components-layout-grid--twelve-columns']);

/** Elements whose content is clipped or cut off: a box that hides overflow and has some. */
const CLIPPED = () => {
  const found: string[] = [];
  const visit = (root: Document | ShadowRoot | Element) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.shadowRoot) visit(el.shadowRoot);
      // Scrollable controls manage their own overflow, and the visually-hidden helpers clip on purpose.
      if (/^(HTML|BODY|INPUT|TEXTAREA|SELECT|STYLE|SCRIPT)$/.test(el.tagName)) continue;
      const cs = getComputedStyle(el);
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 2 || rect.height <= 2) continue; // hidden, or a deliberately collapsed helper
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
        found.push(`${el.tagName.toLowerCase()}.${el.className}`);
      }
    }
  };
  visit(document);
  return found;
};

const horizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const story of stories) {
  test.describe(`${story.title} / ${story.name}`, () => {
    test('1.4.10 reflow: no horizontal scrolling at 320 CSS pixels wide', async ({ page }) => {
      test.skip(TWO_DIMENSIONAL.has(story.id), 'two-dimensional layout, exempt from 1.4.10');
      await page.setViewportSize({ width: 320, height: 640 });
      await openStory(page, story.id);
      expect(await horizontalOverflow(page), 'pixels of horizontal overflow').toBeLessThanOrEqual(
        0,
      );
    });

    test('1.4.4 resize text: at 200% nothing is lost or clipped', async ({ page }) => {
      test.skip(TWO_DIMENSIONAL.has(story.id), 'two-dimensional layout, exempt from reflow');
      await page.setViewportSize({ width: 640, height: 800 });
      await openStory(page, story.id);
      await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
      expect(await horizontalOverflow(page), 'pixels of horizontal overflow').toBeLessThanOrEqual(
        0,
      );
      expect(await page.evaluate(CLIPPED), 'clipped elements').toEqual([]);
    });

    test('1.4.12 text spacing: user overrides lose no content', async ({ page }) => {
      await page.setViewportSize({ width: 640, height: 800 });
      await openStory(page, story.id);
      // The overrides from the success criterion, applied inside every shadow root as well.
      await page.evaluate(() => {
        const css =
          '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';
        const apply = (root: Document | ShadowRoot | Element) => {
          for (const el of root.querySelectorAll('*')) {
            if (el.shadowRoot) {
              const style = document.createElement('style');
              style.textContent = css;
              el.shadowRoot.appendChild(style);
              apply(el.shadowRoot);
            }
          }
        };
        const style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);
        apply(document);
      });
      expect(await horizontalOverflow(page), 'pixels of horizontal overflow').toBeLessThanOrEqual(
        0,
      );
      expect(await page.evaluate(CLIPPED), 'clipped elements').toEqual([]);
    });

    test('2.1.2 no keyboard trap: Tab visits every tab stop, one after the other', async ({
      page,
      browserName,
    }) => {
      // Safari on macOS only moves focus to text fields with Tab; buttons need Option+Tab.
      const tab = `${browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+' : ''}Tab`;
      await openStory(page, story.id);
      // The tab stops of the story: focusable, visible, and not taken out of the tab order.
      const stops = await page.evaluate(() => {
        const selector =
          'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';
        let count = 0;
        const visit = (root: Document | ShadowRoot | Element) => {
          for (const el of root.querySelectorAll('*')) {
            if (el.shadowRoot) visit(el.shadowRoot);
            if (!el.matches(selector)) continue;
            const disabled = (el as HTMLInputElement).disabled === true;
            const hidden = el.getClientRects().length === 0;
            const out = el.getAttribute('tabindex') === '-1';
            // A host with delegatesFocus is not a stop itself; its inner control is.
            if (!disabled && !hidden && !out && !(el.shadowRoot && !el.hasAttribute('tabindex')))
              count += 1;
          }
        };
        visit(document);
        return count;
      });
      // A stable identity for the element that really has focus (the deepest, through shadow roots), so
      // that sibling controls with identical markup are told apart.
      const focusId = () =>
        page.evaluate(() => {
          const w = window as unknown as { __ids?: WeakMap<Element, number>; __next?: number };
          w.__ids ??= new WeakMap();
          w.__next ??= 1;
          let el: Element | null = document.activeElement;
          while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
          if (!el || el === document.body) return 0;
          if (!w.__ids.has(el)) w.__ids.set(el, w.__next++);
          return w.__ids.get(el) as number;
        });
      // Start from the top of the page: a story's `play` may have clicked or focused something, and
      // the browser's next Tab starts from there.
      await page.evaluate(() => {
        const start = document.createElement('span');
        start.tabIndex = -1;
        document.body.prepend(start);
        start.focus();
      });
      const visited = new Set<number>();
      for (let i = 0; i < stops; i++) {
        await page.keyboard.press(tab);
        visited.add(await focusId());
      }
      // Each Tab reached a stop it had not been on before. A trap would repeat one before the rest.
      expect(visited.size, `${stops} tab stops, but Tab visited ${visited.size}`).toBe(stops);
    });
  });
}
