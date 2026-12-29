'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkSelect as Element,
} from '@uxf8/learn.ui/components/lk-select.js';
import { createComponent, type FieldEvents } from '../create-component.js';

export type LkSelectEvents = FieldEvents<string>;

export const LkSelect = createComponent<
  InstanceType<typeof Element>,
  Components.LkSelect,
  LkSelectEvents
>({
  tagName: 'lk-select',
  define: defineCustomElement,
  events: { onChange: 'change' },
});
