'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkRadio as Element,
} from '@uxf8/learn.ui/components/lk-radio.js';
import { createComponent, type FieldEvents } from '../create-component.js';

export type LkRadioEvents = FieldEvents<boolean>;

export const LkRadio = createComponent<
  InstanceType<typeof Element>,
  Components.LkRadio,
  LkRadioEvents
>({
  tagName: 'lk-radio',
  define: defineCustomElement,
  events: { onChange: 'change' },
});
