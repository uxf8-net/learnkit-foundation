/** What `lk-mark-activate` carries. */
export interface MarkActivateDetail {
  /** The id of the mark, as in `@id(...)`. */
  id: string;
  /** The content of the mark as written: `b^2 - 4ac`. */
  source: string;
  /** The content of the mark in words, in the language of the formula: "b squared minus 4 a c". */
  spoken: string;
  /** `pointer` for a click on the formula, `keyboard` for a button of the list of parts (keyboard, switch or screen reader). */
  origin: 'pointer' | 'keyboard';
}
