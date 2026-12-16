import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Documentation pages write tables as HTML (`<table>`), never as Markdown pipe tables: they stay readable
// in the source, and Storybook styles them the same. This guards every .mdx page.

const root = join(__dirname, '..');

function mdxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return mdxFiles(path);
    return entry.name.endsWith('.mdx') ? [path] : [];
  });
}

/** The separator row of a Markdown table: `| --- | :---: |`. Code blocks are removed first. */
const MARKDOWN_TABLE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/m;

describe('documentation pages', () => {
  const files = mdxFiles(root);

  it('are found', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    it(`${file.slice(root.length + 1)} has no Markdown tables (use <table>)`, () => {
      const withoutCode = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
      expect(withoutCode).not.toMatch(MARKDOWN_TABLE);
    });
  }
});
