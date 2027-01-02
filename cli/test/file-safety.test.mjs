// Solo archivos desechables. También se ejecuta contra el paquete instalado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = process.env.WEBEDITHOR_TEST_BIN || fileURLToPath(new URL('../bin/webedithor.js', import.meta.url));
const page = readFileSync(new URL('../../docs/ejemplo-pagina.json', import.meta.url));
const plan = readFileSync(new URL('../../docs/plan-ejemplo.json', import.meta.url));

function workspace(t, input = 'page.json', data = page) {
  const cwd = mkdtempSync(join(tmpdir(), 'webedithor-output-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const path = name => join(cwd, name);
  writeFileSync(path(input), data);
  function run(args, status = 0, preload = []) {
    const r = spawnSync(process.execPath, [...preload, bin, ...args], { cwd, encoding: 'utf8' });
    assert.ifError(r.error);
    assert.ok(readFileSync(path(input)).equals(data), 'input bytes changed');
    assert.equal(r.status, status, r.stderr || r.stdout);
    if (status) {
      assert.match(r.stderr, /^error: /m);
      assert.doesNotMatch(r.stderr, /\n\s+at /);
      assert.doesNotMatch(r.stdout, /Exported|Prepared|Created/);
    }
    return r;
  }
  return { path, run };
}

test('export refuses the editable JSON with a clear diagnostic', t => {
  const { run } = workspace(t);
  const result = run(['export', 'page.json', '-o', 'page.json'], 1);
  assert.match(result.stderr, /input file/);
});

for (const output of ['page.html', './sub/../page.html', 'absolute', 'default']) {
  test('export protects its input: ' + output, t => {
    const { path, run } = workspace(t, 'page.html');
    const args = output === 'default' ? [] : ['-o', output === 'absolute' ? path('page.html') : output];
    run(['export', 'page.html', ...args], 1);
  });
}

test('export respects the filesystem case rules', t => {
  const { run, path } = workspace(t, 'page.html');
  run(['export', 'page.html', '-o', 'PAGE.HTML'], lstatSync(path('PAGE.HTML'), { throwIfNoEntry: false }) ? 1 : 0);
});

function makeLink(t, fn) {
  try { fn(); return true; } catch (e) {
    if (!['EPERM', 'EACCES', 'ENOSYS', 'ENOTSUP'].includes(e.code)) throw e;
    t.skip('Cannot create link: ' + e.code);
    return false;
  }
}

test('export and publish protect hard links to the input', t => {
  const { path, run } = workspace(t);
  if (!makeLink(t, () => linkSync(path('page.json'), path('index.html')))) return;
  run(['export', 'page.json', '-o', 'index.html'], 1);
  run(['publish', 'page.json', '-o', '.'], 1);
});

test('a directory alias cannot hide the input', t => {
  const { path, run } = workspace(t, 'index.html');
  mkdirSync(path('out'));
  if (!makeLink(t, () => symlinkSync(path('.'), path('out/alias'), process.platform === 'win32' ? 'junction' : 'dir'))) return;
  run(['publish', 'index.html', '-o', 'out/alias'], 1);
});

test('export rejects symbolic links including dangling ones', t => {
  const { path, run } = workspace(t);
  for (const name of ['page.json', 'missing']) {
    const out = name + '.html';
    if (!makeLink(t, () => symlinkSync(path(name), path(out), 'file'))) return;
    run(['export', 'page.json', '-o', out], 1);
    assert.ok(lstatSync(path(out)).isSymbolicLink());
  }
  assert.equal(lstatSync(path('missing'), { throwIfNoEntry: false }), undefined);
});

test('publish rejects a link at the output even when it points to a directory', t => {
  const { path, run } = workspace(t);
  mkdirSync(path('site'));
  mkdirSync(path('other'));
  if (!makeLink(t, () => symlinkSync(path('other'), path('site/index.html'), process.platform === 'win32' ? 'junction' : 'dir'))) return;
  const result = run(['publish', 'page.json', '--to', 'github-pages'], 1);
  assert.match(result.stderr, /symbolic link/);
  assert.deepEqual(readdirSync(path('site')), ['index.html']);
});

test('export creates custom paths once and regenerates HTML only', t => {
  const { path, run } = workspace(t);
  for (const name of ['out/custom.txt', 'other.json', 'out/page.HTM', 'index.html']) {
    const args = ['export', 'page.json', '-o', name];
    run(args);
    writeFileSync(path(name), 'previous');
    const html = /\.html?$/i.test(name);
    run(args, html ? 0 : 1);
    assert.equal(readFileSync(path(name), 'utf8').startsWith('<!doctype html>'), html);
    if (!html) assert.equal(readFileSync(path(name), 'utf8'), 'previous');
  }
});

for (const name of ['index.html', '.nojekyll']) {
  test('publish protects ' + name + ' as input', t => {
    const { path, run } = workspace(t, name);
    run(['publish', name, '--to', 'github-pages', '-o', '.'], 1);
    assert.deepEqual(readdirSync(path('.')), [name]);
  });
}

for (const marker of ['directory', 'nonempty']) {
  test('publish checks ' + marker + ' marker before changing index.html', t => {
    const { path, run } = workspace(t);
    mkdirSync(path('site'));
    writeFileSync(path('site/index.html'), 'old');
    const file = path('site/.nojekyll');
    if (marker === 'directory') mkdirSync(file);
    else writeFileSync(file, 'keep');
    run(['publish', 'page.json', '--to', 'github-pages'], 1);
    assert.equal(readFileSync(path('site/index.html'), 'utf8'), 'old');
    if (marker === 'nonempty') assert.equal(readFileSync(file, 'utf8'), 'keep');
  });
}

test('publish regenerates both targets without touching other files or an empty marker', t => {
  const { path, run } = workspace(t);
  const args = ['publish', 'page.json', '--to', 'github-pages'];
  run(args);
  const before = lstatSync(path('site/.nojekyll'), { bigint: true });
  writeFileSync(path('site/extra'), 'keep');
  for (const target of [args, ['publish', 'page.json']]) {
    writeFileSync(path('site/index.html'), 'old');
    run(target);
    assert.match(readFileSync(path('site/index.html'), 'utf8'), /^<!doctype html>/i);
  }
  assert.equal(lstatSync(path('site/.nojekyll'), { bigint: true }).mtimeNs, before.mtimeNs);
  assert.equal(readFileSync(path('site/extra'), 'utf8'), 'keep');
});

test('read-only HTML stays intact and writable HTML keeps its mode', t => {
  const { path, run } = workspace(t);
  const out = path('page.html');
  writeFileSync(out, 'old');
  chmodSync(out, 0o444);
  try {
    run(['export', 'page.json'], 1);
    assert.equal(readFileSync(out, 'utf8'), 'old');
  } finally { chmodSync(out, 0o640); }
  const mode = lstatSync(out).mode;
  run(['export', 'page.json']);
  assert.equal(lstatSync(out).mode, mode);
});

test('plan and create refuse to replace existing files', t => {
  const { run, path } = workspace(t, 'plan.json', plan);
  run(['plan', 'plan.json', '-o', 'plan.json'], 1);
  run(['create', '.'], 1);
  assert.deepEqual(readdirSync(path('.')), ['plan.json']);
});

// Inyectar fallos en el proceso hijo sin depender de tiempos ni de los permisos del usuario.
function inject(code) {
  return ['--import', 'data:text/javascript,' + encodeURIComponent(`
    import fs from 'node:fs';
    import { syncBuiltinESMExports } from 'node:module';
    ${code}
    syncBuiltinESMExports();
  `)];
}

test('failed replacement leaves the prior HTML intact and removes the temporary file', t => {
  const { path, run } = workspace(t);
  writeFileSync(path('page.html'), 'previous');
  const fail = inject(`fs.renameSync = () => { throw Object.assign(new Error('busy'), { code: 'EBUSY' }); };`);
  run(['export', 'page.json'], 1, fail);
  assert.equal(readFileSync(path('page.html'), 'utf8'), 'previous');
  assert.deepEqual(readdirSync(path('.')).sort(), ['page.html', 'page.json']);
});

for (const command of ['create', 'export', 'publish']) {
  test(command + ' preserves a new file created after the initial check', t => {
    const { run, path } = workspace(t);
    const name = { create: 'page.json', export: 'page.html', publish: 'index.html' }[command];
    const concurrent = inject(`
      import { join } from 'node:path';
      const mkdir = fs.mkdirSync;
      fs.mkdirSync = (dir, options) => {
        const result = mkdir(dir, options);
        fs.writeFileSync(join(dir, '${name}'), 'keep', { flag: 'wx' });
        return result;
      };
    `);
    const args = command === 'create' ? ['create', 'out'] :
      [command, 'page.json', '-o', command === 'publish' ? 'out' : 'out/page.html'];
    run(args, 1, concurrent);
    assert.equal(readFileSync(path('out/' + name), 'utf8'), 'keep');
  });
}
