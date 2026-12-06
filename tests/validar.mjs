// Validador que explica (core/validar.js) + referencia del formato (core/referencia.js → docs/referencia-json.md).
// Node puro (sin navegador). Ejecutar: node tests/validar.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarPagina, informeTexto, parecido } from '../src/core/validar.js';
import { referenciaMarkdown, EJEMPLO } from '../src/core/referencia.js';
import { normalizePage } from '../src/core/tree.js';
import { leerEntrada } from '../src/core/plan.js';
import { GRUPOS_ANIM } from '../src/animations/index.js';
let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };
const igual = (a, b, m) => { assert.deepEqual(a, b, m); ok++; console.log('OK   ' + m); };
const leer = (f) => JSON.parse(readFileSync(f, 'utf8'));
const tiene = (r, donde, trozo) => [...r.errores, ...r.avisos].some((p) => p.donde === donde && p.mensaje.includes(trozo));

// ---- Las páginas buenas del repo pasan limpias ----
for (const f of ['docs/landing-candela.json', 'docs/demo-estrella.json', 'docs/demo-cafe.json', 'docs/demo-cafe.en.json', 'docs/demo-estilo.json', 'docs/demo-parallax.json', 'docs/ejemplo-pagina.json', 'docs/ejemplo-respira.json']) {
  const r = validarPagina(leer(f));
  v(r.ok && !r.avisos.length, `${f}: sin errores ni avisos`);
}
igual(informeTexto(validarPagina(EJEMPLO)), 'Todo bien: la página se abre tal cual, sin descartar nada.', 'el ejemplo de la referencia valida sin avisos');

// ---- Una página llena de fallos típicos de una IA: cada uno con su sitio y lo que vale ----
const n = (type, extra = {}) => ({ type, ...extra });
const mala = n('page', { children: [n('section', {
  name: 'Hero', content: { anchor: '1raro' }, styles: { base: { colour: 'red', padding: '10px;}' }, mobile: { fontsize: '12px' } },
  animation: { apear: {}, appear: { effect: 'subir' } },
  children: [
    n('container', { name: 'Galeria', animation: { tresd: { effect: 'fija' }, mazo: { effect: 'abajo', rebote: 'muchisimo' } }, children: [n('text', { content: { text: 'a' } })] }),
    n('button', { id: 'b1', content: { text: 'Ir', href: 'javascript:alert(1)' }, animation: { hover: { effect: 'grow', duration: 'x' } } }),
    n('button', { id: 'b1', content: { text: 'Otro' } }),
    n('icon', { content: { name: 'stra' } }),
    n('heading', { content: { level: 9 } }),
    n('image', { content: { src: 'ftp://x' } }),
  ] })] });
const r = validarPagina(mala);
const S = 'page.children[0]';
v(tiene(r, `${S}.styles.base.colour`, '«color»'), 'estilo con un nombre parecido: «¿Querías decir color?»');
v(tiene(r, `${S}.styles.base.padding`, 'no vale'), 'valor de estilo peligroso: se avisa');
v(tiene(r, `${S}.styles.mobile.fontsize`, '«fontSize»'), 'también en los estilos del móvil');
v(tiene(r, `${S}.content.anchor`, 'empieza con letra'), 'ancla mal escrita');
v(tiene(r, `${S}.animation.apear`, '«appear»'), 'animación mal escrita: sugiere la buena');
v(tiene(r, `${S}.animation.appear.effect`, 'Opciones: fade, up'), 'opción que no existe: lista las que valen');
v(tiene(r, `${S}.children[0].animation.tresd.effect`, 'solo vale raton'), '3D "fija" en una tarjeta con texto: solo vale "con el ratón"');
v(tiene(r, `${S}.children[0].animation.mazo.rebote`, 'Opciones: suave, medio, mucho'), 'campo con una opción mala: se usa el valor por defecto y lista las buenas');
v(tiene(r, `${S}.children[0].animation.mazo`, 'al menos dos cosas'), 'las notas del panel salen como aviso (un mazo con una sola carta)');
v(tiene(r, `${S}.children[1].content.href`, 'Enlace no permitido'), 'enlace javascript: se descarta y se dice');
v(tiene(r, `${S}.children[1].animation.hover.duration`, 'número'), 'número que no es un número');
v(r.errores.some((p) => p.donde === `${S}.children[2].id` && p.mensaje.includes('b1')), 'ids repetidos: es un ERROR');
v(tiene(r, `${S}.children[3].content.name`, '«star»'), 'icono mal escrito: sugiere el bueno');
v(tiene(r, `${S}.children[4].content.level`, '1 a 6') && tiene(r, `${S}.children[4].content.text`, 'No tiene texto'), 'título con nivel imposible y sin texto');
v(tiene(r, `${S}.children[5].content.src`, 'Imagen no permitida'), 'imagen con un esquema no permitido');
v(!r.ok, 'con un error, ok = false');

