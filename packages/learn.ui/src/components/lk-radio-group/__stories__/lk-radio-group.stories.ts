import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';

interface Args {
  label: string;
  hint: string;
  error: string;
  direction: 'vertical' | 'horizontal';
  disabled: boolean;
  required: boolean;
  invalid: boolean;
}

const options = () => html`
  <lk-radio value="half" label="1/2"></lk-radio>
  <lk-radio value="third" label="1/3"></lk-radio>
  <lk-radio value="quarter" label="1/4"></lk-radio>`;

const meta: Meta<Args> = {
  title: 'Components/Forms/Radio group',
  tags: ['autodocs'],
  component: 'lk-radio-group',
  parameters: {
    docs: {
      description: {
        component:
          'Exactly one option can be selected. The group provides the radio behavior: a single tab stop (the selected option, or the first while none is selected) and arrow keys that move the selection, wrap around and skip disabled options.',
      },
    },
  },
  argTypes: { direction: { control: 'inline-radio', options: ['vertical', 'horizontal'] } },
  args: {
    label: 'Which fraction is largest?',
    hint: '',
    error: '',
    direction: 'vertical',
    disabled: false,
    required: false,
    invalid: false,
  },
  render: (a) => html`<lk-radio-group
    label=${a.label}
    hint=${a.hint}
    error=${a.error}
    direction=${a.direction}
    ?disabled=${a.disabled}
    ?required=${a.required}
    ?invalid=${a.invalid}
  >${options()}</lk-radio-group>`,
};
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {};
export const WithHint: Story = { args: { hint: 'Pick one answer' } };
export const Required: Story = { args: { required: true, hint: 'Pick one answer' } };
export const WithError: Story = { args: { error: 'Choose an answer to continue' } };
export const Disabled: Story = { args: { disabled: true } };
export const ReadOnly: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A read-only group keeps its selection (it is still submitted) and is announced as read-only. The arrow keys no longer change it.',
      },
    },
  },
  render: () =>
    html`<lk-radio-group label="Your teacher's answer" value="third" readonly hint="Set by your teacher">${options()}</lk-radio-group>`,
};
export const Horizontal: Story = { args: { direction: 'horizontal' } };

export const WithValue: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Set `value` to select an option by its `value`. `change` carries the selected value.',
      },
    },
  },
  render: () => {
    const onChange = (ev: Event) => {
      const out = (ev.currentTarget as HTMLElement).parentElement?.querySelector(
        'output',
      ) as HTMLOutputElement;
      out.textContent = JSON.stringify((ev as CustomEvent<string>).detail);
    };
    return html`<div>
      <lk-radio-group label="Which fraction is largest?" value="third" @change=${onChange}>${options()}</lk-radio-group>
      <output style="display:block;margin-top:var(--lk-space-3);font-family:var(--lk-font-mono);color:var(--lk-color-text)">"third"</output>
    </div>`;
  },
};

export const WithHintsAndDisabledOption: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Options can carry their own hint. The arrow keys skip the disabled option.',
      },
    },
  },
  render: () => html`<lk-radio-group label="How would you like to practice?">
    <lk-radio value="timed" label="Timed" hint="Ten questions against the clock"></lk-radio>
    <lk-radio value="relaxed" label="Relaxed" hint="No timer, hints allowed"></lk-radio>
    <lk-radio value="duel" label="Duel" hint="Coming soon" disabled></lk-radio>
    <lk-radio value="review" label="Review mistakes" hint="Only questions you got wrong"></lk-radio>
  </lk-radio-group>`,
};

export const InAForm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The selected radio submits its `value` under the group `name`. A required group blocks the submit until an option is selected, and `form.reset()` clears the selection.',
      },
    },
  },
  render: () => {
    const onSubmit = (ev: SubmitEvent) => {
      ev.preventDefault();
      const form = ev.currentTarget as HTMLFormElement;
      const out = form.querySelector('output') as HTMLOutputElement;
      out.textContent = JSON.stringify(Object.fromEntries(new FormData(form)));
    };
    return html`<form @submit=${onSubmit}>
      <lk-stack gap="4">
        <lk-radio-group name="answer" label="Which fraction is largest?" required hint="Pick one answer">${options()}</lk-radio-group>
        <lk-stack direction="horizontal" gap="2">
          <lk-button type="submit">Submit</lk-button>
          <lk-button type="reset" variant="secondary">Reset</lk-button>
        </lk-stack>
        <output style="font-family:var(--lk-font-mono);color:var(--lk-color-text)"></output>
      </lk-stack>
    </form>`;
  },
};
