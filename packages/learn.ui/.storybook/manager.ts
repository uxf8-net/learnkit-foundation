import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

// The LearnKit logo in the sidebar: the mark and "uxf8/learn.ui". The manager's theme follows the operating
// system. The logo is a `currentColor` SVG, which as an <img> renders black: manager-head.html inverts it
// in dark mode. Storybook shows a brand image at 150x100px at most; the SVG's own size (141x32) is below
// that, so it is not rescaled. It is served from `brand/` (see `staticDirs` in main.ts); the path is
// relative so the built Storybook also works from a sub-path (GitHub Pages).
const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

addons.setConfig({
  theme: create({
    base: dark ? 'dark' : 'light',
    brandTitle: 'LearnKit uxf8/learn.ui',
    brandUrl: 'https://github.com/uxf8-net/learnkit',
    brandImage: './brand/learnkit-mark.svg',
    brandTarget: '_blank',
  }),
});
