import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

// The LearnKit logo in the sidebar: the gold app icon in a squircle, and "uxf8/learn.ui". The
// manager's theme follows the operating system, and so does the SVG: it sets its own text color for
// dark mode (see assets/learnkit-mark.svg in @uxf8/learn.brand). Storybook shows a brand image at
// 150x100px at most; the SVG is exactly 150x32, so it is not rescaled. It is served at `/brand` (see
// `staticDirs` in main.ts); the path is relative so the built Storybook also works from a sub-path
// (GitHub Pages).
const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

addons.setConfig({
  theme: create({
    base: dark ? 'dark' : 'light',
    brandTitle: 'LearnKit uxf8/learn.ui',
    // The logo links to Storybook's own entry point. Relative, so it also works from a sub-path (GitHub Pages).
    brandUrl: './',
    brandImage: './brand/learnkit-mark.svg',
    brandTarget: '_self',
  }),
});
