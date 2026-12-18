import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

// The LearnKit mark in the sidebar. The manager's theme follows the operating system. The mark is a
// `currentColor` SVG, which as an <img> renders black: manager-head.html inverts it in dark mode. It is
// served from `brand/` (see `staticDirs` in main.ts); the path is relative so the built Storybook also
// works from a sub-path (GitHub Pages).
const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

addons.setConfig({
  theme: create({
    base: dark ? 'dark' : 'light',
    brandTitle: 'uxf8 LearnKit',
    brandUrl: 'https://github.com/uxf8-net/learnkit',
    brandImage: './brand/learnkit-mark.svg',
    brandTarget: '_blank',
  }),
});
