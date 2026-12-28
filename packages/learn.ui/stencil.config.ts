import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Config, JsonDocs } from '@stencil/core';
import type { ValidatedConfig } from '@stencil/core/compiler';
import { reactOutputTarget } from '@stencil/react-output-target';
import { sass } from '@stencil/sass';

/**
 * Stencil's documentation data as a Custom Elements Manifest (schema 1.0.0), the format Storybook's
 * web-components renderer reads to fill a component's documentation page: description, properties,
 * slots, CSS shadow parts and CSS custom properties. Everything comes from the JSDoc of the sources
 * (and the `@prop --name` comments of the SCSS), so the pages cannot drift from the code. It is a build
 * artifact for Storybook (`.docs/custom-elements.json`), not part of the published package.
 */
function customElementsManifest(docs: JsonDocs) {
  return {
    schemaVersion: '1.0.0',
    readme: '',
    modules: docs.components.map((c) => ({
      kind: 'javascript-module',
      path: c.filePath ?? c.tag,
      declarations: [
        {
          kind: 'class',
          name: c.tag,
          tagName: c.tag,
          customElement: true,
          description: c.docs,
          members: c.props.map((p) => ({
            kind: 'field',
            name: p.name,
            // An optional prop reads `T | undefined`: documented as `T`, so Storybook gives it a plain control.
            type: { text: p.type.replace(/ \| undefined$/, '') },
            ...(p.default === undefined ? {} : { default: p.default }),
            description: p.docs,
            ...(p.attr ? { attribute: p.attr } : {}),
          })),
          events: c.events.map((e) => ({
            name: e.event,
            type: { text: e.detail },
            description: e.docs,
          })),
          slots: c.slots.map((slot) => ({ name: slot.name, description: slot.docs })),
          cssParts: c.parts.map((part) => ({ name: part.name, description: part.docs })),
          cssProperties: c.styles
            .filter((style) => style.annotation === 'prop')
            .map((style) => ({ name: style.name, description: style.docs })),
        },
      ],
    })),
  };
}

export const config: Config = {
  namespace: 'learn-ui',
  globalStyle: 'src/global/global.scss',
  plugins: [sass()],
  outputTargets: [
    {
      type: 'dist',
      esmLoaderPath: '../loader',
      // No `dist/collection` (the un-bundled sources for a consumer's own Stencil build): it would import
      // `@uxf8/learn.expr`, which is bundled into the other outputs and is not a dependency of the package.
      collectionDir: null,
    },
    {
      type: 'dist-custom-elements',
      // Bundle the Stencil runtime, so `@uxf8/learn.ui/components` needs no @stencil/core in the consumer.
      externalRuntime: false,
    },
    // The React wrappers are generated into their own package, `@uxf8/learn.ui-react` (a separate package keeps
    // React out of the dependencies of `learn.ui`). They import each component from `@uxf8/learn.ui/components/*`.
    reactOutputTarget({
      outDir: '../learn.ui-react/src/components',
      stencilPackageName: '@uxf8/learn.ui',
      customElementsDir: 'components',
      esModules: true,
    }),
    {
      type: 'docs-readme',
    },
    {
      type: 'docs-custom',
      generator: async (docs: JsonDocs, config: ValidatedConfig) => {
        const file = join(config.rootDir, '.docs/custom-elements.json');
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, `${JSON.stringify(customElementsManifest(docs), null, 2)}\n`);
      },
    },
    {
      type: 'www',
      serviceWorker: null,
    },
  ],
};
