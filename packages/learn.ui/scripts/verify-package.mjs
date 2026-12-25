// Packs @uxf8/learn.ui exactly as `npm publish` would, installs the tarball into an empty project and checks
// what a consumer gets: every export resolves, the types compile, and the components work in a real browser. Nothing is published. Run `pnpm build` first; `pnpm verify:package` does both.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkgDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(pkgDir, 'package.json'));
const work = mkdtempSync(join(tmpdir(), 'learn-ui-verify-'));
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : `\n       ${detail}`}`);
  if (!ok) failures.push(name);
};
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: 'pipe' });

try {
  // 1. Pack, and look at what is in the tarball.
  run('pnpm', ['pack', '--pack-destination', work], pkgDir);
  const tgz = readdirSync(work).find((f) => f.endsWith('.tgz'));
  const files = run('tar', ['-tzf', join(work, tgz)], work)
    .split('\n')
    .filter(Boolean);
  check(
    'tarball has the entry points, README, LICENSE and CHANGELOG',
    [
      'dist/tokens.css',
      'dist/learn-ui/learn-ui.css',
      'dist/types/components.d.ts',
      'loader/index.js',
      'dist/components/index.js',
      'README.md',
      'LICENSE',
      'CHANGELOG.md',
    ].every((f) => files.includes(`package/${f}`)),
  );
  check(
    'tarball has no stories, tests or CommonJS leftovers',
    !files.some((f) => /__stories__|__tests__|\.spec\.|\/cjs\/|stories\//.test(f)),
    files
      .filter((f) => /__stories__|__tests__|\.spec\.|\/cjs\/|stories\//.test(f))
      .slice(0, 3)
      .join(', '),
  );

  // The math engine (@uxf8/learn.expr) is bundled into the build. A bare import of it left in a shipped
  // script, or in the typings a consumer reads (`components.d.ts` and what it reaches: compiled below
  // without skipLibCheck), would fail for every consumer, as the package is not a dependency. (Typings of
  // internal helpers that nothing public reaches do mention it, and are never loaded.)
  run('tar', ['-xzf', join(work, tgz), '-C', work], work);
  const leftovers = files
    .filter((f) => /\.(js|mjs)$|\/components\.d\.ts$/.test(f))
    .filter((f) => readFileSync(join(work, f), 'utf8').includes('@uxf8/learn.expr'));
  check(
    'no shipped file imports @uxf8/learn.expr (it is bundled, not a dependency)',
    leftovers.length === 0,
    leftovers.slice(0, 3).join(', '),
  );

  // 2. Install it into an empty project.
  const app = join(work, 'app');
  mkdirSync(app);
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify({ name: 'consumer', private: true, type: 'module' }),
  );
  run('npm', ['install', '--no-audit', '--no-fund', join(work, tgz)], app);

  // 3. Every export resolves, and the modules load.
  const pkg = JSON.parse(
    run(
      'node',
      ['-p', "JSON.stringify(require('./node_modules/@uxf8/learn.ui/package.json'))"],
      app,
    ),
  );
  const resolves = Object.keys(pkg.exports)
    .filter((k) => !k.includes('*'))
    .map((k) => `@uxf8/learn.ui${k.slice(1)}`);
  writeFileSync(
    join(app, 'exports.mjs'),
    `
    const specs = ${JSON.stringify(resolves)};
    const bad = [];
    for (const s of specs) { try { import.meta.resolve(s); } catch (e) { bad.push(s); } }
    const { defineCustomElement } = await import('@uxf8/learn.ui/components/lk-button');
    console.log(JSON.stringify({ bad, ce: typeof defineCustomElement }));`,
  );
  const out = JSON.parse(run('node', ['exports.mjs'], app));
  check(`all ${resolves.length} exports resolve`, out.bad.length === 0, out.bad.join(', '));
  check('components import without @stencil/core installed', out.ce === 'function');

  // 4. Types compile for a consumer.
  writeFileSync(
    join(app, 'types.ts'),
    `
    import type { Components, JSX } from '@uxf8/learn.ui';
    import { defineCustomElement } from '@uxf8/learn.ui/components/lk-button';
    export const a: Components.LkButton = { variant: 'primary', size: 'md', disabled: false, type: 'button' };
    export const b: JSX.LkGridItem = { span: 6 };
    export const c: Components.LkHeading = { level: 2, size: 'lg' };
    export { defineCustomElement };
    // @ts-expect-error an unknown variant must be rejected
    export const bad: Components.LkButton = { variant: 'nope', size: 'md', disabled: false, type: 'button' };`,
  );
  const tsc = join(dirname(require.resolve('typescript/package.json')), 'bin/tsc');
  for (const [label, opts] of [
    ['bundler resolution', { module: 'esnext', moduleResolution: 'bundler' }],
    [
      'nodenext with skipLibCheck',
      { module: 'nodenext', moduleResolution: 'nodenext', skipLibCheck: true },
    ],
  ]) {
    writeFileSync(
      join(app, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          target: 'es2022',
          lib: ['es2022', 'dom'],
          noEmit: true,
          ...opts,
        },
        files: ['types.ts'],
      }),
    );
    try {
      run('node', [tsc, '-p', '.'], app);
      check(`types compile (${label})`, true);
    } catch (e) {
      check(
        `types compile (${label})`,
        false,
        String(e.stdout).split('\n').slice(0, 3).join(' | '),
      );
    }
  }

  // 5. Load the installed files straight into a real browser: no bundler, so any bare import left in the
  // custom-elements build (like @stencil/core) would fail here, as it would for a consumer without it.
  writeFileSync(
    join(app, 'index.html'),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>c</title>
    <link rel="stylesheet" href="/node_modules/@uxf8/learn.ui/dist/tokens.css"></head>
    <body><lk-button id="a" variant="primary">Hi</lk-button>
    <script type="module">import { defineCustomElement } from '/node_modules/@uxf8/learn.ui/dist/components/lk-button.js'; defineCustomElement();</script></body></html>`,
  );
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const { existsSync } = await import('node:fs');
  const server = createServer((req, res) => {
    const p = join(app, req.url === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(app) || !existsSync(p)) {
      res.writeHead(404).end();
      return;
    }
    res
      .writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' })
      .end(readFileSync(p));
  }).listen(0);
  const port = server.address().port;
  const { chromium } = await import(
    pathToFileURL(require.resolve('@playwright/test')).href.replace(/index\.js$/, 'index.mjs')
  );
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(`http://localhost:${port}/`);
  await page
    .waitForFunction(
      () => document.querySelector('#a')?.shadowRoot?.querySelector('button'),
      null,
      { timeout: 5000 },
    )
    .catch(() => {});
  const bg = await page.evaluate(() => {
    const b = document.querySelector('#a')?.shadowRoot?.querySelector('button');
    return b ? getComputedStyle(b).backgroundColor : null;
  });
  check(
    'the installed components render a styled lk-button in Chromium',
    bg !== null && bg !== 'rgba(0, 0, 0, 0)',
    `background: ${bg}`,
  );
  check('no page errors or failed requests', problems.length === 0, problems.join(', '));
  await browser.close();
  server.close();
} catch (e) {
  check('verification ran', false, String(e.stderr ?? e.message ?? e).slice(0, 600));
} finally {
  rmSync(work, { recursive: true, force: true });
}
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log('\nPackage verified. Nothing was published.');