// ---- Estructura rota: el único caso que impide abrir ----
const rota = validarPagina({ type: 'page', children: [{ type: 'text', content: { text: 'suelto' } }] });
v(!rota.ok && rota.errores.length === 1 && rota.errores[0].donde === 'page', 'un texto suelto en la página (fuera de una sección): error de estructura');
v(!validarPagina({ type: 'pagina' }).ok && !validarPagina(null).ok, 'lo que no es una página: error, sin lanzar');

// ---- Coherencia con el editor: si normalizePage descarta algo, el validador lo cuenta ----
const MUTACIONES = [
  (p) => { p.children[0].styles.base.cualquierCosa = '1'; },
  (p) => { p.children[0].styles.base.color = 'red;background:url(javascript:x)'; },
  (p) => { p.children[0].content.menuMovil = 'si'; },
  (p) => { p.children[0].animation = { appear: { effect: 'up', ease: 'rarísima' } }; },
  (p) => { p.children[0].animation = { inventada: { effect: 'x' } }; },
  (p) => { p.children[0].children[0].content.level = 0; },
  (p) => { p.content.lang = '!!'; },
];
for (const [i, m] of MUTACIONES.entries()) {
  const p = structuredClone(EJEMPLO.page); m(p);
  const informe = {}; const limpia = normalizePage(structuredClone(p), informe);
  const algoPerdido = informe.quitados > 0 || JSON.stringify(limpia.children[0].animation ?? null) !== JSON.stringify(p.children[0].animation ?? null) || !('menuMovil' in limpia.children[0].content) !== !('menuMovil' in p.children[0].content);
  const rr = validarPagina(p);
  v(algoPerdido && rr.avisos.length > 0, `coherencia ${i + 1}: lo que el editor descarta, el validador lo avisa`);
}

// ---- Pegar en el editor: la página (o el .json entero con envoltorio) da avisos concretos ----
const pegada = leerEntrada(JSON.stringify({ app: 'editor-landings', version: 1, page: mala }));
v(pegada.tipo === 'pagina' && pegada.secciones.length === 1, 'pegar el .json entero (con envoltorio { app, page }) también funciona');
v(pegada.avisos.some((a) => a.includes('«color»') && a.includes('styles.base.colour')), 'al pegar, los avisos dicen qué, dónde y qué vale (no solo "se descartaron N")');

// ---- Sugerencias: solo cuando de verdad se parece ----
igual([parecido('colour', ['color', 'border']), parecido('zzzzzz', ['color', 'border'])], ['color', null], 'sugiere solo si se parece');

// ---- Referencia: al día y completa ----
v(readFileSync('docs/referencia-json.md', 'utf8').replace(/\r\n/g, '\n') === referenciaMarkdown(), 'docs/referencia-json.md está al día (si falla: npm run gen:referencia)');
const md = referenciaMarkdown();
const faltan = [];
for (const g of GRUPOS_ANIM) {
  if (!md.includes(`### \`${g.id}\``)) faltan.push(g.id);
  for (const f of g.campos ?? []) if (f.kind === 'select') for (const [o] of f.options) if (o && !md.includes(`\`${o}\``)) faltan.push(`${g.id}.${f.key}=${o}`);
}
igual(faltan, [], 'la referencia nombra cada animación y cada una de sus opciones');

console.log(`\n${ok} comprobaciones OK`);
