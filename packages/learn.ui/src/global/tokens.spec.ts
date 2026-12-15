// @vitest-environment node
import * as sass from 'sass';
import { describe, expect, it } from 'vitest';

// Runs in the plain node environment: under the Stencil (mock-doc) environment `sass` exposes
// a reduced browser-style API without `compileString`.
const dir = decodeURIComponent(new URL('./', import.meta.url).pathname);
const compile = (file: string) => sass.compile(`${dir}${file}`, { style: 'compressed' }).css;

describe('tokens.css source (src/global/tokens.scss)', () => {
  const css = compile('tokens.scss');

  it('defines tokens of every group on :root', () => {
    for (const token of [
      '--lk-color-primary-500',
      '--lk-color-text',
      '--lk-font-sans',
      '--lk-space-4',
      '--lk-duration-normal',
      '--lk-radius-md',
      '--lk-breakpoint-md',
      '--lk-size-control-md',
      '--lk-size-choice',
    ]) {
      expect(css, token).toContain(`${token}:`);
    }
  });

  it('ships the light default and both dark theme entry points', () => {
    expect(css).toContain(':root{color-scheme:light');
    expect(css).toMatch(/prefers-color-scheme:\s*dark/);
    expect(css).toContain('[data-theme=dark]');
    // ...and a light re-declaration, so a light element can sit inside a dark page.
    expect(css).toContain('[data-theme=light]{color-scheme:light');
  });

  it('includes the reduced-motion override', () => {
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
  });

  it('is the start of what the Stencil global style (learn-ui.css) ships, followed by the utilities', () => {
    // global.scss re-exports tokens.scss and utilities.scss, so tokens.css and learn-ui.css cannot
    // drift: learn-ui.css is the tokens followed by the utility classes, nothing else.
    const header = /^\/\*!.*?\*\//;
    expect(compile('global.scss').replace(header, '')).toBe(
      css.replace(header, '') + compile('utilities.scss'),
    );
  });
});
