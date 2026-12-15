import type { Preview } from '@storybook/web-components-vite';
// Design tokens (--lk-* custom properties) for every story and docs page.
import '../src/global/global.scss';

const preview: Preview = {
  parameters: {
    controls: { expanded: true },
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
