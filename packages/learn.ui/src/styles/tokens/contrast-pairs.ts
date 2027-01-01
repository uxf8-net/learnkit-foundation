// Foreground/background color roles that must meet WCAG 2.1 AA contrast.
// Shared by the contrast test (color.contrast.spec.ts) and the Storybook contrast page.

export type Rgb = [number, number, number];

/** WCAG 2.1 AA, normal text (1.4.3). */
export const TEXT = 4.5;
/** WCAG 2.1 AA, UI components and graphics (1.4.11). */
export const UI = 3;

export const STATUSES = ['success', 'warning', 'error', 'info'];

/** [foreground role, background role, minimum contrast ratio] */
export type Pair = [string, string, number];

export const pairs: Pair[] = [
  ['color-text', 'color-surface', TEXT],
  ['color-text', 'color-surface-subtle', TEXT],
  ['color-text-muted', 'color-surface', TEXT],
  ['color-text', 'color-key', TEXT],
  ['color-text', 'color-key-control', TEXT],
  ['color-text', 'color-key-digit', TEXT],
  ['color-text-muted', 'color-surface-subtle', TEXT],
  ['color-action', 'color-surface', TEXT],
  ['color-action', 'color-surface-subtle', TEXT],
  ['color-action', 'color-action-subtle', TEXT],
  ['color-on-action', 'color-action', TEXT],
  ['color-on-action', 'color-action-hover', TEXT],
  ['color-border-strong', 'color-surface', UI],
  ['color-border-focus', 'color-surface', UI],
  ['color-border-focus', 'color-surface-subtle', UI],
  ...STATUSES.flatMap((s): Pair[] => [
    [`color-${s}`, 'color-surface', TEXT],
    [`color-on-${s}`, `color-${s}`, TEXT],
    [`color-${s}`, `color-${s}-surface`, TEXT],
  ]),
];

export function hexToRgb(hex: string): Rgb {
  const channel = (i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return [channel(1), channel(3), channel(5)];
}

function luminance([r, g, b]: Rgb): number {
  const [lr, lg, lb] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** WCAG contrast ratio between two colors, from 1 to 21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
