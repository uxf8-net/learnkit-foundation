import type { Preview } from '@storybook/web-components-vite';
// Design tokens (--lk-* custom properties) for every story and docs page.
import '../src/global/global.scss';

const preview: Preview = {
  parameters: {
    controls: { expanded: true },
  },
};

export default preview;
