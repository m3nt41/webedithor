// Pruebas de la CLI. Sin dependencias: node:test. Ejecutan la CLI de verdad (proceso aparte) en carpetas temporales.
// Correr:  cd cli && npm test      (o, desde la raíz del repo:  node --test cli/test/cli.test.mjs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// El mismo conjunto de pruebas sirve para el código fuente y para el .tgz instalado.
const BIN = process.env.WEBEDITHOR_TEST_BIN || fileURLToPath(new URL('../bin/webedithor.js', import.meta.url));
const run = (args, opts = {}) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8', ...opts });
const carpeta = () => mkdtempSync(join(tmpdir(), 'webedithor-cli-'));
const limpiar = (d) => rmSync(d, { recursive: true, force: true });

test('page commands reject extra paths before reading or writing', () => {
  const d = carpeta();
  try {
    const page = fileURLToPath(new URL('../../docs/ejemplo-pagina.json', import.meta.url));
    for (const command of ['check', 'audit', 'export', 'publish']) {
      const out = join(d, command);
      const options = command === 'export' ? ['-o', out] : command === 'publish' ? ['--out', out] : [];
      const result = run([command, page, 'missing.json', ...options]);
      assert.equal(result.status, 2, command);
      assert.match(result.stderr, /Usage: webedithor/);
      assert.equal(existsSync(out), false, command);
    }
  } finally { limpiar(d); }
});

// Una página a mano (con el envoltorio del editor) llena de problemas conocidos.
const nodo = (type, extra = {}) => ({ id: 'x' + Math.random().toString(36).slice(2, 8), type, name: extra.name ?? type, styles: { base: {}, mobile: {}, ...(extra.styles ?? {}) }, content: extra.content ?? {}, animation: null, children: extra.children ?? [] });
function paginaMala() {
  const grande = 'data:image/png;base64,' + 'A'.repeat(600 * 1024); // ~600 KB incrustados
  return {
    app: 'editor-landings', version: 1,
    page: nodo('page', { content: { title: 'Mi landing' }, children: [
      nodo('section', { name: 'Hero', content: { anchor: 'inicio' }, children: [
        nodo('heading', { name: 'Uno', content: { text: 'Uno', level: 1 } }),
        nodo('heading', { name: 'Dos', content: { text: 'Dos', level: 1 } }),
        nodo('heading', { name: 'Salto', content: { text: 'Salto', level: 4 } }),
        nodo('image', { name: 'Foto', content: { src: grande, alt: '' } }),
        nodo('button', { name: 'Roto', content: { text: 'Ir', href: '#no-existe' } }),
        nodo('button', { name: 'Vacío', content: { text: '', href: '#' } }),
        nodo('text', { name: 'Gris', content: { text: 'Texto casi invisible' }, styles: { base: { color: '#cccccc', background: '#ffffff' } } }),
      ] }),
    ] }),
  };
}

test('help, version y comandos desconocidos', () => {
  const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  const result = run(['--version']);
  assert.equal(result.status, 0);
  assert.equal(result.stdout.trim(), version);
  const ayuda = run(['--help']);
  assert.equal(ayuda.status, 0);
  for (const c of ['create', 'dev', 'plan', 'check', 'audit', 'export', 'publish']) assert.match(ayuda.stdout, new RegExp(c));
  assert.match(run(['plan', '--help']).stdout, /--strict/);
  assert.equal(run(['audit', '--help']).status, 0);
  const mal = run(['no-existe']);
  assert.equal(mal.status, 2);
  assert.match(mal.stderr, /unknown command/);
});

