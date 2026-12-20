// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Guard for the Milestone 1.3 quality bar: every component has a JSDoc-annotated public API,
// Storybook stories that exercise it, and unit tests that cover it. It reads the sources, so a new
// prop without a description, a story or a test fails here until it has all three.

const components = decodeURIComponent(new URL('./components/', import.meta.url).pathname);

const read = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : '');
const readAll = (dir: string, ext: RegExp) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => ext.test(f))
        .map((f) => readFileSync(join(dir, f), 'utf8'))
        .join('\n')
    : '';

interface Member {
  name: string;
  kind: 'prop' | 'method';
  doc: string;
  /** String values of a union type, e.g. `'primary' | 'ghost'`. */
  values: string[];
}

/** The JSDoc text of a block comment, without the comment markers. */
const docText = (comment: string | undefined) =>
  (comment ?? '')
    .replace(/\/\*\*|\*\//g, '')
    .replace(/^\s*\*\s?/gm, '')
    .trim();

function members(source: string): Member[] {
  const found: Member[] = [];
  const prop = /(\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*)?@Prop\([^)]*\)\s*(\w+)\??\s*([^;]*);/g;
  for (const m of source.matchAll(prop)) {
    const type = (m[3] ?? '').split('=')[0] ?? '';
    found.push({
      name: m[2] as string,
      kind: 'prop',
      doc: docText(m[1]),
      values: [...type.matchAll(/'([^']+)'/g)].map((v) => v[1] as string),
    });
  }
  const method = /(\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*)?@Method\(\)\s*async\s+(\w+)/g;
  for (const m of source.matchAll(method)) {
    found.push({ name: m[2] as string, kind: 'method', doc: docText(m[1]), values: [] });
  }
  return found;
}

const tags = readdirSync(components).filter((d) => d.startsWith('lk-'));

/** Components whose stories live with another component's (the grid item is shown inside the grid). */
const storiesOf: Record<string, string> = { 'lk-grid-item': 'lk-grid' };

describe('component API coverage', () => {
  it('found the components it is meant to check', () => {
    expect(tags.length).toBeGreaterThanOrEqual(15);
  });

  for (const tag of tags) {
    const source = read(join(components, tag, `${tag}.tsx`));
    const stories = readAll(
      join(components, storiesOf[tag] ?? tag, '__stories__'),
      /\.stories\.ts$/,
    );
    const specs = readAll(join(components, tag, '__tests__'), /\.spec\.tsx?$/);
    const api = members(source);

    describe(tag, () => {
      it('has a described component, stories and tests', () => {
        const classDoc = docText(/(\/\*\*(?:(?!\*\/)[\s\S])*\*\/)\s*@Component/.exec(source)?.[1]);
        expect(classDoc.length, 'component JSDoc').toBeGreaterThan(40);
        expect(stories.length, 'stories').toBeGreaterThan(0);
        expect(specs.length, 'tests').toBeGreaterThan(0);
      });

      // The docs page (description, properties, slots, parts) is generated from the JSDoc and the stories'
      // component meta: a component without the tag has no page of its own.
      if (!storiesOf[tag]) {
        it('has an autodocs page', () => {
          expect(stories, `${tag}'s stories need tags: ['autodocs']`).toMatch(
            /tags:\s*\[[^\]]*'autodocs'/,
          );
        });
      }

      for (const member of api) {
        const word = new RegExp(`(?<![\\w-])${member.name}(?![\\w-])`);

        it(`${member.name}: is documented`, () => {
          expect(
            member.doc.length,
            `${tag}.${member.name} needs a JSDoc description`,
          ).toBeGreaterThan(10);
        });

        it(`${member.name}: is exercised in a story`, () => {
          expect(word.test(stories), `${tag}.${member.name} appears in no story`).toBe(true);
        });

        it(`${member.name}: is covered by a unit test`, () => {
          expect(word.test(specs), `${tag}.${member.name} appears in no test`).toBe(true);
        });

        for (const value of member.values) {
          const literal = new RegExp(`['"=\\s]${value}['"\\s>}]`);
          it(`${member.name}="${value}": appears in a story and in a test`, () => {
            expect(
              literal.test(stories),
              `${tag}.${member.name}="${value}" appears in no story`,
            ).toBe(true);
            expect(literal.test(specs), `${tag}.${member.name}="${value}" appears in no test`).toBe(
              true,
            );
          });
        }
      }
    });
  }
});
