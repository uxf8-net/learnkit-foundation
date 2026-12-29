'use client';

import type { Components } from '@uxf8/learn.ui/components';
import { defineCustomElement, type LkGrid as Element } from '@uxf8/learn.ui/components/lk-grid.js';
import { createComponent } from '../create-component.js';

export const LkGrid = createComponent<InstanceType<typeof Element>, Components.LkGrid>({
  tagName: 'lk-grid',
  define: defineCustomElement,
});
