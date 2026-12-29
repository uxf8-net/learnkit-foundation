'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkRadioGroup as Element,
} from '@uxf8/learn.ui/components/lk-radio-group.js';
import { createComponent, type FieldEvents } from '../create-component.js';

export type LkRadioGroupEvents = FieldEvents<string>;

export const LkRadioGroup = createComponent<
  InstanceType<typeof Element>,
  Components.LkRadioGroup,
  LkRadioGroupEvents
>({
  tagName: 'lk-radio-group',
  define: defineCustomElement,
  events: { onChange: 'change' },
});
