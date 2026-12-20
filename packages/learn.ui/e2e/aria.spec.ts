import { expect, test } from '@playwright/test';
import { openStory } from './helpers';

// The accessibility tree of each component, as assistive technology sees it: role, accessible name,
// description and state. (Playwright computes these itself, so they are comparable across browsers.)

test.describe('lk-input and lk-textarea', () => {
  test('are textboxes named by their label', async ({ page }) => {
    await openStory(page, 'components-forms-input--playground');
    await expect(page.getByRole('textbox', { name: 'Your answer' })).toBeVisible();
    await openStory(page, 'components-forms-textarea--playground');
    await expect(page.getByRole('textbox', { name: 'Explain your reasoning' })).toBeVisible();
  });

  test('are described by their hint', async ({ page }) => {
    await openStory(page, 'components-forms-input--with-hint');
    await expect(page.getByRole('textbox', { name: 'Fraction' })).toHaveAccessibleDescription(
      'Write it as a/b, for example 3/4',
    );
    await openStory(page, 'components-forms-textarea--with-hint');
    await expect(page.getByRole('textbox')).toHaveAccessibleDescription(
      'Show each step of your calculation',
    );
  });

  test('are invalid, and described by the error, when they have one', async ({ page }) => {
    await openStory(page, 'components-forms-input--with-error');
    const input = page.getByRole('spinbutton', { name: 'Answer' });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('Enter a number');
    await openStory(page, 'components-forms-textarea--with-error');
    const area = page.getByRole('textbox');
    await expect(area).toHaveAttribute('aria-invalid', 'true');
    await expect(area).toHaveAccessibleDescription('Write at least one full sentence');
  });

  test('expose required, disabled and read-only states', async ({ page }) => {
    await openStory(page, 'components-forms-input--required');
    await expect(page.getByRole('textbox', { name: /Name/ })).toHaveJSProperty('required', true);
    await openStory(page, 'components-forms-input--disabled');
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeDisabled();
    await openStory(page, 'components-forms-input--read-only');
    await expect(page.getByRole('textbox', { name: 'Student ID' })).toHaveAttribute('readonly', '');
  });
});

test.describe('lk-checkbox and lk-checkbox-group', () => {
  test('are checkboxes named by their label, with their checked state', async ({ page }) => {
    await openStory(page, 'components-forms-checkbox--checked');
    await expect(page.getByRole('checkbox', { name: 'Show hints while I practice' })).toBeChecked();
  });

  test('expose the mixed state', async ({ page }) => {
    await openStory(page, 'components-forms-checkbox--indeterminate');
    await expect(page.getByRole('checkbox', { name: 'Select all topics' })).toBeChecked({
      indeterminate: true,
    });
  });

  test('are invalid, and described by the error, when they have one', async ({ page }) => {
    await openStory(page, 'components-forms-checkbox--with-error');
    const box = page.getByRole('checkbox', { name: 'I accept the terms' });
    await expect(box).toHaveAttribute('aria-invalid', 'true');
    await expect(box).toHaveAccessibleDescription('You need to accept to continue');
  });

  test('expose required and read-only states', async ({ page }) => {
    await openStory(page, 'components-forms-checkbox--required');
    await expect(page.getByRole('checkbox')).toHaveJSProperty('required', true);
    await openStory(page, 'components-forms-checkbox--read-only');
    await expect(page.getByRole('checkbox')).toHaveAttribute('aria-readonly', 'true');
  });

  test('are a named group of checkboxes', async ({ page }) => {
    await openStory(page, 'components-forms-checkbox-group--playground');
    await expect(page.getByRole('group', { name: 'Topics to practice' })).toBeVisible();
    // The checkboxes are slotted light-DOM children, so look at the whole tree below the group.
    await expect(page.locator('lk-checkbox-group')).toMatchAriaSnapshot(`
      - group "Topics to practice":
        - checkbox "Fractions"
        - checkbox "Decimals"
        - checkbox "Percentages"
    `);
  });

  test('describe the group by its hint', async ({ page }) => {
    await openStory(page, 'components-forms-checkbox-group--with-hint');
    await expect(
      page.getByRole('group', { name: 'Topics to practice' }),
    ).toHaveAccessibleDescription('Choose as many as you like');
  });
});

