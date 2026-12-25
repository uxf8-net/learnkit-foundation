// The error the math tokenizer and parser throw for input they can't read.
//
// `position` is the index into the input string, so a caller can point at the offending character.

export class MathSyntaxError extends Error {
  readonly position: number;

  constructor(message: string, position: number) {
    super(message);
    this.name = 'MathSyntaxError';
    this.position = position;
  }
}