test('create: crea el proyecto, el JSON es una página válida y no pisa carpetas con contenido', () => {
  const d = carpeta();
  try {
    const r = run(['create', join(d, 'mi-sitio'), '--template', 'minimal']);
    assert.equal(r.status, 0, r.stderr);
    for (const f of ['page.json', 'README.md', '.gitignore']) assert.ok(existsSync(join(d, 'mi-sitio', f)), f);
    const datos = JSON.parse(readFileSync(join(d, 'mi-sitio', 'page.json'), 'utf8'));
    assert.equal(datos.page.type, 'page');
    assert.equal(datos.page.content.title, 'Mi sitio');
    assert.equal(datos.page.children.length, 3);
    // segunda vez: la carpeta ya tiene contenido -> falla sin escribir
    const otra = run(['create', join(d, 'mi-sitio')]);
    assert.equal(otra.status, 1);
    assert.match(otra.stderr, /not empty/);
    // plantilla inexistente = mal uso
    assert.equal(run(['create', join(d, 'x'), '--template', 'saas']).status, 2);
  } finally { limpiar(d); }
});

test('create --template local y --style: estilo en la página, reserva en el export, check y audit limpios', () => {
  const d = carpeta();
  try {
    assert.equal(run(['create', join(d, 'cafe'), '--template', 'local']).status, 0);
    const p = join(d, 'cafe', 'page.json');
    const datos = JSON.parse(readFileSync(p, 'utf8'));
    assert.equal(datos.page.content.estilo, 'calido', 'la plantilla local nace en Cálido');
    assert.equal(datos.page.children.length, 10);
    assert.equal(run(['check', p, '--strict']).status, 0, 'check sin errores ni avisos');
    const a = run(['audit', p, '--json']);
    const hallazgos = JSON.parse(a.stdout).findings ?? JSON.parse(a.stdout);
    assert.ok(!JSON.stringify(hallazgos).includes('"Botón" has a placeholder link'), 'el botón de la reserva no cuenta como enlace');
    const out = join(d, 'cafe', 'index.html');
    assert.equal(run(['export', p, '-o', out]).status, 0);
    const html = readFileSync(out, 'utf8');
    assert.match(html, /<form [^>]*data-rsv="50600000000"/);
    assert.ok(html.includes('@font-face'), 'Cálido mete su letra');
    // --style cambia el de la plantilla; uno raro = mal uso
    assert.equal(run(['create', join(d, 'ed'), '--template', 'local', '--style', 'editorial']).status, 0);
    assert.equal(JSON.parse(readFileSync(join(d, 'ed', 'page.json'), 'utf8')).page.content.estilo, 'editorial');
    assert.equal(run(['create', join(d, 'x'), '--style', 'neon']).status, 2);
  } finally { limpiar(d); }
});

test('plan: convierte el ejemplo de la guía a JSON editable, validable y exportable', () => {
  const d = carpeta();
  try {
    const ejemplo = fileURLToPath(new URL('../../docs/plan-ejemplo.json', import.meta.url));
    const p = join(d, 'panaderia', 'page.json');
    const r = run(['plan', ejemplo, '-o', p, '--strict']);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stderr, '');
    const texto = readFileSync(p, 'utf8');
    const { app, version, page } = JSON.parse(texto);
    assert.equal(app, 'editor-landings');
    assert.equal(version, 1);
    assert.equal(page.content.title, 'Panadería La Hogaza');
    assert.equal(page.content.estilo, 'calido');
    assert.equal(page.children.length, JSON.parse(readFileSync(ejemplo, 'utf8')).secciones.length);

    const check = run(['check', p, '--strict']);
    assert.equal(check.status, 0, check.stdout + check.stderr);
    const out = join(d, 'index.html');
    const exported = run(['export', p, '-o', out]);
    assert.equal(exported.status, 0, exported.stderr);
    assert.match(readFileSync(out, 'utf8'), /<title>Panadería La Hogaza<\/title>/);

    const repetido = run(['plan', ejemplo, '-o', p]);
    assert.equal(repetido.status, 1);
    assert.match(repetido.stderr, /already exists/);
    assert.equal(readFileSync(p, 'utf8'), texto);
  } finally { limpiar(d); }
});

