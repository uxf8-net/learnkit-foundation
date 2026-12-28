import { describe, expect, it } from 'vitest';
import { decimalPlaces, parsePeriodic, roundTo } from './decimal.ts';
import { parse } from './parser.ts';
import { float, formatValue, fromDecimal, ratio } from './value.ts';

const rounded = (value: Parameters<typeof roundTo>[0], decimals: number) =>
  formatValue(roundTo(value, decimals));

describe('roundTo', () => {
  it.each<[string, Parameters<typeof roundTo>[0], number, string]>([
    ['pi to two places', float(Math.PI), 2, '157/50'],
    ['a third to two places', ratio(1, 3), 2, '33/100'],
    ['two thirds to two places', ratio(2, 3), 2, '67/100'],
    ['a half up', ratio(5, 2), 0, '3'],
    ['a negative half away from zero', ratio(-5, 2), 0, '-3'],
    ['a negative number', ratio(-1, 3), 1, '-3/10'],
    ['an integer unchanged', ratio(7), 3, '7'],
    ['tens', ratio(1234), -1, '1230'],
    ['hundreds, up', ratio(1250), -2, '1300'],
    ['tens of a negative number', ratio(-1234), -1, '-1230'],
    ['a float written as 0.285, half up', float(0.285), 2, '29/100'],
    ['a float to a whole number', float(2.5), 0, '3'],
    ['a float in exponent notation', float(1.5e-7), 8, '3/20000000'],
    ['a large float in exponent notation, to tens', float(1.5e21), -1, '1500000000000000000000'],
  ])('%s', (_what, value, decimals, expected) => {
    expect(rounded(value, decimals)).toBe(expected);
  });

  it('refuses places that are not a whole number', () => {
    expect(() => roundTo(ratio(1), 1.5)).toThrow(RangeError);
  });
});

describe('decimalPlaces', () => {
  it.each([
    ['3.140', 3],
    ['7', 0],
    ['0.5', 1],
    ['-2.25', 2],
  ])('%s has %i', (text, places) => {
    expect(decimalPlaces(parse(text.replace('-', '')))).toBe(places);
  });

  it('is 0 for something that is not a number', () => {
    expect(decimalPlaces(parse('x'))).toBe(0);
  });
});

describe('parsePeriodic', () => {
  it.each<[string, string]>([
    ['0.(3)', '1/3'],
    ['0.8(3)', '5/6'],
    ['1.(142857)', '8/7'],
    ['0.(9)', '1'],
    ['-0.(3)', '-1/3'],
    ['+0.(6)', '2/3'],
    ['12.5(0)', '25/2'],
    ['3.(3)', '10/3'],
    [' 0.(3) ', '1/3'],
    ['7(3)', '22/3'],
  ])('%s is %s', (text, expected) => {
    expect(formatValue(parsePeriodic(text) ?? ratio(0))).toBe(expected);
  });

  it.each(['0.5', '0.(3', '0.()', 'x', '', '0.3(3)4', '1/3'])('does not read %j', (text) => {
    expect(parsePeriodic(text)).toBeUndefined();
  });

  it('reads the same value as the plain fraction', () => {
    expect(parsePeriodic('0.25(0)')).toEqual(fromDecimal('0.25'));
  });
});
