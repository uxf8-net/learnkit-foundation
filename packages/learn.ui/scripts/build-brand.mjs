// Renders the brand assets from the vector master, `.storybook/brand/uxf8-logo.svg`:
//   uxf8-logo.png        near-black logo on transparent, for the light Storybook theme (sidebar)
//   uxf8-logo-light.png  white logo on transparent, for the dark Storybook theme
//   favicon.svg          square, follows the browser's light or dark mode
//   favicon.png          the same on a white tile, for browsers without SVG favicons
// Run `pnpm build:brand` after changing the SVG and commit the results.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const brand = join(dirname(fileURLToPath(import.meta.url)), '../.storybook/brand');
const master = readFileSync(join(brand, 'uxf8-logo.svg'), 'utf8');
const paths = [...master.matchAll(/<path [^>]*>/g)]
  .map((m) => m[0].replace(/ id="[^"]*"/, ''))
  .join('');
const STROKE = 60;

// The logo's bounds (centerline extremes plus half the stroke), from the master's own geometry.
const BOUNDS = { x0: 77, x1: 1178, y0: 432, y1: 822 };
const logo = (ink, viewBox, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${extra}<g fill="none" stroke="${ink}" stroke-width="${STROKE}">${paths}</g></svg>`;

const pad = 30;
const wide = `${BOUNDS.x0 - pad} ${BOUNDS.y0 - pad} ${BOUNDS.x1 - BOUNDS.x0 + 2 * pad} ${BOUNDS.y1 - BOUNDS.y0 + 2 * pad}`;
const side = BOUNDS.x1 - BOUNDS.x0 + 2 * 20; // square, with the logo centered
const cy = (BOUNDS.y0 + BOUNDS.y1) / 2;
const square = `${BOUNDS.x0 - 20} ${cy - side / 2} ${side} ${side}`;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${square}"><title>uxf8</title><style>g{stroke:#111}@media (prefers-color-scheme:dark){g{stroke:#fff}}</style><g fill="none" stroke-width="${STROKE}">${paths}</g></svg>\n`;
writeFileSync(join(brand, 'favicon.svg'), favicon);

const browser = await chromium.launch();
async function png(file, svg, width, height, background) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(
    `<body style="margin:0;background:${background ?? 'transparent'}"><img style="display:block" width="${width}" height="${height}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></body>`,
  );
  await page.locator('img').evaluate((img) => img.decode());
  writeFileSync(join(brand, file), await page.screenshot({ omitBackground: !background }));
  await page.close();
}
const w = 900;
const h = Math.round((w * (BOUNDS.y1 - BOUNDS.y0 + 2 * pad)) / (BOUNDS.x1 - BOUNDS.x0 + 2 * pad));
await png('uxf8-logo.png', logo('#111', wide), w, h);
await png('uxf8-logo-light.png', logo('#fff', wide), w, h);
await png('favicon.png', logo('#111', square), 64, 64, '#fff');
await browser.close();
console.log(`brand assets written to ${brand}`);
