// Prueba del mecanismo de traducción (src/i18n): elección de idioma, respaldo en español,
// datos entre llaves y que fuera del navegador siempre sea español. Ejecutar: node tests/i18n.mjs  (Node, sin navegador)
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createPage } from '../src/core/tree.js';
import { createBlock } from '../src/blocks/index.js';
import { exportHTML } from '../src/export/exporter.js';
import { fileURLToPath } from 'node:url';
import { BLOCKS } from '../src/blocks/index.js';
import { ELEMENTS, createElement } from '../src/blocks/elements.js';
import { ESTILOS } from '../src/blocks/tema.js';
import { nombreVisible, tieneTraduccion } from '../src/i18n/nombres.js';
import { recorrerTextos, esTextoDeMuestra, tieneMuestra, traducirAncla } from '../src/i18n/muestras.js';
import { casarEnlaces } from '../src/core/plan.js';
import { walk } from '../src/core/tree.js';
import { BASE, IDIOMAS, elegirIdioma, crearT, idioma, t as traducir, guardarIdioma } from '../src/i18n/index.js';

let ok = 0;
const t = (nombre, fn) => { fn(); ok++; console.log('OK  ', nombre); };
const dos = { es: {}, en: {} };

t('gana el idioma guardado', () => {
  assert.equal(elegirIdioma('en', 'es-MX', dos), 'en');
  assert.equal(elegirIdioma('es', 'en-US', dos), 'es');
});
t('sin guardado se usa el del navegador (sin la región)', () => {
  assert.equal(elegirIdioma(null, 'en-US', dos), 'en');
  assert.equal(elegirIdioma(null, 'EN', dos), 'en');
});
t('un idioma que no tenemos, un valor raro o nada -> español', () => {
  assert.equal(elegirIdioma(null, 'fr-FR', dos), BASE);
  assert.equal(elegirIdioma('zz', undefined, dos), BASE);
  assert.equal(elegirIdioma('__proto__', 'constructor', dos), BASE);
});
t('un guardado que no tenemos no tapa al navegador', () => {
  assert.equal(elegirIdioma('de', 'en-GB', dos), 'en');
});

const tr = crearT({ 'a.hola': 'Hello', 'a.n': '{n} effects in {m}' }, { 'a.hola': 'Hola', 'a.solo': 'Solo en español' });
t('traduce con el idioma activo', () => assert.equal(tr('a.hola'), 'Hello'));
t('si falta la clave, respaldo en español', () => assert.equal(tr('a.solo'), 'Solo en español'));
t('si no está en ningún lado, devuelve la clave (también las de Object)', () => {
  assert.equal(tr('a.nada'), 'a.nada');
  assert.equal(tr('toString'), 'toString');
});
t('rellena los datos entre llaves y deja los que faltan', () => {
  assert.equal(tr('a.n', { n: 0, m: 2 }), '0 effects in 2');
  assert.equal(tr('a.n', { n: 3 }), '3 effects in {m}');
  assert.equal(tr('a.n'), '{n} effects in {m}');
});
t('un dato con $ se escribe literal', () => assert.equal(tr('a.n', { n: '$&', m: '$1' }), '$& effects in $1'));

t('fuera del navegador es español y no intenta guardar', () => {
  assert.equal(idioma, BASE);
  assert.equal(typeof traducir, 'function');
  assert.equal(guardarIdioma('es'), false);
});
t('todos los idiomas registrados tienen solo claves que existen en español y textos', () => {
  for (const [codigo, textos] of Object.entries(IDIOMAS)) {
    for (const [clave, texto] of Object.entries(textos)) {
      assert.ok(Object.hasOwn(IDIOMAS[BASE], clave), `${codigo}: sobra la clave ${clave}`);
      assert.equal(typeof texto, 'string', `${codigo}: ${clave} no es texto`);
    }
  }
});

