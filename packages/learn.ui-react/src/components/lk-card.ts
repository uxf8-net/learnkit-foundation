'use client';

import type { Components } from '@uxf8/learn.ui/components';
import { defineCustomElement, type LkCard as Element } from '@uxf8/learn.ui/components/lk-card.js';
import { createComponent } from '../create-component.js';

export const LkCard = createComponent<InstanceType<typeof Element>, Components.LkCard>({
  tagName: 'lk-card',
  define: defineCustomElement,
});
