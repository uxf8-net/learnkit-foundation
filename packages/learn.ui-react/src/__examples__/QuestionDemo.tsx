import { LkButton, LkCard, LkMath, LkMathInput, LkSelect } from '@uxf8/learn.ui-react';
import { type ComponentRef, type FormEvent, useRef, useState } from 'react';

/** A question with an answer field, a check button and a setting, written with the React wrappers. */
export function QuestionDemo() {
  const field = useRef<ComponentRef<typeof LkMathInput>>(null);
  const [keyboard, setKeyboard] = useState('auto');
  const [verdict, setVerdict] = useState('');

  const check = (event: FormEvent) => {
    event.preventDefault();
    const answer = (field.current?.value ?? '').replace(/\s/g, '');
    setVerdict(
      answer === '5/6' ? 'Right.' : 'Not yet: bring both fractions to the same denominator.',
    );
  };

  return (
    <LkCard variant="outlined">
      <form onSubmit={check} noValidate style={{ display: 'grid', gap: 'var(--lk-space-4)' }}>
        <LkMath display="block" expression="1/2 + 1/3" locale="en" />
        <LkMathInput
          ref={field}
          label="Your answer"
          name="answer"
          locale="en"
          keyboard={keyboard as 'auto' | 'always' | 'never'}
        />
        <LkSelect
          label="Math keyboard"
          value={keyboard}
          onChange={(event) => setKeyboard(event.currentTarget.value)}
        >
          <option value="auto">When needed</option>
          <option value="always">Always</option>
          <option value="never">Never</option>
        </LkSelect>
        <LkButton type="submit" variant="primary">
          Check
        </LkButton>
        <p role="status">{verdict}</p>
      </form>
    </LkCard>
  );
}
