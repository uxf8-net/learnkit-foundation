// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Static guards for the theming contract: components are themed only through the design tokens
// (CSS custom properties) and `::part`, so their sources must not hard-code colors, sizes or
// durations, and must not depend on any framework.

const root = decodeURIComponent(new URL('.', import.meta.url).pathname);

/** All files below `dir` (relative to src) with one of the given extensions, excluding tests and stories. */
function sources(dir: string, extensions: string[]): Array<{ file: string; text: string }> {
  const found: Array<{ file: string; text: string }> = [];
  const walk = (current: string) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (
        extensions.some((ext) => entry.name.endsWith(ext)) &&
        !/\.(spec|stories)\./.test(entry.name)
      ) {
        found.push({ file: path.slice(root.length), text: readFileSync(path, 'utf8') });
      }
    }
  };
  walk(join(root, dir));
  return found;
}

/** Style sources that style components (the tokens themselves and the utilities define values). */
const componentStyles = [
  ...sources('components', ['.scss']),
  ...sources('styles', ['.scss']).filter((f) => /styles\/_[\w-]+\.scss$/.test(f.file)),
];

/** The text of a stylesheet without comments, so documentation doesn't trigger the guards. */
const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('component styles use tokens, not literals', () => {
  it('found the style sources it is meant to check', () => {
    expect(componentStyles.length).toBeGreaterThan(10);
  });

  it('hard-code no colors', () => {
    for (const { file, text } of componentStyles) {
      expect(code(text).match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g), file).toBeNull();
    }
  });

  it('hard-code no sizes (px, rem, em)', () => {
    for (const { file, text } of componentStyles) {
      expect(code(text).match(/-?\d*\.?\d+(px|rem|em)\b/g), file).toBeNull();
    }
  });

  it('hard-code no durations or easings', () => {
    for (const { file, text } of componentStyles) {
      const withoutTokens = code(text).replace(/var\(--lk-(duration|ease)[\w-]*\)/g, '');
      expect(
        withoutTokens.match(
          /\b\d*\.?\d+m?s\b|cubic-bezier|\bease(-in|-out|-in-out)?\b|\blinear\b/g,
        ),
        file,
      ).toBeNull();
    }
  });

  it('read only `--lk-*` tokens or private `--_*` properties', () => {
    for (const { file, text } of componentStyles) {
      const used = [...code(text).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1] as string);
      for (const name of used) {
        expect(name.startsWith('--lk-') || name.startsWith('--_'), `${file}: ${name}`).toBe(true);
      }
    }
  });
});

describe('component sources are framework-agnostic', () => {
  const scripts = [...sources('components', ['.ts', '.tsx']), ...sources('utils', ['.ts', '.tsx'])];

  it('found the sources it is meant to check', () => {
    expect(scripts.length).toBeGreaterThan(10);
  });

  // `@uxf8/learn.expr` is our own engine: plain TypeScript without a DOM, bundled into the build (it is a
  // devDependency, so the published package has no runtime dependency).
  it('import nothing but Stencil, the math engine and local files', () => {
    for (const { file, text } of scripts) {
      const imports = [...text.matchAll(/^\s*import[\s\S]*?from\s+['"]([^'"]+)['"]/gm)].map(
        (m) => m[1] as string,
      );
      for (const source of imports) {
        expect(
          source.startsWith('.') || source === '@stencil/core' || source === '@uxf8/learn.expr',
          `${file} imports ${source}`,
        ).toBe(true);
      }
    }
  });
});
