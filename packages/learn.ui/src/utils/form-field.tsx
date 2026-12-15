import { type FunctionalComponent, h } from '@stencil/core';

// Building blocks shared by the form controls (lk-input, and later lk-textarea, lk-select, ...).
//
// Shared by composition, not inheritance: Stencil's per-file compiler (and therefore the test
// plugin) can't follow a component class that extends a base class from another file.

let counter = 0;

/** A unique DOM id, for linking labels, hints and errors to a control inside one shadow root. */
export function uniqueId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

/** Space-separated id list for `aria-describedby`, or `undefined` when there is nothing to reference. */
export function describedBy(ids: Array<string | false | undefined>): string | undefined {
  const list = ids.filter((id): id is string => typeof id === 'string' && id !== '');
  return list.length > 0 ? list.join(' ') : undefined;
}

/**
 * Re-dispatches `change` from the host of a form control, with the new value as `detail`
 * (a string for text fields, a boolean for a checkbox, an array for a group).
 *
 * Needed because the native `change` event doesn't cross the shadow boundary. Dispatched manually
 * rather than with `@Event`: Stencil warns about `@Event` names that collide with native events,
 * and the standard name is what consumers (and frameworks' `onChange`) expect from a form field.
 */
export function dispatchChange<T>(host: HTMLElement, value: T): void {
  host.dispatchEvent(new CustomEvent('change', { detail: value, bubbles: true, composed: true }));
}

/**
 * Drops `undefined` values, so optional props can be spread onto an element without setting
 * attributes (required under `exactOptionalPropertyTypes`).
 */
export function defined<T extends Record<string, unknown>>(
  props: T,
): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined)) as {
    [K in keyof T]?: Exclude<T[K], undefined>;
  };
}

type Constrainable = Pick<HTMLInputElement, 'validity' | 'validationMessage'>;

/**
 * Mirrors a control's validity onto its form-associated host, so the surrounding `<form>` blocks
 * submission and reports problems (`required`, `type="email"`, `pattern`, ...). An app-provided
 * `error` message always counts as invalid.
 */
export function syncValidity(
  internals: ElementInternals | undefined,
  control: Constrainable | undefined,
  error?: string,
): void {
  if (!internals?.setValidity) return;
  if (error) {
    internals.setValidity({ customError: true }, error, control as unknown as HTMLElement);
    return;
  }
  if (control?.validity && !control.validity.valid) {
    const { validity } = control;
    internals.setValidity(
      {
        valueMissing: validity.valueMissing,
        typeMismatch: validity.typeMismatch,
        patternMismatch: validity.patternMismatch,
        tooLong: validity.tooLong,
        tooShort: validity.tooShort,
        rangeUnderflow: validity.rangeUnderflow,
        rangeOverflow: validity.rangeOverflow,
        stepMismatch: validity.stepMismatch,
        badInput: validity.badInput,
      },
      control.validationMessage,
      control as unknown as HTMLElement,
    );
    return;
  }
  internals.setValidity({});
}

interface FormFieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  controlId: string;
  hintId: string;
  errorId: string;
}

/**
 * Label, control, hint and error message of a form control. Render the control itself as the
 * child, with `id={controlId}` and `aria-describedby` from `describedBy`. Styled by the
 * `form-field` mixin in `styles/_form-field.scss`. Exposes the parts `label`, `required-mark`,
 * `hint` and `error`; the control itself exposes its own `control` part.
 */
export const FormField: FunctionalComponent<FormFieldProps> = (props, children) => (
  <div class="field">
    {props.label && (
      <label class="label" part="label" htmlFor={props.controlId}>
        {props.label}
        {props.required && (
          <span class="required-mark" part="required-mark" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
    )}
    {children}
    {props.hint && (
      <div class="hint" part="hint" id={props.hintId}>
        {props.hint}
      </div>
    )}
    {/* Always rendered so assistive technology announces the message when it appears. */}
    <div class="error" part="error" id={props.errorId} aria-live="polite">
      {props.error}
    </div>
  </div>
);