test('plan: acepta planes de chat, separa los avisos y protege la salida en modo estricto', () => {
  const d = carpeta();
  try {
    const f = join(d, 'plan.json');
    const p = join(d, 'page.json');
    const plan = { plan: 1, titulo: 'Mi estudio', secciones: [{ bloque: 'hero', variante: 'oscuro', valores: { 3: { texto: 'Hablemos', enlace: '#no-existe' } } }] };
    writeFileSync(f, 'Aquí tienes el plan:\n```json\n' + JSON.stringify(plan) + '\n```\n');

    const r = run(['plan', f]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout).page.content.title, 'Mi estudio');
    assert.match(r.stderr, /warning: .*#no-existe/);

    const estricto = run(['plan', f, '--out', p, '--strict']);
    assert.equal(estricto.status, 1);
    assert.match(estricto.stderr, /warning: .*#no-existe/);
    assert.equal(estricto.stdout, '');
    assert.equal(existsSync(p), false);

    writeFileSync(f, '{ "plan": 2, "secciones": [');
    const roto = run(['plan', f, '-o', p]);
    assert.equal(roto.status, 1);
    assert.match(roto.stderr, /^error: /);
    assert.equal(existsSync(p), false);

    writeFileSync(f, r.stdout);
    const pagina = run(['plan', f, '-o', p]);
    assert.equal(pagina.status, 1);
    assert.match(pagina.stderr, /already page JSON/);
    assert.equal(existsSync(p), false);
    assert.equal(run(['plan']).status, 2);
  } finally { limpiar(d); }
});

test('export: produce un HTML completo igual al del exportador del editor', async () => {
  const d = carpeta();
  try {
    run(['create', join(d, 'p'), '--template', 'landing']);
    const out = join(d, 'p', 'dist', 'index.html');
    const r = run(['export', join(d, 'p', 'page.json'), '-o', out]);
    assert.equal(r.status, 0, r.stderr);
    const html = readFileSync(out, 'utf8');
    assert.match(html, /^<!doctype html>/i);
    assert.match(html, /<title>P<\/title>/);
    // misma salida que llamar al exportador directamente
    const { exportHTML, normalizePage } = await import('../src/lib/editor.js');
    const datos = JSON.parse(readFileSync(join(d, 'p', 'page.json'), 'utf8'));
    assert.equal(html, exportHTML(normalizePage(datos.page)));
    assert.equal(run(['export']).status, 2); // falta el archivo
    assert.equal(run(['export', join(d, 'nope.json')]).status, 1);
  } finally { limpiar(d); }
});

test('check, export y publish conservan las tarjetas ampliables', () => {
  const d = carpeta();
  try {
    const grid = nodo('container', { children: ['Casa', 'Jardín'].map(text =>
      nodo('container', { children: [nodo('text', { content: { text } })] })) });
    grid.animation = { agrandar: { effect: 'ancha', vel: 'lento' } };
    const page = nodo('page', { children: [nodo('section', { children: [grid] })] });
    const input = join(d, 'page.json');
    const out = join(d, 'page.html');
    const site = join(d, 'site');
    writeFileSync(input, JSON.stringify({ app: 'editor-landings', version: 1, page }));
    const check = run(['check', input, '--strict']);
    assert.equal(check.status, 0, check.stdout + check.stderr);
    const result = run(['export', input, '-o', out]);
    assert.equal(result.status, 0, result.stderr);
    const html = readFileSync(out, 'utf8');
    assert.equal(html.match(/data-ag="960\|500"/g)?.length, 2);
    assert.match(html, /\.showModal\(/);
    const published = run(['publish', input, '--out', site]);
    assert.equal(published.status, 0, published.stderr);
    assert.equal(readFileSync(join(site, 'index.html'), 'utf8'), html);
  } finally { limpiar(d); }
});

test('check, export y publish respetan el relleno móvil de la marquesina de borde a borde', () => {
  const d = carpeta();
  try {
    const cinta = nodo('container', {
      content: { marquesina: { ancho: 'borde' } },
      children: [nodo('text', { content: { text: 'Cinta' } })],
    });
    const section = nodo('section', {
      styles: { base: { paddingLeft: '64px', paddingRight: '64px' }, mobile: { padding: '20px' } },
      children: [cinta],
    });
    const page = nodo('page', { children: [section] });
    const input = join(d, 'page.json'), out = join(d, 'page.html'), site = join(d, 'site');
    writeFileSync(input, JSON.stringify({ app: 'editor-landings', version: 1, page }));
    const check = run(['check', input, '--strict']);
    assert.equal(check.status, 0, check.stdout + check.stderr);
    const result = run(['export', input, '-o', out]);
    assert.equal(result.status, 0, result.stderr);
    const html = readFileSync(out, 'utf8');
    for (const lado of ['left', 'right']) {
      assert.ok(html.includes(`margin-${lado}:calc(-1 * (64px))`));
      assert.ok(html.includes(`margin-${lado}:calc(-1 * (20px))`));
    }
    const published = run(['publish', input, '--out', site]);
    assert.equal(published.status, 0, published.stderr);
    assert.equal(readFileSync(join(site, 'index.html'), 'utf8'), html);
  } finally { limpiar(d); }
});

test('export y publish conservan el scroll adaptativo y la pausa de la marquesina', async () => {
  const { createPage, createBlock } = await import('../src/lib/editor.js');
  const d = carpeta();
  try {
    for (const [mode, story, enabled, firefoxOnly] of [
      [undefined, false, false, false],
      [undefined, true, true, true],
      [false, true, false, false],
      [true, false, true, false],
    ]) {
      const page = createPage();
      delete page.content.smoothScroll;
      if (mode !== undefined) page.content.smoothScroll = mode;
      if (story) page.children.push(createBlock('scene', 'apiladas'));
      page.children.push(createBlock('marquesina', 'cintaClaro'));
      const input = join(d, 'page.json');
      const out = join(d, 'page.html');
      const site = join(d, 'site-' + mode + '-' + story);
      writeFileSync(input, JSON.stringify({ app: 'editor-landings', version: 1, page }));
      const result = run(['export', input, '-o', out]);
      assert.equal(result.status, 0, result.stderr);
      const html = readFileSync(out, 'utf8');
      assert.equal(html.includes('html.lenis'), enabled);
      assert.equal(html.includes("navigator.userAgent.includes('Firefox/')"), firefoxOnly);
      assert.match(html, /@media \(hover:hover\) and \(pointer:fine\)\{[^{}]+:hover>\.mq-p\{animation-play-state:paused/);
      const published = run(['publish', input, '--out', site]);
      assert.equal(published.status, 0, published.stderr);
      assert.equal(readFileSync(join(site, 'index.html'), 'utf8'), html);
    }
  } finally { limpiar(d); }
});

test('audit: una plantilla recién creada no tiene errores', () => {
  const d = carpeta();
  try {
    run(['create', join(d, 'p'), '--template', 'landing']);
    const r = run(['audit', join(d, 'p', 'page.json'), '--json']);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(JSON.parse(r.stdout).summary.errors, 0);
  } finally { limpiar(d); }
});

test('audit: detecta los problemas conocidos de una página mala', () => {
  const d = carpeta();
  try {
    const f = join(d, 'mala.json');
    writeFileSync(f, JSON.stringify(paginaMala()));
    const r = run(['audit', f, '--json']);
    assert.equal(r.status, 1, 'con errores sale 1');
    const { findings, summary } = JSON.parse(r.stdout);
    const reglas = new Set(findings.map((x) => x.rule));
    for (const regla of ['h1-multiple', 'heading-order', 'img-alt', 'image-heavy', 'anchor-broken', 'link-placeholder', 'button-name', 'contrast', 'title-default']) {
      assert.ok(reglas.has(regla), `falta la regla ${regla}; salieron: ${[...reglas].join(', ')}`);
    }
    assert.ok(summary.errors >= 3);
    // el modo legible también corre y respeta el código de salida
    assert.equal(run(['audit', f]).status, 1);
  } finally { limpiar(d); }
});

test('audit: reconoce anclas codificadas y conserva el enlace original en los errores', () => {
  const d = carpeta();
  try {
    const f = join(d, 'enlaces.json');
    const auditar = (...enlaces) => {
      const children = enlaces.map((href) => nodo('button', { content: { text: 'Ir', href } }));
      const seccion = nodo('section', { content: { anchor: 'details' }, children });
      writeFileSync(f, JSON.stringify({ app: 'editor-landings', version: 1, page: nodo('page', { children: [seccion] }) }));
      return run(['audit', f, '--json']);
    };
    const ok = auditar('#details', '#%64etails', '', '#');
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    const enlaces = JSON.parse(ok.stdout).findings.filter((x) => x.area === 'links');
    assert.deepEqual(enlaces.map((x) => x.rule), ['link-placeholder', 'link-placeholder']);

    for (const href of ['#%6Dissing', '#%ZZ', '#%2564etails']) {
      const roto = auditar(href);
      assert.equal(roto.status, 1, href);
      const error = JSON.parse(roto.stdout).findings.find((x) => x.rule === 'anchor-broken');
      assert.ok(error?.message.includes(href), href);
    }
  } finally { limpiar(d); }
});

test('audit: la meta description, el Open Graph y el idioma del editor se reconocen', () => {
  const d = carpeta();
  try {
    const reglas = (pagina) => {
      const f = join(d, 'p.json');
      writeFileSync(f, JSON.stringify(pagina));
      return new Set(JSON.parse(run(['audit', f, '--json']).stdout).findings.map((x) => x.rule));
    };
    const base = (content) => ({ app: 'editor-landings', version: 1, page: nodo('page', { content: { title: 'Una página de prueba', ...content }, children: [nodo('section', { children: [nodo('heading', { content: { text: 'Hola', level: 1 } })] })] }) });
    // sin nada: avisa de la descripción, nota de Open Graph y nota de idioma
    const sin = reglas(base({}));
    assert.ok(sin.has('meta-description') && sin.has('open-graph') && sin.has('html-lang'));
    // con descripción (de largo ideal), imagen e idioma: no queda ningún aviso de SEO de esos tres
    const completa = reglas(base({ description: 'Estudio de diseño web en San José: landings rápidas, animadas y fáciles de editar.', ogImage: 'https://ejemplo.com/portada.jpg', lang: 'es' }));
    for (const r of ['meta-description', 'description-short', 'description-long', 'open-graph', 'og-image', 'html-lang']) assert.ok(!completa.has(r), `no debería salir ${r}`);
    // descripción corta y larga; descripción sin imagen
    assert.ok(reglas(base({ description: 'Corta' })).has('description-short'));
    assert.ok(reglas(base({ description: 'x'.repeat(200) })).has('description-long'));
    assert.ok(reglas(base({ description: 'Estudio de diseño web en San José: landings rápidas, animadas y fáciles.' })).has('og-image'));
  } finally { limpiar(d); }
});

test('audit --strict: las advertencias también fallan', () => {
  const d = carpeta();
  try {
    run(['create', join(d, 'p'), '--template', 'minimal']); // título "P": una advertencia de título corto
    const f = join(d, 'p', 'page.json');
    assert.equal(run(['audit', f]).status, 0);
    assert.equal(run(['audit', f, '--strict']).status, 1);
  } finally { limpiar(d); }
});

test('publish: prepara la carpeta según el destino y rechaza destinos desconocidos', () => {
  const d = carpeta();
  try {
    run(['create', join(d, 'p'), '--template', 'minimal']);
    const f = join(d, 'p', 'page.json');
    assert.equal(run(['publish', f, '--out', join(d, 's1')]).status, 0);
    assert.ok(existsSync(join(d, 's1', 'index.html')));
    assert.equal(run(['publish', f, '--to', 'github-pages', '--out', join(d, 's2')]).status, 0);
    assert.ok(existsSync(join(d, 's2', '.nojekyll')));
    const mal = run(['publish', f, '--to', 'ftp']);
    assert.equal(mal.status, 2);
    assert.match(mal.stderr, /unknown target/);
  } finally { limpiar(d); }
});

test('dev: sirve el editor en 127.0.0.1 y nada más', async () => {
  const d = carpeta();
  const editor = join(d, 'editor.html');
  writeFileSync(editor, '<!doctype html><title>fake editor</title>');
  const puerto = 20000 + Math.floor(Math.random() * 20000);
  const env = { ...process.env, WEBEDITHOR_EDITOR: editor };
  if (process.env.WEBEDITHOR_TEST_BIN) delete env.WEBEDITHOR_EDITOR;
  const hijo = spawn(process.execPath, [BIN, 'dev', '--port', String(puerto)], { env });
  try {
    await new Promise((ok, mal) => {
      const t = setTimeout(() => mal(new Error('dev no arrancó')), 8000);
      hijo.stdout.on('data', (b) => { if (String(b).includes('Editor running')) { clearTimeout(t); ok(); } });
      hijo.on('exit', (c) => { clearTimeout(t); mal(new Error('dev terminó con código ' + c)); });
    });
    const ok = await fetch(`http://127.0.0.1:${puerto}/`);
    assert.equal(ok.status, 200);
    const expected = process.env.WEBEDITHOR_TEST_BIN ? new URL('../../dist/editor.html', import.meta.url) : editor;
    assert.ok(Buffer.from(await ok.arrayBuffer()).equals(readFileSync(expected)), 'dev sirve el editor esperado');
    assert.equal((await fetch(`http://127.0.0.1:${puerto}/package.json`)).status, 404);
  } finally { hijo.kill(); limpiar(d); }
});

test('dev: si falta el editor compilado, lo explica', () => {
  const r = run(['dev'], { env: { ...process.env, WEBEDITHOR_EDITOR: join(tmpdir(), 'no-existe-editor.html') } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /npm run build/);
});

test('audit: mide también las imágenes de fondo (sección y versión móvil)', () => {
  const d = carpeta();
  try {
    const f = join(d, 'p.json');
    const g = 'data:image/png;base64,' + 'A'.repeat(600 * 1024);
    const pagina = (styles) => JSON.stringify(nodo('page', { content: { title: 'Una página' }, children: [nodo('section', { name: 'Portada', styles, children: [nodo('heading', { name: 'h', content: { text: 'a', level: 1 } })] })] }));
    const pesadas = () => JSON.parse(run(['audit', f, '--json']).stdout);
    const cuenta = () => JSON.stringify(pesadas()).split('"image-heavy"').length - 1;
    writeFileSync(f, pagina({ base: { fondoImagen: g }, mobile: {} })); assert.equal(cuenta(), 1);
    writeFileSync(f, pagina({ base: {}, mobile: { fondoImagen: g } })); assert.equal(cuenta(), 1);
    writeFileSync(f, pagina({ base: { fondoImagen: g }, mobile: { fondoImagen: g } })); assert.equal(cuenta(), 1, 'la misma imagen se cuenta una vez');
    writeFileSync(f, pagina({ base: {}, mobile: {} })); assert.equal(cuenta(), 0);
  } finally { limpiar(d); }
});

test('check: dice qué se descartaría, dónde y qué vale; códigos de salida', () => {
  const d = carpeta();
  try {
    const f = join(d, 'p.json');
    const buena = nodo('page', { content: { title: 'Bien' }, children: [nodo('section', { name: 'S', children: [nodo('heading', { name: 'h', content: { text: 'Hola', level: 1 } })] })] });
    writeFileSync(f, JSON.stringify({ app: 'editor-landings', version: 1, page: buena }));
    let r = run(['check', f]);
    assert.equal(r.status, 0); assert.match(r.stdout, /Todo bien/);
    const mala = structuredClone(buena); mala.children[0].styles.base.colour = 'red'; mala.children[0].animation = { tresd: { effect: 'fija' } };
    writeFileSync(f, JSON.stringify(mala));
    r = run(['check', f]);
    assert.equal(r.status, 0, 'solo avisos: se abre');
    assert.match(r.stdout, /«color»/); assert.match(r.stdout, /page\.children\[0\]\.styles\.base\.colour/);
    assert.equal(run(['check', f, '--strict']).status, 1, '--strict: los avisos cuentan como fallo');
    const j = JSON.parse(run(['check', f, '--json']).stdout);
    assert.equal(j.ok, true); assert.ok(j.avisos.length >= 2 && j.avisos.every((a) => a.donde && a.mensaje));
    const dup = structuredClone(buena); dup.children[0].children.push({ ...dup.children[0].children[0] });
    writeFileSync(f, JSON.stringify(dup));
    assert.equal(run(['check', f]).status, 1, 'ids repetidos: error, salida 1');
    writeFileSync(f, '{ esto no es json');
    assert.equal(JSON.parse(run(['check', f, '--json']).stdout).ok, false);
    assert.equal(run(['check']).status, 2, 'sin archivo: uso incorrecto');
  } finally { limpiar(d); }
});

test('acepta un BOM UTF-8 al inicio del JSON en check, audit, export y publish', () => {
  const d = carpeta();
  try {
    const ejemplo = fileURLToPath(new URL('../../docs/ejemplo-pagina.json', import.meta.url));
    const texto = readFileSync(ejemplo, 'utf8');
    const limpio = join(d, 'limpio.json');
    const conBom = join(d, 'bom.json');
    writeFileSync(limpio, texto);
    writeFileSync(conBom, '\uFEFF' + texto);

    const estricto = run(['check', conBom, '--strict']);
    assert.equal(estricto.status, 0, estricto.stdout + estricto.stderr);

    const auditLimpio = JSON.parse(run(['audit', limpio, '--json']).stdout);
    const auditBom = JSON.parse(run(['audit', conBom, '--json']).stdout);
    assert.deepEqual(auditBom.summary, auditLimpio.summary);
    assert.deepEqual(auditBom.findings, auditLimpio.findings);

    const htmlLimpio = join(d, 'limpio.html');
    const htmlBom = join(d, 'bom.html');
    assert.equal(run(['export', limpio, '-o', htmlLimpio]).status, 0);
    assert.equal(run(['export', conBom, '-o', htmlBom]).status, 0);
    assert.equal(readFileSync(htmlBom, 'utf8'), readFileSync(htmlLimpio, 'utf8'));

    const sitioLimpio = join(d, 'sitio-limpio');
    const sitioBom = join(d, 'sitio-bom');
    assert.equal(run(['publish', limpio, '--to', 'static', '--out', sitioLimpio]).status, 0);
    assert.equal(run(['publish', conBom, '--to', 'static', '--out', sitioBom]).status, 0);
    assert.equal(readFileSync(join(sitioBom, 'index.html'), 'utf8'), readFileSync(join(sitioLimpio, 'index.html'), 'utf8'));

    // JSON inválido sigue fallando, con y sin BOM; check --json sigue dando un informe parseable.
    const roto = join(d, 'roto.json');
    for (const prefijo of ['', '\uFEFF']) {
      writeFileSync(roto, prefijo + '{ esto no es json');
      assert.equal(run(['check', roto]).status, 1);
      const informe = run(['check', roto, '--json']);
      assert.equal(informe.status, 1);
      const json = JSON.parse(informe.stdout);
      assert.equal(json.ok, false);
      assert.ok(json.errores.length >= 1);
      assert.equal(run(['audit', roto, '--json']).status, 1);
      assert.equal(run(['export', roto, '-o', join(d, 'x.html')]).status, 1);
      assert.equal(run(['publish', roto, '--out', join(d, 'x')]).status, 1);
    }
  } finally { limpiar(d); }
});
