'use client';

import type { KeyPressDetail, LkMathKeyboardCustomEvent } from '@uxf8/learn.ui';
import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkMathKeyboard as Element,
} from '@uxf8/learn.ui/components/lk-math-keyboard.js';
import { createComponent } from '../create-component.js';

export type LkMathKeyboardEvents = {
  onLkKey: LkMathKeyboardCustomEvent<KeyPressDetail>;
  onLkPageChange: LkMathKeyboardCustomEvent<{ page: string }>;
  onLkKeyboardExit: LkMathKeyboardCustomEvent<void>;
};

export const LkMathKeyboard = createComponent<
  InstanceType<typeof Element>,
  Components.LkMathKeyboard,
  LkMathKeyboardEvents
>({
  tagName: 'lk-math-keyboard',
  define: defineCustomElement,
  events: {
    onLkKey: 'lk-key',
    onLkPageChange: 'lk-page-change',
    onLkKeyboardExit: 'lk-keyboard-exit',
  },
});
