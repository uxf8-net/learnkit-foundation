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
