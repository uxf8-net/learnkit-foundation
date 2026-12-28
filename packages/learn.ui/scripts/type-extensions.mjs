// Stencil writes the typings it ships with extensionless relative imports (`from "../types/components"`). A consumer
// with `moduleResolution: node16`/`nodenext` cannot resolve those, and every type behind them silently becomes `any`
// (with `skipLibCheck`) or an error (without). This adds the extension the compiler needs (`.js` for a file, `/index.js`
// for a folder) to each relative import of a declaration file in `dist`. It is safe for `bundler` resolution too.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

function* declarations(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* declarations(path);
    else if (name.endsWith('.d.ts')) yield path;
  }
}

let changed = 0;
for (const file of declarations(dist)) {
  const source = readFileSync(file, 'utf8');
  const fixed = source.replace(
    /(\bfrom\s+|\bimport\()(['"])(\.\.?\/[^'"]*)\2/g,
    (whole, lead, quote, spec) => {
      if (/\.(js|json|css)$/.test(spec)) return whole;
      const target = resolve(dirname(file), spec);
      if (existsSync(`${target}.d.ts`)) return `${lead}${quote}${spec}.js${quote}`;
      if (existsSync(join(target, 'index.d.ts')))
        return `${lead}${quote}${spec.replace(/\/$/, '')}/index.js${quote}`;
      throw new Error(`${file}: cannot find the declaration file for "${spec}"`);
    },
  );
  if (fixed !== source) {
    writeFileSync(file, fixed);
    changed++;
  }
}
console.log(`type-extensions: ${changed} declaration files updated`);
