// Packs @uxf8/learn.expr exactly as `npm publish` would, installs the tarball into an empty project and checks
// what a consumer gets: the right files, every export resolves, the engine works in Node, and the types compile.
// Nothing is published. Run `pnpm build` first; `pnpm verify:package` does both.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(pkgDir, 'package.json'));
const work = mkdtempSync(join(tmpdir(), 'learn-expr-verify-'));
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
    ['dist/index.js', 'dist/index.d.ts', 'README.md', 'LICENSE', 'CHANGELOG.md'].every((f) =>
      files.includes(`package/${f}`),
    ),
    files.join(', '),
  );
  const stray = files.filter((f) => /\.spec\.|\/src\/|tsbuildinfo|coverage/.test(f));
  check(
    'tarball has no specs, sources or build leftovers',
    stray.length === 0,
    stray.slice(0, 3).join(', '),
  );

  // 2. Install it into an empty project. The engine has no dependencies: nothing else may come with it.
  const app = join(work, 'app');
  mkdirSync(app);
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify({ name: 'consumer', private: true, type: 'module' }),
  );
  run('npm', ['install', '--no-audit', '--no-fund', join(work, tgz)], app);
  const installed = readdirSync(join(app, 'node_modules')).filter((n) => !n.startsWith('.'));
  check(
    'it installs alone, with no dependencies',
    installed.join() === '@uxf8',
    installed.join(', '),
  );

  // 3. The exports resolve and the engine works, in plain Node (no DOM, no bundler).
  writeFileSync(
    join(app, 'use.mjs'),
    `
    import { check, parse, toSpeech, tokenize, equivalent, evaluate, ratio } from '@uxf8/learn.expr';
    const out = {
      speech: toSpeech(parse('1/2 + x^2'), 'en'),
      german: toSpeech(parse('sqrt(9)'), 'de'),
      tokens: tokenize('2x').length,
      same: equivalent(parse('2(x+1)'), parse('2x+2')).verdict === 'equal',
      evaluated: evaluate(parse('3/6'), {}).ok,
      verdict: check('3/6', { kind: 'number', value: ratio(1, 2), form: 'lowestTerms' }).ok,
      right: check('1/2', { kind: 'number', value: ratio(1, 2), form: 'lowestTerms' }).ok,
    };
    console.log(JSON.stringify(out));`,
  );
  const out = JSON.parse(run('node', ['use.mjs'], app));
  check(
    'parse, toSpeech, tokenize, equivalent, evaluate and check work from the installed package',
    out.speech === '1 over 2 plus x squared' &&
      out.german.length > 0 &&
      out.tokens > 0 &&
      out.same === true &&
      out.evaluated === true &&
      out.verdict === false &&
      out.right === true,
    JSON.stringify(out),
  );

  // 4. Types compile for a consumer.
  writeFileSync(
    join(app, 'types.ts'),
    `
    import { check, parse, type AnswerSpec, type MathNode, type Verdict } from '@uxf8/learn.expr';
    const tree: MathNode = parse('x + 1');
    const spec: AnswerSpec = { kind: 'expression', value: 'x + 1' };
    const verdict: Verdict = check('1 + x', spec);
    export { tree, verdict };
    // @ts-expect-error a locale that does not exist must be rejected
    export const bad: import('@uxf8/learn.expr').MathLocale = 'xx';`,
  );
  const tsc = join(dirname(require.resolve('typescript/package.json')), 'bin/tsc');
  for (const [label, opts] of [
    ['bundler resolution', { module: 'esnext', moduleResolution: 'bundler' }],
    ['nodenext, without skipLibCheck', { module: 'nodenext', moduleResolution: 'nodenext' }],
  ]) {
    writeFileSync(
      join(app, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          target: 'es2022',
          lib: ['es2022'],
          types: [],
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
