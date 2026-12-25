// German words of the math keyboard.

import type { KeyboardWords } from './types';

export const de: KeyboardWords = {
  group: 'Mathe-Tastatur',
  pagesGroup: 'Tastaturseiten',
  suggestions: 'Vorgeschlagene Tasten',
  pages: {
    numbers: 'Zahlen',
    letters: 'Buchstaben',
    functions: 'Funktionen',
    greek: 'Griechische Buchstaben',
    relations: 'Relationen',
    calculus: 'Summen und Integrale',
  },
  keys: {
    point: 'Dezimalpunkt',
    space: 'Leerzeichen',
    power: 'hoch',
    power2: 'Quadrat',
    power3: 'hoch 3',
    subscript: 'Index',
    fraction: 'Bruch',
    sqrt: 'Quadratwurzel',
    root: 'Wurzel',
    abs: 'Betrag',
    parens: 'runde Klammern',
    sum: 'Summe',
    prod: 'Produkt',
    int: 'Integral',
    lim: 'Limes',
    binom: 'Binomialkoeffizient',
    backspace: 'Löschen',
    clear: 'Alles löschen',
    left: 'nach links',
    right: 'nach rechts',
    enter: 'Eingabe',
  },
  capital: (name) => `großes ${name}`,
  deleted: (what) => `${what} gelöscht`,
  cleared: 'Alles gelöscht',
  bracketsInside: 'Klammern, Cursor innen',
  decimalCommaHint: (example) =>
    `Ein Komma trennt Einträge. Für eine Dezimalzahl einen Punkt verwenden: ${example}`,
  toggle: 'Tastatur',
  deviceKeyboard: 'Gerätetastatur',
  spoken: (text) => `Gelesen: ${text}`,
};
