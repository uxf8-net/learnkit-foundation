'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkContainer as Element,
} from '@uxf8/learn.ui/components/lk-container.js';
import { createComponent } from '../create-component.js';

export const LkContainer = createComponent<InstanceType<typeof Element>, Components.LkContainer>({
  tagName: 'lk-container',
  define: defineCustomElement,
});
