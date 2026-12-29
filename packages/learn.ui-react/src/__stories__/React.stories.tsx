import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { createRoot, type Root } from 'react-dom/client';
import { expect, userEvent, waitFor } from 'storybook/test';
import { QuestionDemo } from '../__examples__/QuestionDemo';
import source from '../__examples__/QuestionDemo.tsx?raw';

const meta: Meta = {
  title: 'React/Example',
  parameters: {
    // The Code panel shows the React source of the example (the real file), not the rendered markup.
    docs: { source: { code: source, language: 'tsx' } },
  },
};
export default meta;
type Story = StoryObj;

const roots = new WeakMap<HTMLElement, Root>();

export const Question: Story = {
  name: 'Question with a form field',
  parameters: {
    docs: {
      description: {
        story:
          'The components of `@uxf8/learn.ui-react` in a React tree: typed props, a typed `ref`, `onChange` on a form field.',
      },
    },
  },
  // The React tree is live: the answer goes in through the typed ref, the button submits the form.
  play: async ({ canvasElement }) => {
    // The components draw themselves a moment after they are in the page and are then marked `hydrated`.
    const drawn = (selector: string) =>
      waitFor(() => {
        const element = canvasElement.querySelector<HTMLElement>(selector);
        if (!element?.classList.contains('hydrated'))
          throw new Error(`${selector} is not drawn yet`);
        return element;
      });
    const field = (await drawn('lk-math-input')) as HTMLElement & { value: string };
    const button = await drawn('form lk-button');
    field.value = '5/6';
    await userEvent.click(button);
    await waitFor(() =>
      expect(canvasElement.querySelector('[role="status"]')?.textContent).toBe('Right.'),
    );
  },
  // This Storybook renders web components; the story mounts a React root of its own in a container.
  render: () => {
    const container = document.createElement('div');
    const root = createRoot(container);
    roots.set(container, root);
    root.render(<QuestionDemo />);
    return container;
  },
};
