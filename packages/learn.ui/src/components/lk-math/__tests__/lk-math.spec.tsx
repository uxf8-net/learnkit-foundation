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

  describe('marks', () => {
    const marked = 'x = (-b +- sqrt(@disc(b^2 - 4ac))) / @den(2a)';
    const markEls = (root: HTMLElement) =>
      [...(root.shadowRoot?.querySelectorAll('[data-mark]') ?? [])] as HTMLElement[];
    const buttons = (root: HTMLElement) =>
      [...(root.shadowRoot?.querySelectorAll('button') ?? [])] as HTMLElement[];

    it('draws them, looking and sounding like the formula without them', async () => {
      const { root } = await render(<lk-math expression={marked} />);
      expect(markEls(root).map((el) => el.getAttribute('data-mark'))).toEqual(['disc', 'den']);
      expect(markEls(root).every((el) => el.getAttribute('part') === 'mark')).toBe(true);
      const plain = await render(<lk-math expression="x = (-b +- sqrt(b^2 - 4ac)) / (2a)" />);
      expect(part(root, 'math')?.getAttribute('aria-label')).toBe(
        part(plain.root, 'math')?.getAttribute('aria-label'),
      );
      expect(buttons(root)).toHaveLength(0);
    });

    describe('highlight', () => {
      it('lights the marks it names, as a string', async () => {
        const { root } = await render(<lk-math expression={marked} highlight="disc" />);
        const [disc, den] = markEls(root) as [HTMLElement, HTMLElement];
        expect(disc.classList.contains('lit')).toBe(true);
        expect(disc.getAttribute('data-tone')).toBe('accent');
        expect(disc.getAttribute('part')).toBe('mark mark-highlighted');
        expect(den.classList.contains('lit')).toBe(false);
        expect(den.hasAttribute('data-tone')).toBe(false);
      });

      it('takes an array, and ids separated by commas or spaces', async () => {
        const array = await render(<lk-math expression={marked} highlight={['disc', 'den']} />);
        expect(markEls(array.root).every((el) => el.classList.contains('lit'))).toBe(true);
        const commas = await render(<lk-math expression={marked} highlight="disc, den" />);
        expect(markEls(commas.root).every((el) => el.classList.contains('lit'))).toBe(true);
      });

      it.each(['accent', 'success', 'warning', 'error', 'info', 'muted'])(
        'gives a mark the tone %s',
        async (tone) => {
          const { root } = await render(<lk-math expression={marked} highlight={`den:${tone}`} />);
          expect(markEls(root)[1]?.getAttribute('data-tone')).toBe(tone);
        },
      );

      it('lights every mark that has the id', async () => {
        const { root } = await render(<lk-math expression="@x(a) + @x(b) + @y(c)" highlight="x" />);
        expect(markEls(root).map((el) => el.classList.contains('lit'))).toEqual([
          true,
          true,
          false,
        ]);
      });

      it('ignores an id that no mark has', async () => {
        const { root } = await render(<lk-math expression={marked} highlight="nobody" />);
        expect(markEls(root).some((el) => el.classList.contains('lit'))).toBe(false);
        expect(warn).not.toHaveBeenCalled();
      });

      it('warns about an entry it cannot read, once, and lights the rest', async () => {
        const { root, setProps } = await render(
          <lk-math expression={marked} highlight="disc:pink den" />,
        );
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]?.[0]).toContain('"disc:pink"');
        expect(markEls(root).map((el) => el.classList.contains('lit'))).toEqual([false, true]);
        await setProps({ label: 'something' });
        expect(warn).toHaveBeenCalledTimes(1);
      });

      it('changes with the prop without drawing the formula again', async () => {
        const { root, setProps } = await render(<lk-math expression={marked} highlight="disc" />);
        const [disc, den] = markEls(root) as [HTMLElement, HTMLElement];
        await setProps({ highlight: 'den:success' });
        // The same elements: only the classes moved.
        expect(markEls(root)[0]).toBe(disc);
        expect(disc.classList.contains('lit')).toBe(false);
        expect(den.classList.contains('lit')).toBe(true);
        expect(den.getAttribute('data-tone')).toBe('success');
        await setProps({ highlight: undefined });
        expect(den.classList.contains('lit')).toBe(false);
      });

      it('is painted again when the expression changes', async () => {
        const { root, setProps } = await render(<lk-math expression="@a(x) + y" highlight="a" />);
        await setProps({ expression: '@a(z) + @b(y)' });
        expect(markEls(root).map((el) => el.classList.contains('lit'))).toEqual([true, false]);
      });

      it('is said in the spoken form, in the language of the formula', async () => {
        const en = await render(<lk-math expression="x = @m(2a)" highlight="m" />);
        expect(part(en.root, 'math')?.getAttribute('aria-label')).toBe(
          'x equals highlighted: 2 a, end highlighted',
        );
        const de = await render(<lk-math expression="x = @m(2a)" highlight="m" locale="de" />);
        expect(part(de.root, 'math')?.getAttribute('aria-label')).toBe(
          'x gleich hervorgehoben: 2 a, Ende hervorgehoben',
        );
      });

      it('leaves a custom label alone', async () => {
        const { root } = await render(
          <lk-math expression="x = @m(2a)" highlight="m" label="the line" />,
        );
        expect(part(root, 'math')?.getAttribute('aria-label')).toBe('the line');
      });
    });

    describe('interactive', () => {
      const listen = (root: HTMLElement) => {
        const events: CustomEvent[] = [];
        root.addEventListener('lk-mark-activate', (event) => events.push(event as CustomEvent));
        return events;
      };

      it('is off by default, and then a click fires nothing and there are no buttons', async () => {
        const { root } = await render(<lk-math expression={marked} />);
        expect(root.hasAttribute('interactive')).toBe(false);
        const events = listen(root);
        markEls(root)[0]?.click();
        expect(events).toHaveLength(0);
        expect(buttons(root)).toHaveLength(0);
      });

      it('reflects to an attribute', async () => {
        const { root, setProps } = await render(<lk-math expression={marked} interactive />);
        expect(root.hasAttribute('interactive')).toBe(true);
        await setProps({ interactive: false });
        expect(root.hasAttribute('interactive')).toBe(false);
      });

      it('adds a group of buttons, named by what the marks say', async () => {
        const { root } = await render(<lk-math expression={marked} interactive />);
        expect(root.shadowRoot?.querySelector('fieldset')?.getAttribute('aria-label')).toBe(
          'Parts of the formula',
        );
        expect(buttons(root).map((b) => b.textContent)).toEqual(['b squared minus 4 a c', '2 a']);
      });

      it('names the group and the buttons in the language of the formula', async () => {
        const { root } = await render(<lk-math expression="@m(x^2)" interactive locale="de" />);
        expect(root.shadowRoot?.querySelector('fieldset')?.getAttribute('aria-label')).toBe(
          'Teile der Formel',
        );
        expect(buttons(root)[0]?.textContent).toBe('x zum Quadrat');
      });

      it('keeps the formula as one named math element, with the drawing hidden', async () => {
        const { root } = await render(<lk-math expression={marked} interactive />);
        expect(part(root, 'math')?.getAttribute('role')).toBe('math');
        expect(part(root, 'math')?.querySelector('[aria-hidden="true"]')).not.toBeNull();
        expect(part(root, 'math')?.querySelector('button')).toBeNull();
      });

      it('fires lk-mark-activate with what the page needs when a mark is clicked', async () => {
        const { root } = await render(<lk-math expression={marked} interactive />);
        const events = listen(root);
        markEls(root)[0]?.click();
        expect(events).toHaveLength(1);
        expect(events[0]?.detail).toEqual({
          id: 'disc',
          source: 'b^2 - 4ac',
          spoken: 'b squared minus 4 a c',
          origin: 'pointer',
        });
      });

      it('fires the same event, with the keyboard as origin, from a button', async () => {
        const { root } = await render(<lk-math expression={marked} interactive />);
        const events = listen(root);
        buttons(root)[1]?.click();
        expect(events[0]?.detail).toEqual({
          id: 'den',
          source: '2a',
          spoken: '2 a',
          origin: 'keyboard',
        });
      });

      it('bubbles out of the shadow root', async () => {
        const { root } = await render(<lk-math expression={marked} interactive />);
        const seen: string[] = [];
        document.body.addEventListener('lk-mark-activate', () => seen.push('body'));
        root.shadowRoot?.querySelector<HTMLElement>('button')?.click();
        expect(seen).toEqual(['body']);
      });

      it('takes the innermost mark for a click on a nested one', async () => {
        const { root } = await render(<lk-math expression="@outer(x + @inner(y))" interactive />);
        const events = listen(root);
        markEls(root)[1]?.click();
        expect(events.map((e) => e.detail.id)).toEqual(['inner']);
        // The outer mark, and what it holds, is reachable by its button.
        expect(buttons(root).map((b) => b.textContent)).toEqual(['x plus y', 'y']);
      });

      describe('a click beside a mark', () => {
        /** Gives each mark a box, as a browser would have laid out, and clicks at a point. */
        async function clickAt(
          x: number,
          y: number,
          boxes: Array<[number, number, number, number]>,
        ) {
          const { root } = await render(<lk-math expression="@a(p) + @b(q) + r" interactive />);
          const events = listen(root);
          markEls(root).forEach((element, i) => {
            const [left, top, right, bottom] = boxes[i] as [number, number, number, number];
            element.getBoundingClientRect = () =>
              ({ left, top, right, bottom, width: right - left, height: bottom - top }) as DOMRect;
          });
          root.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));
          return events.map((e) => e.detail.id);
        }

        const BOXES: Array<[number, number, number, number]> = [
          [0, 0, 10, 10],
          [40, 0, 50, 10],
        ];

        it('goes to a mark within a few pixels, the nearest one', async () => {
          expect(await clickAt(14, 5, BOXES)).toEqual(['a']);
          expect(await clickAt(36, 5, BOXES)).toEqual(['b']);
          // Diagonally: the distance counts, not the horizontal gap alone.
          expect(await clickAt(17, 17, BOXES)).toEqual([]);
          expect(await clickAt(13, 13, BOXES)).toEqual(['a']);
        });

        it('goes to no mark when none is near', async () => {
          expect(await clickAt(25, 5, BOXES)).toEqual([]);
          expect(await clickAt(25, 40, BOXES)).toEqual([]);
        });

        it('goes to the later mark when two are as near', async () => {
          expect(
            await clickAt(25, 5, [
              [0, 0, 20, 10],
              [30, 0, 50, 10],
            ]),
          ).toEqual(['b']);
        });
      });

      it('has a button for each place of a repeated id, all firing that id', async () => {
        const { root } = await render(<lk-math expression="@x(a) + @x(b)" interactive />);
        const events = listen(root);
        for (const button of buttons(root)) button.click();
        expect(events.map((e) => e.detail.id)).toEqual(['x', 'x']);
        expect(events.map((e) => e.detail.source)).toEqual(['a', 'b']);
      });

      it('shows the focus of a button on its mark', async () => {
        const { root } = await render(<lk-math expression={marked} interactive />);
        const [disc, den] = markEls(root) as [HTMLElement, HTMLElement];
        const [first, second] = buttons(root) as [HTMLElement, HTMLElement];
        first.dispatchEvent(new FocusEvent('focus'));
        expect(disc.classList.contains('focus')).toBe(true);
        expect(den.classList.contains('focus')).toBe(false);
        second.dispatchEvent(new FocusEvent('focus'));
        expect(disc.classList.contains('focus')).toBe(false);
        expect(den.classList.contains('focus')).toBe(true);
        second.dispatchEvent(new FocusEvent('blur'));
        expect(den.classList.contains('focus')).toBe(false);
      });

      it('keeps the focus ring through a change of highlight', async () => {
        const { root, setProps } = await render(<lk-math expression={marked} interactive />);
        buttons(root)[0]?.dispatchEvent(new FocusEvent('focus'));
        await setProps({ highlight: 'den' });
        expect(markEls(root)[0]?.classList.contains('focus')).toBe(true);
      });

      it('has nothing to activate without marks, and nothing for an unreadable expression', async () => {
        const plain = await render(<lk-math expression="x^2" interactive />);
        expect(plain.root.shadowRoot?.querySelector('fieldset')).toBeNull();
        const broken = await render(<lk-math expression="x +" interactive />);
        expect(broken.root.shadowRoot?.querySelector('fieldset')).toBeNull();
      });

      it('drops the buttons when it is turned off', async () => {
        const { root, setProps } = await render(<lk-math expression={marked} interactive />);
        await setProps({ interactive: false });
        expect(buttons(root)).toHaveLength(0);
        const events = listen(root);
        markEls(root)[0]?.click();
        expect(events).toHaveLength(0);
      });
    });
  });
});
