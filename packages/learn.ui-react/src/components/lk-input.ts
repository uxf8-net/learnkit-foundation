'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkInput as Element,
} from '@uxf8/learn.ui/components/lk-input.js';
import { createComponent, type FieldEvents } from '../create-component.js';

export type LkInputEvents = FieldEvents<string>;

export const LkInput = createComponent<
  InstanceType<typeof Element>,
  Components.LkInput,
  LkInputEvents
>({
  tagName: 'lk-input',
  define: defineCustomElement,
  events: { onChange: 'change' },
});
