import { existsSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/web-components-vite';

// Every package whose stories this Storybook shows (directory names under `packages/`). Stories stay in
// the package, next to the code they document: `src/**/__stories__/*.stories.ts`, package-wide pages in
// `src/stories`. To add a package, add its name here (see this package's README).
const packages = ['learn.ui', 'learn.ui-react'];

// `packages/` (this Storybook is an app, in `apps/`), and the workspace root above it (where the hoisted
// node_modules live).
const root = resolve(import.meta.dirname, '../../../packages');
const workspace = resolve(root, '..');

// The coverage report of a package is a build artifact (gitignored): it exists after
// `pnpm test:coverage`, not on a fresh checkout such as CI. Storybook fails on a static directory that
// is missing, so serve it only when it is there.
const coverageDirs = packages
  .map((name) => ({ from: resolve(root, name, 'coverage'), to: `/coverage/${name}` }))
  .filter(({ from }) => existsSync(from));

// The brand assets (logo, app icon, tab icons) live in the @uxf8/learn.brand workspace package.
const brand = resolve(
  dirname(fileURLToPath(import.meta.resolve('@uxf8/learn.brand/package.json'))),
  'assets',
);

const config: StorybookConfig = {
  framework: '@storybook/web-components-vite',
  addons: ['@storybook/addon-docs', '@storybook/addon-vitest', '@storybook/addon-a11y'],
  // Serve the built Stencil bundle; preview-head.html loads it. Bundling Stencil's lazy loader
  // through Vite does not work, because the loader fetches its *.entry.js chunks at runtime.
  staticDirs: [
    { from: resolve(root, 'learn.ui/dist/learn-ui'), to: '/learn-ui' },
    // The LearnKit logo for the sidebar and the tab icon (see manager.ts, manager-head.html).
    { from: brand, to: '/brand' },
    // The vitest coverage reports, when there are any.
    ...coverageDirs,
  ],
  // Stories and pages sit outside this package, in every package listed above.
  viteFinal: (config) => {
    config.server ??= {};
    config.server.fs ??= {};
    config.server.fs.allow = [...(config.server.fs.allow ?? []), workspace];
    // The React examples import the package by its name, as a reader's code does; here it is the source.
    config.resolve ??= {};
    config.resolve.alias = {
      ...config.resolve.alias,
      '@uxf8/learn.ui-react': resolve(root, 'learn.ui-react/src/index.ts'),
    };
    return config;
  },
  // The web-components preset turns the docgen server on, which makes the Code panel show a story's source
  // (`{ args: { … } }`) instead of its rendered markup. Off: the Code panel shows the web-component usage.
  features: {
    docgenServer: false,
    // No onboarding checklist in the sidebar, and no onboarding guide in the menu.
    sidebarOnboardingChecklist: false,
    menuOnboardingChecklist: false,
  },
  // No "Storybook x.y: learn what's new" toast after an upgrade.
  core: { disableWhatsNewNotifications: true },
  // Relative to this directory: the Vitest plugin resolves the globs against it, absolute ones break it.
  // The sidebar order: the entry pages, the foundations, then the components and how to restyle them.
  // Inside a group, entries not listed (`*`) follow alphabetically. (Storybook 11 reads the sort from
  // here, not from the preview's `parameters.options.storySort`.)
  storySorts: [
    {
      order: [
        'Introduction',
        'Getting started',
        'React',
        'Tokens',
        'Utilities',
        'Components',
        ['Overview', 'Layout', 'Typography', 'Forms', 'Math display', 'Math input', '*'],
        'Theming',
        ['Guide', '*'],
      ],
    },
  ],
  // This package's own pages (the Introduction) come first, so they lead the sidebar.
  stories: [
    '../src/**/*.mdx',
    ...packages.flatMap((name) => {
      const src = relative(import.meta.dirname, resolve(root, name, 'src'));
      return [`${src}/**/*.mdx`, `${src}/**/*.stories.@(ts|tsx)`];
    }),
  ],
};

export default config;
