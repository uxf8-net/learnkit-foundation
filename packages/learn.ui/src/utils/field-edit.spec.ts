import { beforeAll, describe, expect, it, vi } from 'vitest';
import { applyToField, type FieldResult } from './field-edit';

// The test DOM has no `execCommand` and no real selection, so the field is a stand-in with just what
// `applyToField` uses. What a browser really does is checked in `e2e/` (and was measured in Step 0).
function fakeField(
  value: string,
  options: { focused: boolean; exec?: 'works' | 'refuses' | 'none' },
) {
  const field = {
    value,
    selection: [0, 0] as [number, number],
    events: [] as Array<{ type: string; inputType?: string; data?: string | null }>,
    getRootNode: () => ({ activeElement: options.focused ? field : null }),
    setSelectionRange(start: number, end: number) {
      field.selection = [start, end];
    },
    setRangeText(text: string, start: number, end: number) {
      field.value = field.value.slice(0, start) + text + field.value.slice(end);
    },
    dispatchEvent(event: InputEvent) {
      field.events.push({ type: event.type, inputType: event.inputType, data: event.data });
      return true;
    },
    ownerDocument: {} as { execCommand?: (command: string, ui: boolean, text: string) => boolean },
  };
  const mode = options.exec ?? 'works';
  if (mode !== 'none') {
    field.ownerDocument.execCommand = vi.fn((command: string, _ui: boolean, text: string) => {
      if (mode === 'refuses') return false;
      const [start, end] = field.selection;
      field.value =
        field.value.slice(0, start) + (command === 'delete' ? '' : text) + field.value.slice(end);
      return true;
    });
  }
  return field;
}

const apply = (field: ReturnType<typeof fakeField>, result: FieldResult) =>
  applyToField(field as unknown as HTMLInputElement, result);
const result = (value: string, caret: number): FieldResult => ({
  value,
  selectionStart: caret,
  selectionEnd: caret,
});

// The test DOM has no `InputEvent`.
beforeAll(() => {
  class TestInputEvent extends Event {
    inputType: string;
    data: string | null;
    constructor(type: string, init: { inputType: string; data: string | null; bubbles?: boolean }) {
      super(type, { bubbles: init.bubbles ?? false });
      this.inputType = init.inputType;
      this.data = init.data;
    }
  }
  vi.stubGlobal('InputEvent', TestInputEvent);
});

describe('applyToField', () => {
  it('inserts with execCommand while the field has focus, which sends no event of its own here', () => {
    const field = fakeField('ab+cd', { focused: true });
    apply(field, result('ab^2+cd', 4));
    expect(field.value).toBe('ab^2+cd');
    expect(field.ownerDocument.execCommand).toHaveBeenCalledWith('insertText', false, '^2');
    expect(field.events).toEqual([]);
    expect(field.selection).toEqual([4, 4]);
  });

  it('deletes with execCommand, and replaces a selection', () => {
    const field = fakeField('ab+cd', { focused: true });
    apply(field, result('abcd', 2));
    expect(field.ownerDocument.execCommand).toHaveBeenCalledWith('delete', false, '');
    expect(field.value).toBe('abcd');
    apply(field, result('aXd', 2));
    expect(field.value).toBe('aXd');
  });

  it('sets the text and sends an input event where execCommand refuses (the focus is on a key)', () => {
    const field = fakeField('ab+cd', { focused: false, exec: 'refuses' });
    apply(field, result('ab^2+cd', 4));
    expect(field.value).toBe('ab^2+cd');
    expect(field.events).toEqual([{ type: 'input', inputType: 'insertText', data: '^2' }]);
    expect(field.ownerDocument.execCommand).not.toHaveBeenCalled();
  });

  it('falls back when a focused field refuses, and when there is no execCommand at all', () => {
    const refusing = fakeField('ab', { focused: true, exec: 'refuses' });
    apply(refusing, result('abc', 3));
    expect(refusing.value).toBe('abc');
    expect(refusing.events).toHaveLength(1);
    const bare = fakeField('abc', { focused: true, exec: 'none' });
    apply(bare, result('ab', 2));
    expect(bare.value).toBe('ab');
    expect(bare.events).toEqual([
      { type: 'input', inputType: 'deleteContentBackward', data: null },
    ]);
  });

  it('only moves the selection when the text is the same', () => {
    const field = fakeField('abc', { focused: true });
    apply(field, result('abc', 1));
    expect(field.selection).toEqual([1, 1]);
    expect(field.events).toEqual([]);
    expect(field.ownerDocument.execCommand).not.toHaveBeenCalled();
    apply(field, { value: 'abc', selectionStart: 0, selectionEnd: 3 });
    expect(field.selection).toEqual([0, 3]);
  });

  it('finds the changed part when the same characters stand on both sides of it', () => {
    const field = fakeField('aaa', { focused: false, exec: 'none' });
    apply(field, result('aaaa', 4));
    expect(field.value).toBe('aaaa');
  });
});
