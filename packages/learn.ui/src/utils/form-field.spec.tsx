import { describe, expect, it, vi } from 'vitest';
import { defined, describedBy, dispatchChange, syncValidity, uniqueId } from './form-field';

describe('uniqueId', () => {
  it('returns a different id on every call, with the prefix', () => {
    const a = uniqueId('lk-x');
    const b = uniqueId('lk-x');
    expect(a).not.toBe(b);
    expect(a.startsWith('lk-x-')).toBe(true);
  });
});

describe('describedBy', () => {
  it('joins the ids that are set', () => {
    expect(describedBy(['hint', false, 'error'])).toBe('hint error');
  });

  it('returns undefined when there is nothing to reference', () => {
    expect(describedBy([false, undefined, ''])).toBeUndefined();
  });
});

describe('defined', () => {
  it('drops undefined values but keeps falsy ones', () => {
    expect(defined({ a: 1, b: undefined, c: 0, d: '', e: false })).toEqual({
      a: 1,
      c: 0,
      d: '',
      e: false,
    });
  });
});

describe('syncValidity', () => {
  const internals = () => ({ setValidity: vi.fn() }) as unknown as ElementInternals;
  const control = (validity: Partial<ValidityState>, message = '') =>
    ({ validity: { valid: false, ...validity }, validationMessage: message }) as HTMLInputElement;

  it('does nothing without ElementInternals (e.g. unsupported browsers)', () => {
    expect(() => syncValidity(undefined, control({}))).not.toThrow();
  });

  it('reports an app-provided error as a custom error', () => {
    const i = internals();
    syncValidity(i, control({}), 'Not a number');
    expect(i.setValidity).toHaveBeenCalledWith(
      { customError: true },
      'Not a number',
      expect.anything(),
    );
  });

  it('mirrors the native validity of the control, with its message', () => {
    const i = internals();
    syncValidity(i, control({ valueMissing: true }, 'Please fill out this field.'));
    const [flags, message] = (i.setValidity as ReturnType<typeof vi.fn>).mock.calls[0] as [
      ValidityStateFlags,
      string,
    ];
    expect(flags.valueMissing).toBe(true);
    expect(message).toBe('Please fill out this field.');
  });

  it('clears the validity when the control is valid', () => {
    const i = internals();
    syncValidity(i, { validity: { valid: true }, validationMessage: '' } as HTMLInputElement);
    expect(i.setValidity).toHaveBeenCalledWith({});
  });

  it('an error wins over a valid control', () => {
    const i = internals();
    syncValidity(
      i,
      { validity: { valid: true }, validationMessage: '' } as HTMLInputElement,
      'Taken',
    );
    expect(i.setValidity).toHaveBeenCalledWith({ customError: true }, 'Taken', expect.anything());
  });
});

describe('dispatchChange', () => {
  it('dispatches a bubbling, composed change event carrying the value', () => {
    const host = { dispatchEvent: vi.fn() } as unknown as HTMLElement;
    dispatchChange(host, 'abc');
    const event = (host.dispatchEvent as ReturnType<typeof vi.fn>).mock
      .calls[0]?.[0] as CustomEvent<string>;
    expect(event.type).toBe('change');
    expect(event.detail).toBe('abc');
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
  });
});