test.describe('lk-radio and lk-radio-group', () => {
  test('are a named radiogroup of radios', async ({ page }) => {
    await openStory(page, 'components-forms-radio-group--playground');
    await expect(
      page.getByRole('radiogroup', { name: 'Which fraction is largest?' }),
    ).toBeVisible();
    await expect(page.locator('lk-radio-group')).toMatchAriaSnapshot(`
      - radiogroup "Which fraction is largest?":
        - radio "1/2"
        - radio "1/3"
        - radio "1/4"
    `);
  });

  test('describe the group by its hint', async ({ page }) => {
    await openStory(page, 'components-forms-radio-group--with-hint');
    await expect(page.getByRole('radiogroup')).toHaveAccessibleDescription('Pick one answer');
  });

  test('announce a required group as required', async ({ page }) => {
    await openStory(page, 'components-forms-radio-group--required');
    await expect(page.getByRole('radiogroup')).toHaveAttribute('aria-required', 'true');
  });

  test('announce a read-only group as read-only, on the group and not on its radios', async ({
    page,
  }) => {
    await openStory(page, 'components-forms-radio-group--read-only');
    await expect(page.getByRole('radiogroup')).toHaveAttribute('aria-readonly', 'true');
    // ARIA allows aria-readonly on a radiogroup but not on a radio.
    for (const radio of await page.getByRole('radio').all()) {
      await expect(radio).not.toHaveAttribute('aria-readonly', /.*/);
    }
    await expect(page.getByRole('radio', { name: '1/3' })).toBeChecked();
  });

  test('expose the invalid state of every radio when the group has an error', async ({ page }) => {
    await openStory(page, 'components-forms-radio-group--with-error');
    for (const radio of await page.getByRole('radio').all()) {
      await expect(radio).toHaveAttribute('aria-invalid', 'true');
    }
    await expect(page.getByRole('radiogroup')).toHaveAccessibleDescription(
      'Choose an answer to continue',
    );
  });

  test('describe an option by its own hint', async ({ page }) => {
    await openStory(page, 'components-forms-radio-group--with-hints-and-disabled-option');
    await expect(page.getByRole('radio', { name: /Timed/ })).toHaveAccessibleDescription(
      'Ten questions against the clock',
    );
    await expect(page.getByRole('radio', { name: /Duel/ })).toBeDisabled();
  });
});

test.describe('lk-select', () => {
  test('is a combobox named by its label, with its selected option', async ({ page }) => {
    await openStory(page, 'components-forms-select--with-value');
    await expect(page.getByRole('combobox', { name: 'Which fraction is largest?' })).toHaveValue(
      'third',
    );
  });

  test('exposes its options, and groups', async ({ page }) => {
    await openStory(page, 'components-forms-select--with-groups');
    // Four options in two groups. The blank placeholder option is hidden, so it is not exposed.
    await expect(page.getByRole('combobox', { name: 'Topic' }).getByRole('option')).toHaveCount(4);
    // (Playwright does not expose <optgroup> as a role, so check the rendered groups in the DOM.
    // `select optgroup` skips the author's own light-DOM optgroups.)
    await expect(page.locator('lk-select select optgroup')).toHaveCount(2);
  });

  test('is required, invalid and described when it has those', async ({ page }) => {
    await openStory(page, 'components-forms-select--required');
    await expect(page.getByRole('combobox')).toHaveJSProperty('required', true);
    await openStory(page, 'components-forms-select--with-error');
    const select = page.getByRole('combobox');
    await expect(select).toHaveAttribute('aria-invalid', 'true');
    await expect(select).toHaveAccessibleDescription('Choose an answer to continue');
  });
});

test.describe('lk-heading', () => {
  test('exposes each level as a heading of that level', async ({ page }) => {
    await openStory(page, 'components-typography-heading--levels');
    for (const level of [1, 2, 3, 4, 5, 6]) {
      await expect(page.getByRole('heading', { level })).toHaveCount(1);
    }
  });

  test('keeps the semantic level when only the visual size changes', async ({ page }) => {
    await openStory(page, 'components-typography-heading--independent-size');
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(7);
  });
});

test.describe('utility classes', () => {
  test('keep visually hidden content available to assistive technology', async ({ page }) => {
    await openStory(page, 'utilities--visually-hidden');
    await expect(page.getByRole('button', { name: 'Close dialog' })).toHaveCount(1);
  });
});
