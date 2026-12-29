import { type ComponentRef, createRef, StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as library from './index.js';
import { LkButton, LkCheckbox, LkInput, LkMath, LkMathKeyboard, LkSelect } from './index.js';

const hosts: HTMLElement[] = [];
const mount = () => {
  const host = document.createElement('div');
  document.body.append(host);
  hosts.push(host);
  return host;
};
const rendered = (host: HTMLElement, ui: React.ReactNode) => {
  const root = createRoot(host);
  flushSync(() => root.render(ui));
  return {
    root,
    update: (next: React.ReactNode) => flushSync(() => root.render(next)),
    unmount: () => flushSync(() => root.unmount()),
  };
};
const hydrated = (el: Element) =>
  vi.waitFor(() => expect(el.classList.contains('hydrated')).toBe(true));
const kebab = (name: string) => name.replace(/[A-Z]/g, (c, i) => (i ? '-' : '') + c.toLowerCase());

afterEach(() => {
  for (const host of hosts.splice(0)) host.remove();
  vi.restoreAllMocks();
});

describe('every wrapper', () => {
  const names = Object.keys(library).filter((name) => /^Lk[A-Z]/.test(name));

  it('is a component of its own tag', () => {
    expect(names.length).toBeGreaterThanOrEqual(18);
    for (const name of names) {
      const Component = (library as unknown as Record<string, React.ComponentType>)[
        name
      ] as React.ComponentType;
      const host = mount();
      const { unmount } = rendered(host, <Component />);
      expect(host.firstElementChild?.localName, name).toBe(kebab(name));
      expect(customElements.get(kebab(name)), name).toBeDefined();
      unmount();
    }
  });
});

describe('properties and attributes', () => {
  it('sets properties on the element and leaves the other props as attributes', () => {
    const host = mount();
    rendered(host, <LkInput label="Name" value="Ada" required id="who" aria-describedby="hint" />);
    const el = host.querySelector('lk-input') as HTMLElement & { value: string; required: boolean };
    expect(el.value).toBe('Ada');
    expect(el.required).toBe(true);
    expect(el.id).toBe('who');
    expect(el.getAttribute('aria-describedby')).toBe('hint');
  });

  it('updates a property when the prop changes', () => {
    const host = mount();
    const view = rendered(host, <LkInput label="Name" value="a" />);
    view.update(<LkInput label="Name" value="b" />);
    expect((host.querySelector('lk-input') as HTMLElement & { value: string }).value).toBe('b');
  });

  it('renders children into the slot', () => {
    const host = mount();
    rendered(
      host,
      <LkSelect label="Questions" value="5">
        <option value="5">5</option>
        <option value="10">10</option>
      </LkSelect>,
    );
    expect(host.querySelectorAll('lk-select option')).toHaveLength(2);
  });
});

describe('change events of form fields', () => {
  it('calls onChange with the new value and the element as currentTarget', () => {
    const host = mount();
    const seen: unknown[] = [];
    rendered(
      host,
      <LkInput
        label="Name"
        onChange={(event) =>
          seen.push([event.detail, event.currentTarget.localName, event.currentTarget.value])
        }
      />,
    );
    const el = host.querySelector('lk-input') as HTMLElement;
    el.dispatchEvent(new CustomEvent('change', { detail: 'x', bubbles: true }));
    expect(seen).toEqual([['x', 'lk-input', '']]);
  });

  it('types boolean fields', () => {
    const host = mount();
    const seen: boolean[] = [];
    rendered(host, <LkCheckbox label="Agree" onChange={(event) => seen.push(event.detail)} />);
    host
      .querySelector('lk-checkbox')
      ?.dispatchEvent(new CustomEvent('change', { detail: true, bubbles: true }));
    expect(seen).toEqual([true]);
  });

  it('calls the handler of the latest render, once', () => {
    const host = mount();
    const first = vi.fn();
    const second = vi.fn();
    const view = rendered(host, <LkInput label="Name" onChange={first} />);
    view.update(<LkInput label="Name" onChange={second} />);
    host.querySelector('lk-input')?.dispatchEvent(new CustomEvent('change', { detail: 'x' }));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('stops calling a handler that was removed, and after unmount', () => {
    const host = mount();
    const handler = vi.fn();
    const view = rendered(host, <LkInput label="Name" onChange={handler} />);
    const el = host.querySelector('lk-input') as HTMLElement;
    view.update(<LkInput label="Name" />);
    el.dispatchEvent(new CustomEvent('change', { detail: 'x' }));
    view.update(<LkInput label="Name" onChange={handler} />);
    view.unmount();
    el.dispatchEvent(new CustomEvent('change', { detail: 'x' }));
    expect(handler).not.toHaveBeenCalled();
  });

  it('does not leak the handler onto the element', () => {
    const host = mount();
    rendered(host, <LkInput label="Name" onChange={() => {}} />);
    const el = host.querySelector('lk-input') as HTMLElement;
    expect(el.getAttributeNames().filter((name) => name.startsWith('on'))).toEqual([]);
  });
});

describe('own events', () => {
  it('maps onLkKey to lk-key and the others to their names', () => {
    const host = mount();
    const seen: string[] = [];
    rendered(
      host,
      <LkMathKeyboard
        onLkKey={(event) => seen.push(`key:${event.detail.id}`)}
        onLkPageChange={(event) => seen.push(`page:${event.detail.page}`)}
        onLkKeyboardExit={() => seen.push('exit')}
      />,
    );
    const el = host.querySelector('lk-math-keyboard') as HTMLElement;
    el.dispatchEvent(new CustomEvent('lk-key', { detail: { id: 'digit-7' } }));
    el.dispatchEvent(new CustomEvent('lk-page-change', { detail: { page: 'abc' } }));
    el.dispatchEvent(new CustomEvent('lk-keyboard-exit'));
    el.dispatchEvent(new CustomEvent('LkKey', { detail: { id: 'wrong' } }));
    expect(seen).toEqual(['key:digit-7', 'page:abc', 'exit']);
  });

  it('lets a handler cancel a cancelable event', () => {
    const host = mount();
    rendered(host, <LkMathKeyboard onLkKey={(event) => event.preventDefault()} />);
    const event = new CustomEvent('lk-key', { cancelable: true });
    host.querySelector('lk-math-keyboard')?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('works on a component with a single event', () => {
    const host = mount();
    const handler = vi.fn();
    rendered(host, <LkMath expression="1/2" onLkMarkActivate={handler} />);
    host
      .querySelector('lk-math')
      ?.dispatchEvent(new CustomEvent('lk-mark-activate', { detail: { id: 'a' } }));
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

describe('className', () => {
  it('keeps the classes the component sets on itself when className changes', async () => {
    const host = mount();
    const view = rendered(host, <LkButton className="one two">Go</LkButton>);
    const el = host.querySelector('lk-button') as HTMLElement;
    await hydrated(el);
    expect([...el.classList]).toEqual(expect.arrayContaining(['one', 'two', 'hydrated']));
    view.update(<LkButton className="two three">Go</LkButton>);
    expect(el.classList.contains('hydrated')).toBe(true);
    expect(el.classList.contains('one')).toBe(false);
    expect(el.classList.contains('two')).toBe(true);
    expect(el.classList.contains('three')).toBe(true);
    view.update(<LkButton>Go</LkButton>);
    expect(el.classList.contains('hydrated')).toBe(true);
    expect(el.classList.contains('two')).toBe(false);
  });

  it('adds a className that was not there at the first render', async () => {
    const host = mount();
    const view = rendered(host, <LkButton>Go</LkButton>);
    const el = host.querySelector('lk-button') as HTMLElement;
    await hydrated(el);
    view.update(<LkButton className="late">Go</LkButton>);
    expect(el.classList.contains('late')).toBe(true);
    expect(el.classList.contains('hydrated')).toBe(true);
  });
});

describe('ref', () => {
  it('is the element, as an object ref and as a callback ref', () => {
    const host = mount();
    const object = createRef<ComponentRef<typeof LkInput>>();
    const callback = vi.fn();
    const view = rendered(
      host,
      <>
        <LkInput label="A" ref={object} />
        <LkInput label="B" ref={callback} />
      </>,
    );
    expect(object.current).toBe(host.querySelectorAll('lk-input')[0]);
    expect(callback).toHaveBeenCalledWith(host.querySelectorAll('lk-input')[1]);
    view.unmount();
    expect(object.current).toBeNull();
    expect(callback).toHaveBeenLastCalledWith(null);
  });
});

describe('React StrictMode', () => {
  it('registers one listener per event, so a handler runs once', () => {
    const host = mount();
    const handler = vi.fn();
    rendered(
      host,
      <StrictMode>
        <LkInput label="Name" className="a" onChange={handler} />
      </StrictMode>,
    );
    const el = host.querySelector('lk-input') as HTMLElement;
    el.dispatchEvent(new CustomEvent('change', { detail: 'x' }));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(el.classList.contains('a')).toBe(true);
  });
});

describe('server rendering', () => {
  const ui = (
    <LkInput label="Name" value="Ada" required className="wide" onChange={() => {}}>
      <span slot="hint">Hint</span>
    </LkInput>
  );

  it('renders the plain tag with attributes and class, and no handlers', () => {
    const html = renderToString(ui);
    expect(html).toMatch(/^<lk-input /);
    expect(html).toContain('label="Name"');
    expect(html).toContain('class="wide"');
    expect(html).toContain('<span slot="hint">Hint</span>');
    expect(html).not.toMatch(/onchange/i);
  });

  it('hydrates that markup without a warning, and then the handler works', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handler = vi.fn();
    const host = mount();
    host.innerHTML = renderToString(
      <LkInput label="Name" value="Ada" className="wide" onChange={handler}>
        <span slot="hint">Hint</span>
      </LkInput>,
    );
    const root = hydrateRoot(
      host,
      <LkInput label="Name" value="Ada" className="wide" onChange={handler}>
        <span slot="hint">Hint</span>
      </LkInput>,
    );
    const el = host.querySelector('lk-input') as HTMLElement & { value: string };
    await hydrated(el);
    expect(error).not.toHaveBeenCalled();
    expect(el.value).toBe('Ada');
    el.dispatchEvent(new CustomEvent('change', { detail: 'x' }));
    expect(handler).toHaveBeenCalledTimes(1);
    flushSync(() => root.unmount());
  });
});
