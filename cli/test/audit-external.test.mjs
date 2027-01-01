import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BIN = process.env.WEBEDITHOR_TEST_BIN || fileURLToPath(new URL('../bin/webedithor.js', import.meta.url));

test('audit solo solicita enlaces e imágenes con --check-external', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'webedithor-audit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const archivo = join(dir, 'page.json');
  const href = 'https://example.invalid/info';
  const src = 'https://example.invalid/foto.jpg';
  const nodo = (type, content, children = []) => ({ id: type, type, content, children });
  const page = nodo('page', { title: 'Prueba', lang: 'es' }, [
    nodo('section', {}, [
      nodo('heading', { level: 1, text: 'Inicio' }),
      nodo('button', { text: 'Información', href }),
      nodo('image', { alt: 'Foto', src }),
    ]),
  ]);
  writeFileSync(archivo, JSON.stringify({ app: 'editor-landings', version: 1, page }));

  // Sustituir fetch antes de cargar la CLI y registrar cada llamada sin acceder a la red.
  const mock = `globalThis.fetch = async (url) => {
    console.error('fetch ' + url);
    return new Response(null, { status: 200 });
  };`;
  function ejecutar(...opciones) {
    const args = ['--import', 'data:text/javascript,' + encodeURIComponent(mock), BIN, 'audit', archivo, '--json', ...opciones];
    const r = spawnSync(process.execPath, args, { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const llamadas = r.stderr.split(/\r?\n/).filter(s => s.startsWith('fetch '));
    return { llamadas: llamadas.sort(), total: JSON.parse(r.stdout).summary.externalChecked };
  }

  assert.deepEqual(ejecutar(), { llamadas: [], total: 0 });
  assert.deepEqual(ejecutar('--check-external'), { llamadas: ['fetch ' + src, 'fetch ' + href].sort(), total: 2 });
});
