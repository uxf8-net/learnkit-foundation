import { h, render } from '@stencil/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../lk-math.tsx';

const part = (root: HTMLElement, name: string) =>
  root.shadowRoot?.querySelector(`[part="${name}"]`) as HTMLElement | null;
const mathml = (root: HTMLElement) => root.shadowRoot?.querySelector('math') as HTMLElement | null;

describe('lk-math', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  beforeEach(() => {
    warn.mockClear();
  });

  afterEach(() => {
    document.documentElement.removeAttribute('lang');
  });

  describe('rendering', () => {
    it('typesets the expression as MathML', async () => {
      const { root } = await render(<lk-math expression="x^2 + 1/2" />);
      const math = mathml(root);
      expect(math).not.toBeNull();
      expect(math?.querySelector('msup')).not.toBeNull();
      expect(math?.querySelector('mfrac')).not.toBeNull();
    });

    it('renders nothing for an empty or blank expression, without a warning', async () => {
      const empty = await render(<lk-math />);
      expect(mathml(empty.root)).toBeNull();
      expect(part(empty.root, 'raw')).toBeNull();
      const blank = await render(<lk-math expression="   " />);
      expect(mathml(blank.root)).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    });

    it('draws a new expression when it changes', async () => {
      const { root, setProps } = await render(<lk-math expression="x^2" />);
      expect(mathml(root)?.querySelector('msup')).not.toBeNull();
      await setProps({ expression: 'sqrt(x)' });
      expect(mathml(root)?.querySelector('msup')).toBeNull();
      expect(mathml(root)?.querySelector('msqrt')).not.toBeNull();
    });

    it('recovers when an invalid expression is corrected', async () => {
      const { root, setProps } = await render(<lk-math expression="x +" />);
      expect(part(root, 'raw')).not.toBeNull();
      await setProps({ expression: 'x + 1' });
      expect(part(root, 'raw')).toBeNull();
      expect(mathml(root)).not.toBeNull();
    });
  });

  describe('display', () => {
    it('is inline by default', async () => {
      const { root } = await render(<lk-math expression="x" />);
      expect(root.getAttribute('display')).toBe('inline');
      expect(mathml(root)?.getAttribute('display')).toBe('inline');
    });

    it('can be block, and follows when it changes', async () => {
      const { root, setProps } = await render(<lk-math expression="x" display="block" />);
      expect(root.getAttribute('display')).toBe('block');
      expect(mathml(root)?.getAttribute('display')).toBe('block');
      await setProps({ display: 'inline' });
      expect(mathml(root)?.getAttribute('display')).toBe('inline');
    });
  });

  describe('accessible name', () => {
    it('is the spoken form, on a math role', async () => {
      const { root } = await render(<lk-math expression="f(x) = x^2/2" />);
      const wrapper = part(root, 'math');
      expect(wrapper?.getAttribute('role')).toBe('math');
      expect(wrapper?.getAttribute('aria-label')).toBe('f of x equals x squared over 2');
    });

    it('hides the markup from assistive technology, so the formula is not read twice', async () => {
      const { root } = await render(<lk-math expression="x^2" />);
      expect(mathml(root)?.parentElement?.getAttribute('aria-hidden')).toBe('true');
    });

    it('can be replaced with label', async () => {
      const { root } = await render(<lk-math expression="E = m c^2" label="Einstein's equation" />);
      expect(part(root, 'math')?.getAttribute('aria-label')).toBe("Einstein's equation");
    });

    it('is in English when the page has no language', async () => {
      const { root } = await render(<lk-math expression="x^2" />);
      expect(part(root, 'math')?.getAttribute('aria-label')).toBe('x squared');
    });
  });

  describe('locale', () => {
    it('can be set', async () => {
      const { root, setProps } = await render(<lk-math expression="x^2" locale="de" />);
      expect(part(root, 'math')?.getAttribute('aria-label')).toBe('x zum Quadrat');
      await setProps({ locale: 'en' });
      expect(part(root, 'math')?.getAttribute('aria-label')).toBe('x squared');
    });

    it("defaults to the document's lang", async () => {
      document.documentElement.setAttribute('lang', 'de');
      const { root } = await render(<lk-math expression="x^2" />);
      expect(part(root, 'math')?.getAttribute('aria-label')).toBe('x zum Quadrat');
    });

    it('reads a regional lang as its language', async () => {
      document.documentElement.setAttribute('lang', 'de-AT');
      const { root } = await render(<lk-math expression="0.5" />);
      expect(part(root, 'math')?.getAttribute('aria-label')).toBe('0,5');
    });

    it('prefers the lang of the closest element that has one', async () => {
      document.documentElement.setAttribute('lang', 'en');
      const { root } = await render(
        <section lang="de">
          <lk-math expression="x^2" />
        </section>,
      );
      const math = root.querySelector('lk-math') as HTMLElement;
      expect(part(math, 'math')?.getAttribute('aria-label')).toBe('x zum Quadrat');
    });

    it('prefers locale over lang', async () => {
      document.documentElement.setAttribute('lang', 'de');
      const { root } = await render(<lk-math expression="x^2" locale="en" />);
      expect(part(root, 'math')?.getAttribute('aria-label')).toBe('x squared');
    });

    it('falls back to English for a language it has no words for', async () => {
      document.documentElement.setAttribute('lang', 'fr');
      const { root } = await render(<lk-math expression="x^2" />);
      expect(part(root, 'math')?.getAttribute('aria-label')).toBe('x squared');
    });
  });

  describe('an expression that cannot be read', () => {
    it('is shown as typed, with the reason', async () => {
      const { root } = await render(<lk-math expression="1 + * 2" />);
      const raw = part(root, 'raw');
      expect(raw?.textContent).toBe('1 + * 2');
      expect(raw?.getAttribute('title')).toBe('Unexpected "*" at position 4');
      expect(mathml(root)).toBeNull();
      expect(part(root, 'math')).toBeNull();
    });

    it('warns once, naming the formula', async () => {
      await render(<lk-math expression="x $ y" />);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(
        'lk-math: Unexpected character "$" at position 2 in "x $ y"',
      );
    });

    it('warns again for a new broken expression, but not for a re-render', async () => {
      const { setProps } = await render(<lk-math expression="x +" />);
      expect(warn).toHaveBeenCalledTimes(1);
      await setProps({ label: 'something' });
      expect(warn).toHaveBeenCalledTimes(1);
      await setProps({ expression: 'y -' });
      expect(warn).toHaveBeenCalledTimes(2);
    });
  });
});
