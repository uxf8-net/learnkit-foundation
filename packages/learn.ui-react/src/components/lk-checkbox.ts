'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkCheckbox as Element,
} from '@uxf8/learn.ui/components/lk-checkbox.js';
import { createComponent, type FieldEvents } from '../create-component.js';

export type LkCheckboxEvents = FieldEvents<boolean>;

export const LkCheckbox = createComponent<
  InstanceType<typeof Element>,
  Components.LkCheckbox,
  LkCheckboxEvents
>({
  tagName: 'lk-checkbox',
  define: defineCustomElement,
  events: { onChange: 'change' },
});
