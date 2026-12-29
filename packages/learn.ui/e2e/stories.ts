import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export interface Story {
  id: string;
  title: string;
  name: string;
}

/** All stories of the built Storybook (docs pages are skipped; `@uxf8/learn.storybook`, which also holds other packages' stories), so tests can be generated per story. */
export function listStories(): Story[] {
  const file = fileURLToPath(
    new URL('../../../packages/learn.storybook/storybook-static/index.json', import.meta.url),
  );
  const index = JSON.parse(readFileSync(file, 'utf8')) as {
    entries: Record<string, { type: string; id: string; title: string; name: string }>;
  };
  return Object.values(index.entries)
    .filter((entry) => entry.type === 'story')
    .map(({ id, title, name }) => ({ id, title, name }));
}

export type Theme = 'light' | 'dark';

/** URL of a story rendered on its own, in the given theme. */
export const storyUrl = (id: string, theme: Theme = 'light') =>
  `/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`;
