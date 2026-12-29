'use client';

import type { LkMathCustomEvent, MarkActivateDetail } from '@uxf8/learn.ui';
import type { Components } from '@uxf8/learn.ui/components';
import { defineCustomElement, type LkMath as Element } from '@uxf8/learn.ui/components/lk-math.js';
import { createComponent } from '../create-component.js';

export type LkMathEvents = { onLkMarkActivate: LkMathCustomEvent<MarkActivateDetail> };

export const LkMath = createComponent<
  InstanceType<typeof Element>,
  Components.LkMath,
  LkMathEvents
>({
  tagName: 'lk-math',
  define: defineCustomElement,
  events: { onLkMarkActivate: 'lk-mark-activate' },
});
