import { expect, test } from '@playwright/test';
import {
  disableFormWithFieldset,
  formState,
  openStory,
  submitCount,
  trackSubmits,
} from './helpers';

// Form-associated behavior of the form controls, in every browser: values are submitted, constraint
// validation blocks an invalid submit, reset restores the initial state, and a disabled fieldset
// disables the controls. Unit tests can't cover this (no ElementInternals in the test DOM).

const submit = (page: import('@playwright/test').Page) =>
  page.getByRole('button', { name: 'Submit' }).click();
const reset = (page: import('@playwright/test').Page) =>
  page.getByRole('button', { name: 'Reset' }).click();

test.describe('lk-input in a form', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'components-forms-input--in-a-form');
    await trackSubmits(page);
  });

  test('blocks the submit while a required field is empty', async ({ page }) => {
    expect((await formState(page)).valid).toBe(false);
    await submit(page);
    expect(await submitCount(page)).toBe(0);
  });

  test('validates the built-in type of the field', async ({ page }) => {
    await page.getByLabel('Email').fill('not-an-email');
    expect((await formState(page)).valid).toBe(false);
    await page.getByLabel('Email').fill('ada@example.com');
    expect((await formState(page)).valid).toBe(true);
  });

  test('submits the values under their names', async ({ page }) => {
    await page.getByLabel('Email').fill('ada@example.com');
    await submit(page);
    expect(await submitCount(page)).toBe(1);
    expect((await formState(page)).data).toEqual({ name: 'Ada', email: 'ada@example.com' });
  });

  test('restores the initial values on reset', async ({ page }) => {
    await page.getByLabel('Name').fill('Grace');
    await page.getByLabel('Email').fill('grace@example.com');
    await reset(page);
    await expect(page.getByLabel('Name')).toHaveValue('Ada');
    await expect(page.getByLabel('Email')).toHaveValue('');
    expect((await formState(page)).data).toEqual({ name: 'Ada', email: '' });
  });

  test('is disabled, and not submitted, inside a disabled fieldset', async ({ page }) => {
    await disableFormWithFieldset(page);
    await expect(page.getByLabel('Name')).toBeDisabled();
    expect((await formState(page)).data).toEqual({});
  });
});

test.describe('lk-textarea in a form', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'components-forms-textarea--in-a-form');
    await trackSubmits(page);
  });

  test('blocks the submit for an empty or too short value', async ({ page }) => {
    expect((await formState(page)).valid).toBe(false);
    await page.getByLabel('Your answer').fill('short');
    expect((await formState(page)).valid).toBe(false);
    await submit(page);
    expect(await submitCount(page)).toBe(0);
  });

  test('submits a multi-line value with its line break', async ({ page }) => {
    await page.getByLabel('Your answer').fill('Line one is here\nLine two follows');
    expect((await formState(page)).valid).toBe(true);
    await submit(page);
    expect(await submitCount(page)).toBe(1);
    const { answer } = (await formState(page)).data as { answer: string };
    // Browsers differ in whether a form-associated element's line break is normalised to CRLF.
    expect(answer.replace(/\r\n/g, '\n')).toBe('Line one is here\nLine two follows');
  });

  test('restores the initial value on reset', async ({ page }) => {
    await page.getByLabel('Your answer').fill('Something long enough');
    await reset(page);
    await expect(page.getByLabel('Your answer')).toHaveValue('');
  });
});

test.describe('lk-checkbox-group in a form', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'components-forms-checkbox-group--in-a-form');
    await trackSubmits(page);
  });

  test('requires at least one checkbox, and blocks the submit until then', async ({ page }) => {
    expect((await formState(page)).valid).toBe(false);
    await submit(page);
    expect(await submitCount(page)).toBe(0);
    await page.getByRole('checkbox', { name: 'Decimals' }).check();
    expect((await formState(page)).valid).toBe(true);
  });

  test('submits every checked value under the group name', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Fractions' }).check();
    await page.getByRole('checkbox', { name: 'Percentages' }).check();
    expect((await formState(page)).data).toEqual({ topics: ['fractions', 'percent'] });
  });

  test('requires a choice again after the last one is unchecked', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Decimals' }).check();
    await page.getByRole('checkbox', { name: 'Decimals' }).uncheck();
    expect((await formState(page)).valid).toBe(false);
  });

  test('clears every choice on reset, and requires one again', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Fractions' }).check();
    await reset(page);
    await expect(page.getByRole('checkbox', { name: 'Fractions' })).not.toBeChecked();
    expect(await formState(page)).toEqual({ valid: false, data: {} });
  });

  test('is disabled, and not submitted, inside a disabled fieldset', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Fractions' }).check();
    await disableFormWithFieldset(page);
    await expect(page.getByRole('checkbox', { name: 'Fractions' })).toBeDisabled();
    expect((await formState(page)).data).toEqual({});
  });
});

test.describe('lk-radio-group in a form', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'components-forms-radio-group--in-a-form');
    await trackSubmits(page);
  });

  test('requires a choice, and blocks the submit until one is made', async ({ page }) => {
    expect((await formState(page)).valid).toBe(false);
    await submit(page);
    expect(await submitCount(page)).toBe(0);
    await page.getByRole('radio', { name: '1/3' }).check();
    expect((await formState(page)).valid).toBe(true);
  });

  test('submits only the selected value', async ({ page }) => {
    await page.getByRole('radio', { name: '1/3' }).check();
    await page.getByRole('radio', { name: '1/4' }).check();
    await expect(page.getByRole('radio', { name: '1/3' })).not.toBeChecked();
    expect((await formState(page)).data).toEqual({ answer: 'quarter' });
    await submit(page);
    expect(await submitCount(page)).toBe(1);
  });

  test('clears the selection on reset, and requires a choice again', async ({ page }) => {
    await page.getByRole('radio', { name: '1/2' }).check();
    await reset(page);
    await expect(page.getByRole('radio', { name: '1/2' })).not.toBeChecked();
    expect(await formState(page)).toEqual({ valid: false, data: {} });
  });

  test('is disabled, and not submitted, inside a disabled fieldset', async ({ page }) => {
    await page.getByRole('radio', { name: '1/2' }).check();
    await disableFormWithFieldset(page);
    await expect(page.getByRole('radio', { name: '1/2' })).toBeDisabled();
    expect((await formState(page)).data).toEqual({});
  });
});

test.describe('lk-select in a form', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'components-forms-select--in-a-form');
    await trackSubmits(page);
  });

  test('requires a choice, and blocks the submit until one is made', async ({ page }) => {
    expect((await formState(page)).valid).toBe(false);
    await submit(page);
    expect(await submitCount(page)).toBe(0);
    await page.getByRole('combobox').selectOption('half');
    expect((await formState(page)).valid).toBe(true);
  });

  test('submits the chosen value', async ({ page }) => {
    await page.getByRole('combobox').selectOption('third');
    await submit(page);
    expect(await submitCount(page)).toBe(1);
    expect((await formState(page)).data).toEqual({ answer: 'third' });
  });

  test('shows the placeholder again after a reset', async ({ page }) => {
    await page.getByRole('combobox').selectOption('half');
    await reset(page);
    await expect(page.getByRole('combobox')).toHaveValue('');
    expect((await formState(page)).valid).toBe(false);
  });

  test('is disabled, and not submitted, inside a disabled fieldset', async ({ page }) => {
    await page.getByRole('combobox').selectOption('half');
    await disableFormWithFieldset(page);
    await expect(page.getByRole('combobox')).toBeDisabled();
    expect((await formState(page)).data).toEqual({});
  });
});
