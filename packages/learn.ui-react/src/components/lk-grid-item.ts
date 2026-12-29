'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkGridItem as Element,
} from '@uxf8/learn.ui/components/lk-grid-item.js';
import { createComponent } from '../create-component.js';

export const LkGridItem = createComponent<InstanceType<typeof Element>, Components.LkGridItem>({
  tagName: 'lk-grid-item',
  define: defineCustomElement,
});
