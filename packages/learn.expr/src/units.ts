// Units for answers with a quantity: `12 cm`, `3.5 m²`, `80 km/h`, `12,50 €`. A unit has a dimension (length, mass,
// time, money, with exponents) and a factor to the base unit of that dimension, so `cm` and `m` can be told apart
// from `kg`, and a value in one converted to the other. Only what school math uses is here.

import { power, type Rational, ratio } from './value.ts';

/** The exponents of the base dimensions: `m²` is `{ length: 2 }`, `km/h` is `{ length: 1, time: -1 }`. */
export type Dimension = Readonly<Partial<Record<'length' | 'mass' | 'time' | 'money', number>>>;

export interface Unit {
  dimension: Dimension;
  /** How many base units one of this unit is: `cm` is 1/100 (of a metre), `km/h` is 5/18 (metres per second). */
  factor: Rational;
}

type Atom = readonly [dimension: Dimension, factor: Rational];

const L: Dimension = { length: 1 };
const V: Dimension = { length: 3 };
const M: Dimension = { mass: 1 };
const T: Dimension = { time: 1 };
const C: Dimension = { money: 1 };

// Base units: metre, kilogram, second, euro. A litre is a cubic decimetre.
const ATOMS: Readonly<Record<string, Atom>> = {
  mm: [L, ratio(1, 1000)],
  cm: [L, ratio(1, 100)],
  dm: [L, ratio(1, 10)],
  m: [L, ratio(1)],
  km: [L, ratio(1000)],
  ha: [{ length: 2 }, ratio(10000)],
  mg: [M, ratio(1, 1000000)],
  g: [M, ratio(1, 1000)],
  kg: [M, ratio(1)],
  t: [M, ratio(1000)],
  s: [T, ratio(1)],
  min: [T, ratio(60)],
  h: [T, ratio(3600)],
  d: [T, ratio(86400)],
  ct: [C, ratio(1, 100)],
  '€': [C, ratio(1)],
  ml: [V, ratio(1, 1000000)],
  cl: [V, ratio(1, 100000)],
  dl: [V, ratio(1, 10000)],
  l: [V, ratio(1, 1000)],
  L: [V, ratio(1, 1000)],
};

const SUPERSCRIPT: Readonly<Record<string, number>> = { '²': 2, '³': 3 };

const TERM = /^([A-Za-z€]+)(?:\^([23])|([²³]))?$/;

/** The dimension with every exponent multiplied (a power) or added (a product). */
function combine(a: Dimension, b: Dimension, sign: 1 | -1): Dimension {
  const result: Record<string, number> = { ...a };
  for (const [name, exponent] of Object.entries(b)) {
    result[name] = (result[name] ?? 0) + sign * (exponent as number);
    if (result[name] === 0) delete result[name];
  }
  return result;
}

/** One term of a unit, `cm`, `m^2`, `m²`, as a unit, or `undefined` if it is not one. */
function term(text: string): Unit | undefined {
  const match = TERM.exec(text);
  const atom = match && ATOMS[match[1] as string];
  if (!match || !atom) return undefined;
  const exponent = Number(match[2] ?? (match[3] ? SUPERSCRIPT[match[3]] : 1));
  let dimension: Dimension = {};
  for (let i = 0; i < exponent; i++) dimension = combine(dimension, atom[0], 1);
  const factor = power(atom[1], ratio(exponent));
  return { dimension, factor: factor as Rational };
}

/**
 * A unit written in plain text: `cm`, `m^2`, `m²`, `l`, `km/h`, `m/s`, `g/cm^3`. Case counts (`m` is metres, `M` is
 * nothing), except that `L` is a litre too. `undefined` if the text is not a unit this knows.
 */
export function parseUnit(text: string): Unit | undefined {
  const parts = text.split('/');
  if (parts.length > 2) return undefined;
  const top = term(parts[0] as string);
  if (!top) return undefined;
  if (parts.length === 1) return top;
  const bottom = term(parts[1] as string);
  if (!bottom) return undefined;
  return {
    dimension: combine(top.dimension, bottom.dimension, -1),
    factor: ratio(top.factor.n * bottom.factor.d, top.factor.d * bottom.factor.n),
  };
}

/** Whether two units measure the same thing (`cm` and `km`, not `cm` and `cm²`). */
export function sameDimension(a: Unit, b: Unit): boolean {
  const names = new Set([...Object.keys(a.dimension), ...Object.keys(b.dimension)]);
  for (const name of names) {
    if (
      (a.dimension as Record<string, number>)[name] !==
      (b.dimension as Record<string, number>)[name]
    ) {
      return false;
    }
  }
  return true;
}

const SPLIT = /^(.*?)(?:\s+|(?<=[\d)]))([A-Za-z€][A-Za-z€²³^/0-9]*)$/s;

/**
 * An answer split into its number and its unit: `12 cm` gives `12` and `cm`. The unit is the last word, with or
 * without a space before it. `undefined` if there is no such word (`12`, or `1/2`).
 */
export function splitQuantity(text: string): { number: string; unit: string } | undefined {
  const match = SPLIT.exec(text.trim());
  if (!match || (match[1] as string).trim() === '') return undefined;
  return { number: (match[1] as string).trim(), unit: match[2] as string };
}
