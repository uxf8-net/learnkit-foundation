'use client';

import {
  createElement,
  type ForwardRefExoticComponent,
  forwardRef,
  type HTMLAttributes,
  type RefAttributes,
  useCallback,
  useLayoutEffect,
  useRef,
} from 'react';

/** The events of a component: the name of the React prop mapped to the type of the DOM event. */
export type EventTypes = Record<string, Event>;

/** The `change` event of a form field: `event.detail` and `event.currentTarget.value` are the new value. */
export type FieldEvents<Value> = { onChange: CustomEvent<Value> };

type Handlers<Element extends HTMLElement, Events extends EventTypes> = {
  [Name in keyof Events]?: (event: Events[Name] & { currentTarget: Element }) => void;
};

/**
 * The props of a wrapper: the properties of the component (all optional), the standard React props of an element
 * (`className`, `style`, `id`, `aria-*`, `onClick`, ...), and the handlers of the component's own events.
 */
export type WrapperProps<Element extends HTMLElement, Properties, Events extends EventTypes> = Omit<
  HTMLAttributes<Element>,
  keyof Properties | keyof Events
> &
  Partial<Properties> &
  Handlers<Element, Events>;

export type Wrapper<
  Element extends HTMLElement,
  Properties,
  Events extends EventTypes,
> = ForwardRefExoticComponent<WrapperProps<Element, Properties, Events> & RefAttributes<Element>>;

export interface Options<Events extends EventTypes> {
  /** The tag the component is registered under. */
  tagName: string;
  /** Registers the custom element (`defineCustomElement` of `@uxf8/learn.ui/components/<tag>.js`). */
  define: () => void;
  /** Maps the name of each handler prop to the name of the DOM event it listens to. */
  events?: { [Name in keyof Events]: string };
}

const classes = (value: string | undefined): string[] =>
  value ? value.split(/\s+/).filter(Boolean) : [];

/**
 * Wraps a custom element as a React component (React 19).
 *
 * React 19 already sets the properties of a custom element, passes attributes and `ref`, and renders a plain tag on
 * the server. This adds what it does not do:
 * - `className` is kept apart from the classes the component sets on its own host (`hydrated`): React would rewrite
 *   the whole attribute whenever `className` changes;
 * - handler props for the component's own events (`onLkKey` listens to `lk-key`; React 19 would listen to `LkKey`),
 *   and a typed `onChange` for the `change` event of form fields;
 * - the types.
 */
export function createComponent<
  Element extends HTMLElement,
  Properties,
  Events extends EventTypes = Record<never, never>,
>({ tagName, define, events }: Options<Events>): Wrapper<Element, Properties, Events> {
  define();
  const handlerNames = Object.keys(events ?? {});
  const eventNames = (events ?? {}) as Record<string, string>;

  // biome-ignore lint/correctness/noComponentHookFactories: a factory called once per component at module load, never during a render
  const Component = forwardRef<Element, Record<string, unknown>>((props, ref) => {
    const element = useRef<Element | null>(null);
    const handlers = useRef<Record<string, unknown>>({});
    const applied = useRef<string[]>([]);
    const { className, ...rest } = props as { className?: string } & Record<string, unknown>;
    // The element is rendered with the first `className` and React never touches the attribute again: the
    // classes are kept in step by the effect below, next to the ones the component adds itself.
    const first = useRef(className);

    for (const name of handlerNames) {
      handlers.current[name] = rest[name];
      delete rest[name];
    }

    useLayoutEffect(() => {
      const host = element.current as Element; // set: the ref is attached before a layout effect runs
      const next = classes(className);
      for (const name of applied.current) if (!next.includes(name)) host.classList.remove(name);
      for (const name of next) host.classList.add(name);
      applied.current = next;
    });

    useLayoutEffect(() => {
      const host = element.current as Element;
      const listeners = handlerNames.map((name) => {
        const listener = (event: Event) => {
          const handler = handlers.current[name];
          if (typeof handler === 'function') handler(event);
        };
        host.addEventListener(eventNames[name] as string, listener);
        return [name, listener] as const;
      });
      return () => {
        for (const [name, listener] of listeners)
          host.removeEventListener(eventNames[name] as string, listener);
      };
    }, []);

    const setRef = useCallback(
      (node: Element | null) => {
        element.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    // The component upgrades before React hydrates and adds its own attributes and class to the host; React would
    // report that as a mismatch (the old runtime of Stencil's output target did the same).
    return createElement(tagName, {
      ...rest,
      className: first.current,
      ref: setRef,
      suppressHydrationWarning: true,
    });
  });
  Component.displayName = tagName;
  return Component as unknown as Wrapper<Element, Properties, Events>;
}
