'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkStack as Element,
} from '@uxf8/learn.ui/components/lk-stack.js';
import { createComponent } from '../create-component.js';

export const LkStack = createComponent<InstanceType<typeof Element>, Components.LkStack>({
  tagName: 'lk-stack',
  define: defineCustomElement,
});
