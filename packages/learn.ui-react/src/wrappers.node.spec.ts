import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// The drift guard. The wrappers are written by hand, so this is what makes a new component, a renamed tag or a new
// event of `@uxf8/learn.ui` fail here instead of being missing for the users of this package. It reads the manifest
// that `learn.ui` writes when it is built (`pnpm build`) and the sources of its components.
const here = dirname(fileURLToPath(import.meta.url));
const ui = resolve(here, '../../learn.ui');
const manifestFile = join(ui, '.docs/custom-elements.json');

interface Declaration {
  tagName?: string;
  events?: { name: string }[];
}
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as {
  modules: { declarations?: Declaration[] }[];
};
const components = manifest.modules
  .flatMap((module) => module.declarations ?? [])
  .filter((declaration): declaration is Declaration & { tagName: string } =>
    Boolean(declaration.tagName),
  );
const pascal = (tag: string) => tag.replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase());
const wrapper = (tag: string) => readFileSync(join(here, 'components', `${tag}.ts`), 'utf8');

describe('wrappers against the components of @uxf8/learn.ui', () => {
  it('finds the components', () => {
    expect(components.length).toBeGreaterThanOrEqual(18);
  });

  it('has exactly one wrapper per component, named after its tag, and exports it', () => {
    const files = readdirSync(join(here, 'components'))
      .filter((file) => file.endsWith('.ts'))
      .map((file) => file.replace(/\.ts$/, ''))
      .sort();
    expect(files).toEqual(components.map((component) => component.tagName).sort());
    const index = readFileSync(join(here, 'index.ts'), 'utf8');
    for (const { tagName } of components) {
      expect(index, tagName).toContain(`export * from './components/${tagName}.js';`);
      expect(wrapper(tagName), tagName).toContain(
        `export const ${pascal(tagName)} = createComponent`,
      );
      expect(wrapper(tagName), tagName).toContain(`tagName: '${tagName}'`);
    }
  });

  it('maps every event the component declares', () => {
    for (const { tagName, events = [] } of components) {
      for (const event of events)
        expect(wrapper(tagName), `${tagName} ${event.name}`).toContain(`'${event.name}'`);
    }
  });

  it('maps the change event of every form field, and only of those', () => {
    for (const { tagName } of components) {
      const source = join(ui, 'src/components', tagName, `${tagName}.tsx`);
      expect(existsSync(source), source).toBe(true);
      const sendsChange = readFileSync(source, 'utf8').includes('dispatchChange(');
      expect(wrapper(tagName).includes("onChange: 'change'"), tagName).toBe(sendsChange);
    }
  });
});
