import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

// The uxf8 logo in the sidebar, in the color that suits the manager's theme (it follows the operating
// system). The files are served from `brand/` (see `staticDirs` in main.ts); the paths are relative so
// the built Storybook also works from a sub-path (GitHub Pages).
const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

addons.setConfig({
  theme: create({
    base: dark ? 'dark' : 'light',
    brandTitle: 'uxf8 LearnKit',
    brandUrl: 'https://github.com/uxf8-net/learnkit',
    brandImage: dark ? './brand/uxf8-logo-light.png' : './brand/uxf8-logo.png',
    brandTarget: '_blank',
  }),
});
