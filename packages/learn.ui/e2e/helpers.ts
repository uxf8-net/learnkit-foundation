import type { Page } from '@playwright/test';
import { storyUrl, type Theme } from './stories';

/** Opens a story on its own and waits until every `lk-*` element on it has rendered. */
export async function openStory(page: Page, id: string, theme: Theme = 'light') {
  await page.goto(storyUrl(id, theme));
  await page.waitForFunction(() => {
    const elements = [...document.querySelectorAll('*')].filter((el) =>
      el.tagName.startsWith('LK-'),
    );
    return elements.length > 0 && elements.every((el) => el.classList.contains('hydrated'));
  });
  // A story's `play` function may still be typing or clicking: wait until it has finished, so a test
  // starts from the state the story ends in and not from the middle of it.
  await page.waitForFunction(() => {
    const preview = (
      window as unknown as { __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } } }
    ).__STORYBOOK_PREVIEW__;
    const phase = preview?.currentRender?.phase;
    return (
      phase === undefined || phase === 'finished' || phase === 'errored' || phase === 'aborted'
    );
  });
}

/** The state of the first form on the page: validity and what would be submitted. */
export function formState(page: Page) {
  return page.evaluate(() => {
    const form = document.querySelector('form') as HTMLFormElement;
    const data: Record<string, string | string[]> = {};
    for (const [key, value] of new FormData(form)) {
      const current = data[key];
      data[key] = current === undefined ? String(value) : [...[current].flat(), String(value)];
    }
    return { valid: form.checkValidity(), data };
  });
}

/** Counts `submit` events on the first form from now on; read the count with `submitCount`. */
export function trackSubmits(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as { __submits: number };
    w.__submits = 0;
    document.querySelector('form')?.addEventListener('submit', () => {
      w.__submits += 1;
    });
  });
}

export const submitCount = (page: Page) =>
  page.evaluate(() => (window as unknown as { __submits: number }).__submits);

/** Wraps the form's content in a disabled fieldset, as an app would. */
export function disableFormWithFieldset(page: Page) {
  return page.evaluate(() => {
    const form = document.querySelector('form') as HTMLFormElement;
    const fieldset = document.createElement('fieldset');
    while (form.firstChild) fieldset.appendChild(form.firstChild);
    form.appendChild(fieldset);
    fieldset.disabled = true;
  });
}

/** Opens a story only to load the library, then replaces its content with `markup` and waits until all `lk-*` elements have rendered. */
export async function mount(page: Page, markup: string) {
  await openStory(page, 'components-forms-button--primary');
  await page.evaluate((html) => {
    // The Storybook decorator forces a theme on <html>; start from the page's own defaults.
    document.documentElement.removeAttribute('data-theme');
    (document.querySelector('#storybook-root') as HTMLElement).innerHTML = html;
  }, markup);
  await page.waitForFunction(() => {
    const els = [...document.querySelectorAll('#storybook-root *')].filter((e) =>
      e.tagName.startsWith('LK-'),
    );
    return els.length > 0 && els.every((e) => e.classList.contains('hydrated'));
  });
}
