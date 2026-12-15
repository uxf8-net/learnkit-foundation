import { type FunctionalComponent, h } from '@stencil/core';
import { describedBy } from './form-field';

// Building blocks shared by the groups of choice controls (lk-checkbox-group, lk-radio-group).
// Shared by composition, like the form-field helpers.

interface GroupChild {
  disabled: boolean;
  invalid: boolean;
  required: boolean;
  readonly: boolean;
  name: string;
}

interface GroupSettings {
  disabled: boolean;
  invalid: boolean;
  required: boolean;
  /** Only groups that support a read-only state pass this. */
  readonly?: boolean;
  name: string;
}

/**
 * Applies a group's settings to its children, and undoes only what it applied.
 *
 * A `<fieldset disabled>` inside the group's shadow root can't reach children in the light DOM, so
 * the group sets `disabled`, `invalid`, `required` and `name` on them itself. What a child already
 * has by its author (its own `disabled`, `name`, ...) is never overwritten or cleared.
 */
export class GroupSync<T extends HTMLElement & GroupChild> {
  private readonly disabledByGroup = new WeakSet<T>();
  private readonly invalidByGroup = new WeakSet<T>();
  private readonly requiredByGroup = new WeakSet<T>();
  private readonly readonlyByGroup = new WeakSet<T>();
  private readonly namedByGroup = new WeakSet<T>();

  apply(children: T[], settings: GroupSettings): void {
    this.flag(children, 'disabled', settings.disabled, this.disabledByGroup);
    this.flag(children, 'invalid', settings.invalid, this.invalidByGroup);
    this.flag(children, 'required', settings.required, this.requiredByGroup);
    if (settings.readonly !== undefined) {
      this.flag(children, 'readonly', settings.readonly, this.readonlyByGroup);
    }
    for (const child of children) {
      // A child that isn't upgraded yet has `name === undefined`, which counts as "no own name".
      const ownName =
        child.name !== undefined && child.name !== '' && !this.namedByGroup.has(child);
      if (settings.name !== '' && !ownName) {
        child.name = settings.name;
        this.namedByGroup.add(child);
      } else if (settings.name === '' && this.namedByGroup.has(child)) {
        child.name = '';
        this.namedByGroup.delete(child);
      }
    }
  }

  private flag(
    children: T[],
    prop: 'disabled' | 'invalid' | 'required' | 'readonly',
    on: boolean,
    tracked: WeakSet<T>,
  ): void {
    for (const child of children) {
      if (on) {
        if (!child[prop]) {
          child[prop] = true;
          tracked.add(child);
        }
      } else if (tracked.has(child)) {
        child[prop] = false;
        tracked.delete(child);
      }
    }
  }
}

interface GroupFrameProps {
  label: string;
  hint: string;
  error: string;
  required: boolean;
  legendId: string;
  hintId: string;
  errorId: string;
  /** `radiogroup` for radios; omitted for a plain group (the fieldset's own `group` role). */
  role?: 'radiogroup';
  /** Announced as read-only; only valid on a radiogroup (ARIA doesn't allow it on `group`). */
  readonly?: boolean;
  onSlotChange: () => void;
}

/**
 * Fieldset, legend, slotted options, hint and error message of a group of choice controls. Styled
 * by the `group` mixin in `styles/_choice-group.scss`. Exposes the parts `legend`, `required-mark`,
 * `options`, `hint` and `error`.
 */
export const GroupFrame: FunctionalComponent<GroupFrameProps> = (props) => (
  <fieldset
    class="group"
    // A radiogroup is announced as "required" when it is; a plain group has no such role.
    {...(props.role ? { role: props.role } : {})}
    {...(props.role && props.required ? { 'aria-required': 'true' } : {})}
    {...(props.role && props.readonly ? { 'aria-readonly': 'true' } : {})}
    aria-describedby={describedBy([
      props.hint !== '' && props.hintId,
      props.error !== '' && props.errorId,
    ])}
  >
    {props.label !== '' && (
      <legend class="legend" part="legend" id={props.legendId}>
        {props.label}
        {props.required && (
          <span class="required-mark" part="required-mark" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </legend>
    )}
    <div class="options" part="options">
      <slot onSlotchange={props.onSlotChange} />
    </div>
    {props.hint !== '' && (
      <div class="hint" part="hint" id={props.hintId}>
        {props.hint}
      </div>
    )}
    {/* Always rendered so assistive technology announces the message when it appears. */}
    <div class="error" part="error" id={props.errorId} aria-live="polite">
      {props.error}
    </div>
  </fieldset>
);
