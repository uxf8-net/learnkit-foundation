'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkParagraph as Element,
} from '@uxf8/learn.ui/components/lk-paragraph.js';
import { createComponent } from '../create-component.js';

export const LkParagraph = createComponent<InstanceType<typeof Element>, Components.LkParagraph>({
  tagName: 'lk-paragraph',
  define: defineCustomElement,
});
