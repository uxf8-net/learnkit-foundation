// @vitest-environment node
import * as sass from 'sass';
import { describe, expect, it } from 'vitest';
import { contrastRatio, hexToRgb, pairs } from './contrast-pairs';

// Runs in the plain node environment: under the Stencil (mock-doc) environment `sass` exposes
// a reduced browser-style API without `compileString`.

// Compile the real token source and resolve every semantic role down to a hex value,
// so the checks below always run against what actually ships.
const css = sass.compileString(
  `
  @use 'color';
  @mixin dump($map) { @each $k, $v in $map { --#{$k}: #{$v}; } }
  .palette { @include dump(color.$palette); }
  .light { @include dump(color.$light); }
  .dark { @include dump(color.$dark); }
`,
  { loadPaths: [decodeURIComponent(new URL('./', import.meta.url).pathname)] },
).css;

function parseBlock(name: string): Map<string, string> {
  const body = new RegExp(`\\.${name}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';
  const out = new Map<string, string>();
  for (const match of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    const [, prop, value] = match;
    if (prop && value) out.set(prop, value.trim());
  }
  return out;
}

const palette = parseBlock('palette');
const light = parseBlock('light');
const dark = parseBlock('dark');

function resolve(theme: Map<string, string>, role: string): string {
  let value = theme.get(role) ?? palette.get(role);
  for (let i = 0; i < 5 && value?.startsWith('var('); i++) {
    // References carry the `lk-` prefix; the dumped maps above are keyed without it.
    const ref = (/var\(--([\w-]+)\)/.exec(value)?.[1] ?? '').replace(/^lk-/, '');
    value = theme.get(ref) ?? palette.get(ref);
  }
  if (!value || !/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error(`Cannot resolve "${role}" to a hex color (got "${value}")`);
  }
  return value;
}

describe.each([
  ['light', light],
  ['dark', dark],
] as const)('%s theme', (name, overrides) => {
  // The dark theme overrides the light one, so resolve against light first.
  const theme = name === 'light' ? light : new Map([...light, ...overrides]);

  it.each(pairs)('%s on %s has contrast >= %d', (fg, bg, min) => {
    const ratio = contrastRatio(hexToRgb(resolve(theme, fg)), hexToRgb(resolve(theme, bg)));
    expect(ratio, `${fg} on ${bg} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
  });
});

describe('theme structure', () => {
  it('dark theme overrides semantic roles only, never primitives', () => {
    for (const key of dark.keys()) {
      expect(palette.has(key), `${key} is a primitive`).toBe(false);
      expect(light.has(key), `${key} has no light counterpart`).toBe(true);
    }
  });

  it('dark theme covers every semantic role', () => {
    expect([...dark.keys()].sort()).toEqual([...light.keys()].sort());
  });

  it('components-facing roles never point at raw hex values', () => {
    for (const [role, value] of [...light, ...dark]) {
      expect(value, role).toMatch(/^var\(--lk-color-[\w-]+\)$/);
    }
  });
});
