'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkTextarea as Element,
} from '@uxf8/learn.ui/components/lk-textarea.js';
import { createComponent, type FieldEvents } from '../create-component.js';

export type LkTextareaEvents = FieldEvents<string>;

export const LkTextarea = createComponent<
  InstanceType<typeof Element>,
  Components.LkTextarea,
  LkTextareaEvents
>({
  tagName: 'lk-textarea',
  define: defineCustomElement,
  events: { onChange: 'change' },
});
