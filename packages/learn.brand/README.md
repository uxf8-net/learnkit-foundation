# @uxf8/learn.brand

The LearnKit brand assets, kept apart from the component library so that the logo, the app icon and the
tab icons can change without touching `@uxf8/learn.ui`. The package is private and not published.

**Licence.** The MIT licence of this repository covers the code, **not the brand**: the name "LearnKit", the logo, the app
icon and the tab icons are © uxf8-code, all rights reserved. They are in the repository so that the documentation site
can show them. You may not use them as the branding of your own work.

| File                                  | What it is                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------ |
| `assets/app-icon.svg`, `app-icon.png` | The master artwork: full-bleed, 32-unit canvas, 1024×1024 PNG. The OS masks it |
| `assets/learnkit-mark.svg`            | The logo: the app icon in a squircle plus the word "Learnkit", exactly 150×32  |
| `assets/learnkit-favicon.svg`, `.png` | The tab icon: the app icon in a squircle, 64×64 PNG fallback                   |

The logo and the tab icon embed the artwork of `app-icon.svg` (its `<defs>` and layers, unchanged) and clip
it with a squircle. There is no generator: when the app icon changes, copy it into those files by hand.

Use it from a workspace package by adding `"@uxf8/learn.brand": "workspace:*"` and resolving the asset
directory, e.g. `dirname(fileURLToPath(import.meta.resolve('@uxf8/learn.brand/package.json')))` + `/assets`.
Storybook serves that directory at `/brand` (see `packages/learn.storybook/.storybook/main.ts`).