t('todos los idiomas tienen EXACTAMENTE las claves de español, con los mismos datos entre llaves', () => {
  const huecos = (s) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  for (const [codigo, textos] of Object.entries(IDIOMAS)) {
    assert.deepEqual(Object.keys(textos).sort(), Object.keys(IDIOMAS[BASE]).sort(), codigo);
    for (const [clave, texto] of Object.entries(textos)) {
      assert.equal(huecos(texto), huecos(IDIOMAS[BASE][clave]), `${codigo}: ${clave}: datos distintos`);
      assert.ok(texto.trim(), `${codigo}: ${clave} vacío`);
      // muchos textos van dentro de atributos HTML: una comilla doble que el español no tiene los rompería
      if (!IDIOMAS[BASE][clave].includes('"')) assert.ok(!texto.includes('"'), `${codigo}: ${clave} tiene comillas dobles (usa “ ”)`);
      assert.ok(!/<[a-z/]/i.test(texto), `${codigo}: ${clave} lleva HTML`);
    }
  }
});
t('toda clave escrita en el código existe en español', () => {
  const archivos = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  const raiz = fileURLToPath(new URL('../src', import.meta.url));
  const faltan = [];
  for (const f of archivos(raiz)) {
    if (!f.endsWith('.js') || f.includes('/i18n/') || f.includes('lenis')) continue;
    const code = readFileSync(f, 'utf8');
    // t('a.b'), tr('a.b') y las dos ramas de t(cond ? 'a.b' : 'a.c')
    for (const m of code.matchAll(/(?<![\w.])(?:t|tr)\((?:[^()'`]*\? )?'([a-zA-Z]+\.\w+)'(?: : '([a-zA-Z]+\.\w+)')?/g)) {
      for (const k of [m[1], m[2]]) if (k && !Object.hasOwn(IDIOMAS[BASE], k)) faltan.push(`${f.slice(raiz.length)}: ${k}`);
    }
  }
  assert.deepEqual(faltan, []);
});

t('la guía de IA en inglés sale en inglés y respeta el mismo tope de longitud (17 900)', () => {
  // proceso aparte: el idioma se decide una sola vez al cargar, así que se finge un navegador en inglés
  const codigo = `globalThis.window = { localStorage: { getItem: () => 'en' }, navigator: { language: 'en' } };
    const { guiaIA } = await import('./src/core/guiaia.js'); process.stdout.write(guiaIA());`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', codigo], { cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.startsWith('# Guide to building'), r.stdout.slice(0, 80));
  assert.ok(r.stdout.length <= 17900, `mide ${r.stdout.length}`);
  assert.ok(!/## Reglas|botón ≤|· fondo /.test(r.stdout), 'quedan restos en español');
});

t('el menú hamburguesa exportado habla el idioma de la página', () => {
  const pagina = createPage();
  pagina.children.push(createBlock('navbar'));
  const normal = exportHTML(pagina);
  assert.ok(normal.includes('aria-label="Abrir menú"') && normal.includes("'Cerrar menú':'Abrir menú'"), 'sin idioma: español, como siempre');
  for (const lang of ['es', 'es-CR']) { pagina.content.lang = lang; assert.ok(exportHTML(pagina).includes('Cerrar menú'), lang); }
  for (const lang of ['en', 'en-US', 'fr']) {
    pagina.content.lang = lang;
    const html = exportHTML(pagina);
    assert.ok(html.includes('aria-label="Open menu"') && html.includes("'Close menu':'Open menu'") && !html.includes('menú\''), lang);
  }
});

// los nombres de las capas que ponen los bloques se ven en el idioma del editor (la página guarda el español)
t('cada nombre de capa que crean los bloques, los elementos y la página tiene su traducción en cada idioma', () => {
  const nombres = new Set();
  const recorrer = (n) => { nombres.add(n.name); (n.children ?? []).forEach(recorrer); };
  for (const estilo of Object.keys(ESTILOS)) for (const b of BLOCKS) for (const v of Object.keys(b.variants)) recorrer(createBlock(b.id, v, estilo));
  for (const el of ELEMENTS) recorrer(createElement(el.id));
  recorrer(createPage());
  for (const lengua of Object.keys(IDIOMAS).filter((l) => l !== BASE)) {
    const faltan = [...nombres].filter((x) => !tieneTraduccion(x, lengua));
    assert.deepEqual(faltan, [], `nombres sin traducir al ${lengua} (añádelos en src/i18n/nombres.js): ${faltan.join(', ')}`);
  }
});
t('nombres de capa: traduce también con número; lo que puso el usuario se queda tal cual', () => {
  assert.equal(nombreVisible('Botón de acción', 'en'), 'Call to action');
  assert.equal(nombreVisible('Foto 3', 'en'), 'Photo 3');
  assert.equal(nombreVisible('Mi sección rara', 'en'), 'Mi sección rara');
  assert.equal(nombreVisible('Título', 'es'), 'Título');
  assert.equal(nombreVisible('Título'), 'Título'); // fuera del navegador, español
});

// los textos de muestra de los bloques nacen en el idioma del editor (eso sí se guarda: es contenido)
t('cada texto de muestra de los bloques, los elementos y la página nueva tiene su traducción en cada idioma', () => {
  const textos = new Set();
  const juntar = (n) => recorrerTextos(n, (x) => { if (esTextoDeMuestra(x)) textos.add(x); });
  for (const estilo of Object.keys(ESTILOS)) for (const b of BLOCKS) for (const v of Object.keys(b.variants)) juntar(createBlock(b.id, v, estilo));
  for (const el of ELEMENTS) juntar(createElement(el.id));
  juntar(createPage());
  for (const lengua of Object.keys(IDIOMAS).filter((l) => l !== BASE)) {
    const faltan = [...textos].filter((x) => !tieneMuestra(x, lengua));
    assert.deepEqual(faltan, [], `textos sin traducir al ${lengua} (añádelos en src/i18n/muestras.js): ${faltan.join(' | ')}`);
  }
});
t('un bloque creado en inglés no deja textos en español; en español queda igual; lo técnico no se toca', () => {
  for (const b of BLOCKS) for (const v of Object.keys(b.variants)) {
    const es = createBlock(b.id, v, 'editorial', 'es');
    const en = createBlock(b.id, v, 'editorial', 'en');
    const textosEs = [], textosEn = [];
    const cuenta = (x) => esTextoDeMuestra(x) || /\$/.test(x); // los precios en colones pasan a dólares
    recorrerTextos(es, (x) => { if (cuenta(x)) textosEs.push(x); });
    recorrerTextos(en, (x) => { if (cuenta(x)) textosEn.push(x); });
    assert.equal(textosEs.length, textosEn.length, `${b.id}/${v}: mismo número de textos`);
    assert.equal(JSON.stringify(es.content.bloque), JSON.stringify(en.content.bloque), `${b.id}/${v}: la marca del bloque igual`);
    assert.equal(en.content.anchor, traducirAncla(es.content.anchor, 'en'), `${b.id}/${v}: el ancla, traducida`);
    if (b.ancla) assert.notEqual(en.content.anchor, b.ancla, `${b.id}/${v}: el ancla ${b.ancla} tiene traducción en ANCLAS`);
    // los enlaces #ancla del bloque en inglés apuntan a anclas en inglés
    recorrerTextos(en, (x) => { if (/^#[a-z]/.test(x)) assert.equal(traducirAncla(x.slice(1), 'en'), x.slice(1), `${b.id}/${v}: enlace ${x} sin traducir`); });
    assert.ok(!/[¿¡ñ]|ción\b/.test(textosEn.join(' ').replace(/Tarrazú|San José|Río Oro|Sofía|María|Jiménez|Díaz|Pérez|León/g, '')), `${b.id}/${v}: sin restos en español: ${textosEn.join(' | ')}`);
  }
  const reserva = createBlock('hero', 'reserva', 'calido', 'en');
  assert.ok(JSON.stringify(reserva).includes('Book on WhatsApp'), 'la reserva también (botón y mensaje)');
});

t('anclas: un plan con enlaces en el otro idioma se casa con las secciones; la demo en inglés queda en inglés', () => {
  // bloques en español, enlace escrito en inglés -> se cambia al ancla que existe
  const sec = createBlock('services', undefined, 'editorial', 'es');
  const contacto = createBlock('contact', 'franja', 'editorial', 'es');
  let boton = null; walk(contacto, (n) => { if (!boton && n.type === 'button') boton = n; });
  boton.content.href = '#services';
  casarEnlaces([sec, contacto]);
  assert.equal(boton.content.href, '#servicios');
  // y al revés: bloques en inglés, enlace en español
  const secEn = createBlock('services', undefined, 'editorial', 'en');
  boton.content.href = '#servicios';
  casarEnlaces([contacto], [secEn]);
  assert.equal(boton.content.href, '#services');
  // un enlace a algo que no existe en ningún idioma se queda (lo avisa avisosEnlaces)
  boton.content.href = '#nada';
  casarEnlaces([sec, contacto]);
  assert.equal(boton.content.href, '#nada');
  // la demo en inglés: mismas secciones, lang en, sin restos en español, enlaces que llevan a sus anclas
  const es = JSON.parse(readFileSync('docs/demo-cafe.json', 'utf8')).page;
  const en = JSON.parse(readFileSync('docs/demo-cafe.en.json', 'utf8')).page;
  assert.equal(en.children.length, es.children.length);
  assert.equal(en.content.lang, 'en');
  const textos = []; recorrerTextos(en, (x) => { if (esTextoDeMuestra(x)) textos.push(x); });
  assert.ok(!/[¿¡]|ción\b|\b(los|las|para|con)\b/.test(textos.join(' ')), 'restos en español en la demo inglesa');
  const anclas = new Set(); const enlaces = [];
  walk(en, (n) => { if (n.content?.anchor) anclas.add(n.content.anchor); if (/^#./.test(n.content?.href ?? '')) enlaces.push(n.content.href.slice(1)); });
  assert.ok(anclas.has('menu') && anclas.has('contact'), [...anclas].join());
  for (const a of enlaces) assert.ok(anclas.has(a), `el enlace #${a} no lleva a ninguna sección`);
});

console.log(`\n${ok} comprobaciones OK`);
