import { describe, expect, it } from 'vitest';
import { parseUnit, sameDimension, splitQuantity } from './units.ts';
import { formatValue } from './value.ts';

describe('parseUnit', () => {
  it.each<[string, Record<string, number>, string]>([
    ['cm', { length: 1 }, '1/100'],
    ['km', { length: 1 }, '1000'],
    ['m', { length: 1 }, '1'],
    ['m^2', { length: 2 }, '1'],
    ['m²', { length: 2 }, '1'],
    ['cm^2', { length: 2 }, '1/10000'],
    ['cm³', { length: 3 }, '1/1000000'],
    ['ha', { length: 2 }, '10000'],
    ['l', { length: 3 }, '1/1000'],
    ['L', { length: 3 }, '1/1000'],
    ['ml', { length: 3 }, '1/1000000'],
    ['dm³', { length: 3 }, '1/1000'],
    ['kg', { mass: 1 }, '1'],
    ['g', { mass: 1 }, '1/1000'],
    ['t', { mass: 1 }, '1000'],
    ['min', { time: 1 }, '60'],
    ['h', { time: 1 }, '3600'],
    ['€', { money: 1 }, '1'],
    ['ct', { money: 1 }, '1/100'],
    ['km/h', { length: 1, time: -1 }, '5/18'],
    ['m/s', { length: 1, time: -1 }, '1'],
    ['g/cm^3', { mass: 1, length: -3 }, '1000'],
    ['m/m', {}, '1'],
  ])('%s', (text, dimension, factor) => {
    const unit = parseUnit(text);
    expect(unit?.dimension).toEqual(dimension);
    expect(unit && formatValue(unit.factor)).toBe(factor);
  });

  it.each(['', 'xyz', 'M', 'cm^4', 'cm^', 'm/s/s', 'm/', '/s', 'km/xx', 'xx/h', '2m', 'cm 2'])(
    'does not know %j',
    (text) => {
      expect(parseUnit(text)).toBeUndefined();
    },
  );
});

describe('sameDimension', () => {
  const unit = (text: string) => parseUnit(text) as NonNullable<ReturnType<typeof parseUnit>>;
  it('is true for units of one kind', () => {
    expect(sameDimension(unit('cm'), unit('km'))).toBe(true);
    expect(sameDimension(unit('m/s'), unit('km/h'))).toBe(true);
    expect(sameDimension(unit('l'), unit('m³'))).toBe(true);
  });
  it('is false for units of different kinds', () => {
    expect(sameDimension(unit('cm'), unit('cm²'))).toBe(false);
    expect(sameDimension(unit('m'), unit('kg'))).toBe(false);
    expect(sameDimension(unit('m'), unit('m/s'))).toBe(false);
    expect(sameDimension(unit('m'), unit('s'))).toBe(false);
  });
});

describe('splitQuantity', () => {
  it.each<[string, string, string]>([
    ['12 cm', '12', 'cm'],
    ['12cm', '12', 'cm'],
    ['  12   cm  ', '12', 'cm'],
    ['3.5 m^2', '3.5', 'm^2'],
    ['3.5 m²', '3.5', 'm²'],
    ['80 km/h', '80', 'km/h'],
    ['12,50 €', '12,50', '€'],
    ['1/2 h', '1/2', 'h'],
    ['2 sqrt(2) cm', '2 sqrt(2)', 'cm'],
    ['(1+2)cm', '(1+2)', 'cm'],
  ])('%s', (text, number, unit) => {
    expect(splitQuantity(text)).toEqual({ number, unit });
  });

  it.each(['12', '1/2', 'cm', ' ', '', '2 sqrt(2)'])('finds no unit in %j', (text) => {
    expect(splitQuantity(text)).toBeUndefined();
  });
});
