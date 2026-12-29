import { type Preview, setCustomElementsManifest } from '@storybook/web-components-vite';
// The components' documentation (description, properties, slots, parts, CSS properties), generated from
// the JSDoc of the sources by `stencil build` (see stencil.config.ts). It fills the autodocs pages.
import customElements from '../../../packages/learn.ui/.docs/custom-elements.json';
// Design tokens (--lk-* custom properties) for every story and docs page.
import '../../../packages/learn.ui/src/global/global.scss';

/** Boolean attributes of the components, serialized by the DOM as `name=""`. */
const BOOLEAN_ATTRIBUTE =
  /\s(disabled|readonly|required|invalid|checked|indeterminate|selected|hidden|wrap|fluid)=""/g;

/** The categories of the custom elements manifest that only document, with no control. */
const DOCUMENTATION_ONLY = new Set(['slots', 'css custom properties', 'css shadow parts']);

setCustomElementsManifest(customElements);

const preview: Preview = {
  parameters: {
    controls: { expanded: true },
    a11y: {
      config: {
        rules: [
          {
            // `lk-math` typesets operators and symbols (`−`, `∑`, `∫`) as MathML `<mo>`. axe can't
            // judge the contrast of an element whose only text is a symbol, so it reports each one
            // as "needs review" ("Element content contains only non-text characters"), which a
            // formula can't avoid. Skipping `<mo>` loses no check: operators take the same color as
            // the letters and digits (`<mi>`, `<mn>`) beside them, and those are still judged.
            id: 'color-contrast',
            selector: ':not(mo)',
          },
        ],
      },
    },
    docs: {
      source: {
        type: 'dynamic',
        language: 'html',
        // The Code panel shows the rendered markup; write boolean attributes the way a person would
        // (`required`, not `required=""`).
        transform: (code: string) => code.replace(BOOLEAN_ATTRIBUTE, ' $1'),
      },
    },
  },
  globalTypes: {
    theme: {
      description: 'Color theme',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  // Slots, CSS custom properties and shadow parts are documented in the Controls table, but they are not
  // arguments a story can set: no control for them (it would only show a useless "Set object" button).
  argTypesEnhancers: [
    ({ argTypes }) =>
      Object.fromEntries(
        Object.entries(argTypes).map(([name, argType]) => [
          name,
          DOCUMENTATION_ONLY.has(argType.table?.category ?? '')
            ? { ...argType, control: false }
            : argType,
        ]),
      ),
  ],
  initialGlobals: { theme: 'light' },
  decorators: [
    (story, context) => {
      // Dark theme overrides semantic color tokens via [data-theme="dark"] (see global.scss).
      document.documentElement.dataset.theme = String(context.globals.theme ?? 'light');
      document.body.style.background = 'var(--lk-color-surface)';
      document.body.style.color = 'var(--lk-color-text)';
      return story();
    },
  ],
};

export default preview;
