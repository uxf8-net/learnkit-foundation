import { Component, Host, h, Prop } from '@stencil/core';

/**
 * A paragraph of text with a consistent line length and vertical rhythm.
 *
 * Renders a native `<p>`. Consecutive paragraphs are separated by one spacing step, and the last
 * one has no trailing margin. Override the line length with `--lk-paragraph-measure`.
 *
 * @slot - Paragraph text.
 * @part paragraph - The inner `<p>` element.
 */
@Component({
  tag: 'lk-paragraph',
  styleUrl: 'lk-paragraph.scss',
  shadow: true,
})
export class LkParagraph {
  /** `body` for running text, `lead` for an introductory paragraph, `small` for secondary text. */
  @Prop({ reflect: true }) variant: 'body' | 'lead' | 'small' = 'body';

  render() {
    return (
      <Host>
        <p class="paragraph" part="paragraph">
          <slot />
        </p>
      </Host>
    );
  }
}
