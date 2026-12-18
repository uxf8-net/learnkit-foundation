import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/web-components-vite';

// The coverage report is a build artifact (gitignored): it exists after `pnpm test:coverage`, not on a
// fresh checkout such as CI. Storybook fails on a static directory that is missing, so serve it only when
// it is there.
const coverage = resolve(import.meta.dirname, '../coverage');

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
    { from: '../dist/learn-ui', to: '/learn-ui' },
    // The LearnKit logo for the sidebar and the tab icon (see manager.ts, manager-head.html).
    { from: brand, to: '/brand' },
    // The vitest coverage report, when there is one.
    ...(existsSync(coverage) ? [{ from: coverage, to: '/coverage' }] : []),
  ],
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
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
};

export default config;
