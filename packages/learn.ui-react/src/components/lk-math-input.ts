'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkMathInput as Element,
} from '@uxf8/learn.ui/components/lk-math-input.js';
import { createComponent, type FieldEvents } from '../create-component.js';

export type LkMathInputEvents = FieldEvents<string>;

export const LkMathInput = createComponent<
  InstanceType<typeof Element>,
  Components.LkMathInput,
  LkMathInputEvents
>({
  tagName: 'lk-math-input',
  define: defineCustomElement,
  events: { onChange: 'change' },
});
