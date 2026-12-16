import { Component, Host, h, Prop } from '@stencil/core';

export type Level = 1 | 2 | 3 | 4 | 5 | 6;
export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';

/** Visual size used when `size` is not set, per semantic level. */
const DEFAULT_SIZE: Record<Level, Size> = {
  1: '3xl',
  2: '2xl',
  3: 'xl',
  4: 'lg',
  5: 'md',
  6: 'sm',
};

/**
 * A heading whose semantic level and visual size are independent.
 *
 * `level` decides the element (`h1`–`h6`) and therefore the document outline for assistive
 * technology; `size` only decides how large it looks. Choose the level to match the page
 * structure, then adjust `size` if the design calls for a different look.
 *
 * @slot - Heading text.
 * @part heading - The inner `h1`–`h6` element.
 */
@Component({
  tag: 'lk-heading',
  styleUrl: 'lk-heading.scss',
  shadow: true,
})
export class LkHeading {
  /** Semantic heading level, 1 to 6. Values outside that range are clamped; invalid values fall back to 2. */
  @Prop({ reflect: true }) level: Level = 2;

  /** Visual size. Defaults to a size matching `level` (1 is largest, 6 smallest). */
  @Prop({ reflect: true }) size?: Size;

  render() {
    const n = Math.round(Number(this.level));
    const level = (Number.isNaN(n) ? 2 : Math.min(6, Math.max(1, n))) as Level;
    const size = this.size ?? DEFAULT_SIZE[level];
    const Tag = `h${level}` as const;
    return (
      <Host>
        <Tag class={{ heading: true, [`size-${size}`]: true }} part="heading">
          <slot />
        </Tag>
      </Host>
    );
  }
}
