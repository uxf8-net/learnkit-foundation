// @vitest-environment node
import * as sass from 'sass';
import { describe, expect, it } from 'vitest';

// Runs in the plain node environment: under the Stencil (mock-doc) environment `sass` exposes
// a reduced browser-style API without `compileString`.
const loadPaths = [decodeURIComponent(new URL('./', import.meta.url).pathname)];
const compile = (source: string) => sass.compileString(source, { loadPaths }).css;

describe('layout tokens', () => {
  it('emits a breakpoint and a container token for each step', () => {
    const css = compile(`@use 'index'; :root { @include index.emit; }`);
    for (const step of ['sm', 'md', 'lg', 'xl']) {
      expect(css).toContain(`--lk-breakpoint-${step}:`);
      expect(css).toContain(`--lk-container-${step}:`);
    }
  });

  it('`up` mixin and the breakpoint tokens share one value', () => {
    const css = compile(`
      @use 'layout';
      @use 'index';
      :root { @include index.emit; }
      .a { @include layout.up(md) { color: red; } }
    `);
    const token = /--lk-breakpoint-md:\s*([^;]+);/.exec(css)?.[1];
    expect(token).toBeDefined();
    expect(css).toContain(`@media (min-width: ${token})`);
  });

  it('`up` rejects unknown breakpoints', () => {
    expect(() => compile(`@use 'layout'; .a { @include layout.up(huge) { color: red; } }`)).toThrow(
      /Unknown breakpoint/,
    );
  });

  it('breakpoints are strictly increasing', () => {
    const css = compile(`@use 'index'; :root { @include index.emit; }`);
    const rem = ['sm', 'md', 'lg', 'xl'].map((s) =>
      Number.parseFloat(
        new RegExp(`--lk-breakpoint-${s}:\\s*([\\d.]+)rem`).exec(css)?.[1] ?? 'NaN',
      ),
    );
    expect(rem.every((v, i) => i === 0 || v > (rem[i - 1] as number))).toBe(true);
  });
});
