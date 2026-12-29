'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkButton as Element,
} from '@uxf8/learn.ui/components/lk-button.js';
import { createComponent } from '../create-component.js';

export const LkButton = createComponent<InstanceType<typeof Element>, Components.LkButton>({
  tagName: 'lk-button',
  define: defineCustomElement,
});
