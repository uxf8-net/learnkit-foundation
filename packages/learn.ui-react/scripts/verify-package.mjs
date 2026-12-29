// Packs @uxf8/learn.ui-react and @uxf8/learn.ui exactly as `npm publish` would, installs both tarballs plus React into an
// empty project and checks what a React consumer gets: the right files, every wrapper is exported, the components render
// on a server (no DOM) and the types compile, with typed props. Nothing is published.
// Run `pnpm build` of both packages first; `pnpm verify:package` does it for this one (learn.ui must be built).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const uiDir = resolve(pkgDir, '../learn.ui');
const work = mkdtempSync(join(tmpdir(), 'learn-ui-react-verify-'));
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : `\n       ${detail}`}`);
  if (!ok) failures.push(name);
};
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: 'pipe' });
const pack = (dir, dest) => {
  mkdirSync(dest);
  run('pnpm', ['pack', '--pack-destination', dest], dir);
  return join(
    dest,
    readdirSync(dest).find((f) => f.endsWith('.tgz')),
  );
};

try {
  // 1. Pack, and look at what is in the tarball.
  const reactTgz = pack(pkgDir, join(work, 'react'));
  const uiTgz = pack(uiDir, join(work, 'ui'));
  const files = run('tar', ['-tzf', reactTgz], work).split('\n').filter(Boolean);
  check(
    'tarball has the entry points, wrappers, README and LICENSE',
    [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/components/lk-button.js',
      'dist/components/lk-math-input.d.ts',
      'README.md',
      'LICENSE',
    ].every((f) => files.includes(`package/${f}`)),
    files.join(', '),
  );
  const stray = files.filter((f) => /\.spec\.|\/src\/|tsbuildinfo|coverage|scripts\//.test(f));
  check(
    'tarball has no sources, scripts or build leftovers',
    stray.length === 0,
    stray.slice(0, 3).join(', '),
  );

  // 2. Install into an empty project: the wrappers, the web components they wrap and React.
  const app = join(work, 'app');
  mkdirSync(app);
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify({ name: 'consumer', private: true, type: 'module' }),
  );
  run(
    'npm',
    [
      'install',
      '--no-audit',
      '--no-fund',
      reactTgz,
      uiTgz,
      'react@19',
      'react-dom@19',
      'typescript@5',
      '@types/react@19',
    ],
    app,
  );
  check('it installs with its peers', true);

  // 3. Every wrapper is exported and renders on a server, where there is no DOM (a static export or SSR renders there).
  writeFileSync(
    join(app, 'use.mjs'),
    `
    import React from 'react';
    import { renderToString } from 'react-dom/server';
    import * as ui from '@uxf8/learn.ui-react';
    const names = Object.keys(ui).sort();
    const html = renderToString(React.createElement(ui.LkButton, { variant: 'primary' }, 'Go'));
    console.log(JSON.stringify({ names, html }));`,
  );
  const out = JSON.parse(run('node', ['use.mjs'], app));
  check(
    'a wrapper per component is exported, and one renders on a server',
    ['LkButton', 'LkCard', 'LkMath', 'LkMathInput', 'LkSelect', 'LkInput'].every((n) =>
      out.names.includes(n),
    ) &&
      out.html.includes('<lk-button') &&
      out.html.includes('Go'),
    JSON.stringify(out),
  );

  // 4. Types compile for a consumer, and a wrong value is rejected.
  writeFileSync(
    join(app, 'types.tsx'),
    `
    import { useRef } from 'react';
    import { LkButton, LkMathInput, LkMathKeyboard, LkSelect } from '@uxf8/learn.ui-react';
    export function Form() {
      const field = useRef<import('react').ComponentRef<typeof LkMathInput>>(null);
      return (
        <form>
          <LkMathInput ref={field} label="Answer" locale="de" keyboard="auto" />
          <LkSelect label="Length" value="5" onChange={(event) => console.log(event.currentTarget.value, event.detail)} />
          <LkMathKeyboard onLkKey={(event) => console.log(event.detail.id)} />
          <LkButton type="submit" variant="primary" onClick={() => field.current?.focus()}>Check</LkButton>
        </form>
      );
    }`,
  );
  writeFileSync(
    join(app, 'wrong.tsx'),
    `
    import { LkButton, LkSelect } from '@uxf8/learn.ui-react';
    // @ts-expect-error a variant that does not exist must be rejected
    export const bad = <LkButton variant="nope">Bad</LkButton>;
    // @ts-expect-error the value of a select is a string
    export const badEvent = <LkSelect label="A" onChange={(event: CustomEvent<number>) => event.detail} />;`,
  );
  for (const [label, opts, files] of [
    [
      'bundler resolution',
      { module: 'esnext', moduleResolution: 'bundler' },
      ['types.tsx', 'wrong.tsx'],
    ],
    ['nodenext', { module: 'nodenext', moduleResolution: 'nodenext' }, ['types.tsx', 'wrong.tsx']],
  ]) {
    writeFileSync(
      join(app, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          target: 'es2022',
          lib: ['es2022', 'dom'],
          jsx: 'react-jsx',
          noEmit: true,
          skipLibCheck: false,
          ...opts,
        },
        files,
      }),
    );
    try {
      run('node', [join(app, 'node_modules/typescript/bin/tsc'), '-p', '.'], app);
      check(`types compile (${label})`, true);
    } catch (e) {
      check(
        `types compile (${label})`,
        false,
        String(e.stdout).split('\n').slice(0, 4).join(' | '),
      );
    }
  }
} catch (e) {
  check('verification ran', false, String(e.stderr ?? e.stdout ?? e.message ?? e).slice(0, 800));
} finally {
  rmSync(work, { recursive: true, force: true });
}
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log('\nPackage verified. Nothing was published.');
