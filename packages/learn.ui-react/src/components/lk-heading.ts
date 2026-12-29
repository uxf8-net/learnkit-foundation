'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkHeading as Element,
} from '@uxf8/learn.ui/components/lk-heading.js';
import { createComponent } from '../create-component.js';

export const LkHeading = createComponent<InstanceType<typeof Element>, Components.LkHeading>({
  tagName: 'lk-heading',
  define: defineCustomElement,
});
