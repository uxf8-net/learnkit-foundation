// Writing the result of a key of the math keyboard into a native text field.
//
// While the field has focus (a pointer press on a key does not take it away), the change goes through
// `execCommand('insertText')`, so the browser's own undo keeps working and the `input` event is the real
// one. Where a key button has the focus, Firefox and WebKit refuse `execCommand`; then the text is set
// with `setRangeText` and an `input` event is sent, which native undo does not cover. (The reasons are in
// `docs/archive/1.6-math-keyboard.md`, "Step 0 results".)

export interface FieldResult {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

type Field = HTMLInputElement | HTMLTextAreaElement;

/** The part of `before` that `after` replaces: everything between their common start and common end. */
function changedRange(before: string, after: string) {
  let head = 0;
  while (head < before.length && head < after.length && before[head] === after[head]) head += 1;
  let tail = 0;
  while (
    tail < before.length - head &&
    tail < after.length - head &&
    before[before.length - 1 - tail] === after[after.length - 1 - tail]
  ) {
    tail += 1;
  }
  return { from: head, to: before.length - tail, text: after.slice(head, after.length - tail) };
}

/** Whether the field is the focused element of its own tree (the document or a shadow root). */
const hasFocus = (field: Field): boolean =>
  (field.getRootNode() as Document | ShadowRoot).activeElement === field;

/** Puts `result` into `field`: its text, then its selection. */
export function applyToField(field: Field, result: FieldResult): void {
  const { from, to, text } = changedRange(field.value, result.value);
  if (from !== to || text !== '') {
    let done = false;
    if (hasFocus(field) && typeof field.ownerDocument.execCommand === 'function') {
      field.setSelectionRange(from, to);
      done =
        field.ownerDocument.execCommand(text === '' ? 'delete' : 'insertText', false, text) &&
        field.value === result.value;
    }
    if (!done) {
      field.setRangeText(text, from, to, 'end');
      field.dispatchEvent(
        new InputEvent('input', {
          bubbles: true,
          composed: true,
          inputType: text === '' ? 'deleteContentBackward' : 'insertText',
          data: text === '' ? null : text,
        }),
      );
    }
  }
  field.setSelectionRange(result.selectionStart, result.selectionEnd);
}
