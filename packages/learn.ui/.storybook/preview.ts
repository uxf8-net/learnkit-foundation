import type { Preview } from '@storybook/web-components-vite';
// Design tokens (--lk-* custom properties) for every story and docs page.
import '../src/global/global.scss';
// Register the built Stencil components (requires `stencil build`; the storybook scripts run it).
import { defineCustomElements } from '../loader';

defineCustomElements();

const preview: Preview = {
  parameters: {
    controls: { expanded: true },
  },
};

export default preview;
