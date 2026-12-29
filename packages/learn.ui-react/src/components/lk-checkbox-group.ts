'use client';

import type { Components } from '@uxf8/learn.ui/components';
import {
  defineCustomElement,
  type LkCheckboxGroup as Element,
} from '@uxf8/learn.ui/components/lk-checkbox-group.js';
import { createComponent, type FieldEvents } from '../create-component.js';

export type LkCheckboxGroupEvents = FieldEvents<string[]>;

export const LkCheckboxGroup = createComponent<
  InstanceType<typeof Element>,
  Components.LkCheckboxGroup,
  LkCheckboxGroupEvents
>({
  tagName: 'lk-checkbox-group',
  define: defineCustomElement,
  events: { onChange: 'change' },
});
