// @vitest-environment node
import * as sass from 'sass';
import { describe, expect, it } from 'vitest';

// Runs in the plain node environment: under the Stencil (mock-doc) environment `sass` exposes
// a reduced browser-style API without `compileString`.
const dir = decodeURIComponent(new URL('./', import.meta.url).pathname);
const compile = (file: string, style: 'expanded' | 'compressed' = 'expanded') =>
  sass.compile(`${dir}${file}`, { style }).css;

const utilities = compile('utilities.scss');
const tokens = compile('tokens.scss');

/** The declarations of a single class, e.g. `.lk-mt-4` -> `margin-block-start: var(--lk-space-4);` */
const rule = (selector: string, css = utilities) => {
  const escaped = selector.replace(/[.:()]/g, '\\$&');
  return new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1]?.replace(/\s+/g, ' ').trim();
};

describe('utility classes: naming and output', () => {
  it('all selectors carry the lk- prefix', () => {
    const selectors = [...utilities.matchAll(/^\s*(\.[\w-]+)/gm)].map((m) => m[1] as string);
    expect(selectors.length).toBeGreaterThan(500);
    expect(selectors.filter((s) => !s.startsWith('.lk-'))).toEqual([]);
  });

  it('does not use !important', () => {
    expect(utilities).not.toContain('!important');
  });

  it('keeps the output within a size budget, so it can not grow unnoticed', () => {
    expect(compile('utilities.scss', 'compressed').length).toBeLessThan(60_000);
  });
});

describe('utility classes: spacing', () => {
  it('maps every side to a logical property and a spacing token', () => {
    expect(rule('.lk-m-4')).toBe('margin: var(--lk-space-4);');
    expect(rule('.lk-mt-4')).toBe('margin-block-start: var(--lk-space-4);');
    expect(rule('.lk-mb-4')).toBe('margin-block-end: var(--lk-space-4);');
    expect(rule('.lk-ms-4')).toBe('margin-inline-start: var(--lk-space-4);');
    expect(rule('.lk-me-4')).toBe('margin-inline-end: var(--lk-space-4);');
    expect(rule('.lk-mx-4')).toBe('margin-inline: var(--lk-space-4);');
    expect(rule('.lk-my-4')).toBe('margin-block: var(--lk-space-4);');
    expect(rule('.lk-p-4')).toBe('padding: var(--lk-space-4);');
    expect(rule('.lk-px-4')).toBe('padding-inline: var(--lk-space-4);');
    expect(rule('.lk-py-4')).toBe('padding-block: var(--lk-space-4);');
  });

  it('covers every step of the spacing scale, including zero', () => {
    for (const step of [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16]) {
      expect(rule(`.lk-p-${step}`), String(step)).toBe(`padding: var(--lk-space-${step});`);
    }
  });

  it('only allows auto for margins', () => {
    expect(rule('.lk-mx-auto')).toBe('margin-inline: auto;');
    expect(rule('.lk-m-auto')).toBe('margin: auto;');
    expect(utilities).not.toMatch(/\.lk-p[a-z]*-auto/);
  });
});

describe('utility classes: display, flex and text', () => {
  it('sets display', () => {
    for (const value of [
      'none',
      'block',
      'inline',
      'inline-block',
      'flex',
      'inline-flex',
      'grid',
    ]) {
      expect(rule(`.lk-d-${value}`), value).toBe(`display: ${value};`);
    }
  });

  it('sets flex direction, wrapping, justification, alignment and gap', () => {
    expect(rule('.lk-flex-column')).toBe('flex-direction: column;');
    expect(rule('.lk-flex-wrap')).toBe('flex-wrap: wrap;');
    expect(rule('.lk-justify-between')).toBe('justify-content: space-between;');
    expect(rule('.lk-justify-end')).toBe('justify-content: flex-end;');
    expect(rule('.lk-items-center')).toBe('align-items: center;');
    expect(rule('.lk-gap-4')).toBe('gap: var(--lk-space-4);');
  });

  it('aligns text with logical values', () => {
    expect(rule('.lk-text-start')).toBe('text-align: start;');
    expect(rule('.lk-text-center')).toBe('text-align: center;');
    expect(rule('.lk-text-end')).toBe('text-align: end;');
  });
});

describe('utility classes: visually hidden', () => {
  it('hides content visually without removing it from the accessibility tree', () => {
    // A grouped rule (`.lk-visually-hidden, .lk-visually-hidden-focusable:not(...) { ... }`).
    const css = /\.lk-visually-hidden,[^{]*\{([^}]*)\}/.exec(utilities)?.[1] ?? '';
    expect(css).toContain('position: absolute');
    expect(css).toContain('clip-path: inset(50%)');
    expect(css).not.toMatch(/display:\s*none|visibility:\s*hidden/);
  });

  it('has a variant that shows again on focus, for skip links', () => {
    expect(utilities).toContain('.lk-visually-hidden-focusable:not(:focus, :focus-within)');
  });
});

describe('utility classes: breakpoints come from the layout tokens', () => {
  const breakpoints = Object.fromEntries(
    ['sm', 'md', 'lg', 'xl'].map((name) => [
      name,
      new RegExp(`--lk-breakpoint-${name}:\\s*([^;]+);`).exec(tokens)?.[1] as string,
    ]),
  );

  it('uses only the layout breakpoints as media queries, and all of them', () => {
    const used = new Set(
      [...utilities.matchAll(/@media \(min-width: ([^)]+)\)/g)].map((m) => m[1]),
    );
    expect(used).toEqual(new Set(Object.values(breakpoints)));
  });

  it.each(['sm', 'md', 'lg', 'xl'])('puts the %s variants inside that breakpoint', (name) => {
    const query = `@media (min-width: ${breakpoints[name]})`;
    const start = utilities.indexOf(query);
    expect(start, name).toBeGreaterThan(-1);
    const block = utilities.slice(
      start,
      utilities.indexOf('@media', start + 1) === -1
        ? undefined
        : utilities.indexOf('@media', start + 1),
    );
    expect(block).toContain(`.lk-p-${name}-4 {`);
    expect(block).toContain(`.lk-d-${name}-none {`);
    expect(block).toContain(`.lk-justify-${name}-center {`);
    expect(block).toContain(`.lk-text-${name}-center {`);
  });

  it('is mobile first: the base class comes before its breakpoint variants, which ascend', () => {
    const order = [
      '.lk-d-none {',
      '.lk-d-sm-none {',
      '.lk-d-md-none {',
      '.lk-d-lg-none {',
      '.lk-d-xl-none {',
    ].map((s) => utilities.indexOf(s));
    expect(order.every((i) => i > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});
