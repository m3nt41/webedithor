// CATÁLOGO DE FUNCIONES (tools/gen-funciones.mjs → public/funciones/): que esté COMPLETO y AL DÍA.
//  1) Cada grupo de animación tiene su intro y cada opción su ficha (cuándo pega). Lo mismo cada bloque y cada variante.
//  2) Cada extra tiene ficha y muestra, y cada clave propia de estilo del editor (apilar, sombra, textoCurvo…) aparece
//     en el JSON de algún extra (si el editor gana una, el catálogo tiene que enseñarla).
//  3) public/funciones es exactamente lo que genera el código de hoy (si no: npm run gen:funciones). Sin contar los
//     finales de línea (Git en Windows los pasa a CRLF al sacar los archivos).
//  4) Las muestras se normalizan sin perder nada (lo que enseñan es lo que el editor guarda).
// Ejecutar: node tests/funciones.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { GRUPOS_ANIM } from '../src/animations/index.js';
import { BLOCKS } from '../src/blocks/index.js';
import { CLAVES_PROPIAS, normalizePage } from '../src/core/tree.js';
import { ANIM, BLOQUES, EXTRAS } from '../tools/funciones-fichas.mjs';
import { opcionesDe, EXTRAS_IDS, GRUPOS_CON_MUESTRA, COMPARTE, muestraAnim, muestraExtra, muestraBloque } from '../tools/funciones-demos.mjs';
import { construirCatalogo } from '../tools/gen-funciones.mjs';

import * as en from '../tools/funciones-en.mjs';
import { GUIA } from '../tools/funciones-editor.mjs';
import { INLINE, optionsForCards } from '../tools/funciones-inline.mjs';

let ok = 0;
const v = (c, m) => { assert.ok(c, m); ok++; console.log('OK   ' + m); };

// 1) fichas de animaciones y bloques
const faltan = [];
for (const g of GRUPOS_ANIM) {
  if (!ANIM[g.id]) faltan.push(g.id);
  for (const [o] of opcionesDe(g)) if (!ANIM[`${g.id}:${o}`]?.cuando) faltan.push(`${g.id}:${o}`);
  if (!GRUPOS_CON_MUESTRA.includes(g.id) && !COMPARTE[g.id]) faltan.push(`${g.id} (sin muestra)`);
}
v(!faltan.length, `cada grupo de animación (${GRUPOS_ANIM.length}) y cada opción tienen ficha y muestra${faltan.length ? ': faltan ' + faltan.join(', ') : ''}`);
const faltanB = [];
for (const b of BLOCKS) {
  if (!BLOQUES[b.id]) faltanB.push(b.id);
  for (const k of Object.keys(b.variants)) if (!BLOQUES[`${b.id}:${k}`]) faltanB.push(`${b.id}:${k}`);
}
v(!faltanB.length, `cada bloque (${BLOCKS.length}) y cada variante tienen ficha${faltanB.length ? ': faltan ' + faltanB.join(', ') : ''}`);
const sobran = Object.keys(ANIM).filter((k) => { const [g, o] = k.split(':'); const gr = GRUPOS_ANIM.find((x) => x.id === g); return !gr || (o && !opcionesDe(gr).some(([x]) => x === o)); })
  .concat(Object.keys(BLOQUES).filter((k) => { const [b, o] = k.split(':'); const bl = BLOCKS.find((x) => x.id === b); return !bl || (o && !bl.variants[o]); }));
v(!sobran.length, `no hay fichas de cosas que ya no existen${sobran.length ? ': ' + sobran.join(', ') : ''}`);

// 2) extras
v(EXTRAS_IDS.every((k) => EXTRAS[k]?.titulo && EXTRAS[k].que && EXTRAS[k].cuando && EXTRAS[k].json) && Object.keys(EXTRAS).every((k) => EXTRAS_IDS.includes(k)), `cada extra (${EXTRAS_IDS.length}) tiene ficha completa y muestra`);
const jsonExtras = Object.values(EXTRAS).map((x) => x.json).join(' ');
const sinEnsenar = CLAVES_PROPIAS.filter((k) => !jsonExtras.includes(`"${k}"`));
v(!sinEnsenar.length, `cada clave propia de estilo sale en algún extra${sinEnsenar.length ? ': faltan ' + sinEnsenar.join(', ') : ''}`);

// 3) al día
const { archivos } = construirCatalogo();
const viejos = [...archivos].filter(([ruta, c]) => !existsSync(`public/${ruta}`) || readFileSync(`public/${ruta}`, 'utf8').replace(/\r\n/g, '\n') !== c.replace(/\r\n/g, '\n')).map(([r]) => r);
const colgados = readdirSync('public/funciones/demos').filter((f) => !archivos.has(`funciones/demos/${f}`));
v(!viejos.length && !colgados.length, `public/funciones está al día (${archivos.size} archivos)${viejos.length || colgados.length ? ': corre npm run gen:funciones (' + [...viejos, ...colgados].slice(0, 5).join(', ') + ')' : ''}`);
for (const [key, entries] of Object.entries({ ANIM, BLOQUES, EXTRAS })) {
  assert.deepEqual(Object.keys(en[key]).sort(), Object.keys(entries).sort(), key);
  v(Object.values(en[key]).every(entry => key === 'EXTRAS'
    ? entry.length === 3 && entry.every(text => text.trim())
    : typeof entry === 'string' && entry.trim()), key + ' completo en inglés');
}
const rutas = JSON.parse(readFileSync('vercel.json', 'utf8')).rewrites;
const form = readFileSync('.github/ISSUE_TEMPLATE/feature_request.yml', 'utf8');
for (const field of ['kind','feature']) assert.match(form, new RegExp('^    id: ' + field + '$', 'm'));
const issues = 'https://github.com/m3nt41/webedithor/issues';
const demos = [...archivos.keys()].filter(r => r.startsWith('funciones/demos/') && !r.endsWith('-en.html'));
assert.equal(demos.length, GRUPOS_CON_MUESTRA.length + BLOCKS.length + EXTRAS_IDS.length);
for (const [lang, ruta] of [['en', '/features'], ['es', '/funciones']]) {
  const previews = ['historia','parallax','scene','scrolllink','tresd','variants','extra-waFlotante','extra-fijo','extra-scrollSuave','bloque-scene'];
  const key = r => r.split('/').pop().replace(/(-en)?\.html$/, '');
  const muestras = demos.filter(r => previews.includes(key(r)) ||
    (/^(bloque|extra)-/.test(key(r)) && !key(r).endsWith('marquesina'))).map(r => {
    const translated = r.replace('.html', '-en.html');
    return lang === 'en' && archivos.has(translated) ? translated : r;
  }).sort();
  const destino = rutas.find(r => r.source === ruta)?.destination;
  assert.equal(destino, ruta + '/index.html');
  const html = archivos.get(destino.slice(1));
  assert.ok(html.includes(`<html lang="${lang}">`));
  const sitio = 'https://webedithor.m3nt41.com';
  assert.ok(html.includes(`<link rel="canonical" href="${sitio}${ruta}">`));
  for (const [idioma, url] of [['en', '/features'], ['es', '/funciones']]) {
    assert.ok(html.includes(`<link rel="alternate" hreflang="${idioma}" href="${sitio}${url}">`));
  }
  assert.doesNotMatch(html, /undefined|\[object Object\]/);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  const menu = html.match(/<nav[^>]*>([\s\S]*?)<\/nav>/)[1];
  const links = [...menu.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(links.sort(), ids.filter(id => /^(anim|bloque|extra|editor)-/.test(id)).sort());
  const catalog = 'https://webedithor.m3nt41.com' + ruta;
  const readme = readFileSync(lang === 'en' ? 'README.md' : 'README.es.md', 'utf8');
  assert.ok(readme.includes(`href="${catalog}"`));
  const proposals = [...html.matchAll(/<a class="proposal" href="([^"]+)"/g)]
    .map(([,href]) => new URL(href.replaceAll('&amp;', '&')));
  const targets = [];
  let newIdeas = 0, browse = 0;
  for (const url of proposals) {
    const params = url.searchParams;
    if (url.origin + url.pathname === issues) {
      assert.equal(params.get('q'), 'is:issue label:enhancement');
      browse++;
      continue;
    }
    assert.equal(url.origin + url.pathname, issues + '/new');
    assert.equal(params.get('template'), 'feature_request.yml');
    const kind = params.get('kind');
    assert.ok(form.includes('        - ' + kind));
    if (kind === 'New feature') {
      assert.ok(!params.has('feature'));
      newIdeas++;
      continue;
    }
    assert.equal(kind, 'Improve an existing feature');
    const [title, link] = params.get('feature').split(' · ');
    assert.ok(title && link.startsWith(catalog + '#'));
    targets.push(new URL(link).hash.slice(1));
  }
  assert.equal(newIdeas, 1);
  assert.equal(browse, 1);
  assert.deepEqual(targets.sort(), links);
  v(true, ruta + ' conecta el README, las propuestas nuevas y las mejoras de ' + targets.length + ' fichas');
  assert.equal(html.match(/<template><iframe /g)?.length, muestras.length);
  for (const id of INLINE) {
    const section = html.split(`id="anim-${id}">`)[1].split('</section>')[0];
    assert.equal(section.includes('<iframe'), previews.includes(id));
    const group = GRUPOS_ANIM.find(g => g.id === id);
    const options = optionsForCards(group, opcionesDe(group), lang === 'en');
    assert.equal(section.match(/class="stage"/g)?.length, options.length);
    for (const [effect] of options) assert.ok(section.includes('fx-' + id + '-' + effect));
  }
  for (const id of ['carrusel','mazo','filtro','acordeon','agrandar','pestanas','marquesina','marquesina-block']) {
    assert.ok(html.includes(`data-component="${id}"`), id);
  }
  if (lang === 'en') {
    for (const r of muestras) assert.doesNotMatch(archivos.get(r), /Baja con el scroll|Baja dentro de la muestra|Pulsa Tab|Mueve el ratón|Arrástralos|Haz clic y mantén/);
  }
  v(true, ruta + ' muestra cada efecto integrado sin iframe y con instrucciones localizadas');
  for (const asset of ['catalog.css', 'catalog.js']) {
    assert.ok(html.includes(`"/features/${asset}"`) && existsSync('public/features/' + asset));
  }
  v(true, ruta + ' incluye cada ficha una vez en el índice y carga las muestras bajo demanda');
  assert.equal(ids.length, new Set(ids).size);
  for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
  for (const [key, entry] of Object.entries(GUIA)) {
    assert.ok(ids.includes('editor-' + key) && entry[lang].every(text => text.trim()), key);
  }
  for (const suffix of ['', '/', '/index.html']) {
    const base = new URL(ruta + suffix, 'https://webedithor.m3nt41.com');
    for (const pattern of [/<iframe src="([^"]+)"/g, /<a href="([^"]+)" target="_blank"/g]) {
      const links = [...html.matchAll(pattern)].map(([,path]) => new URL(path, base).pathname.slice(1));
      const expected = pattern.source.startsWith('<a') ? muestras.filter(r => previews.includes(key(r))) : muestras;
      assert.deepEqual(links.sort(), expected, base.href);
    }
  }
  v(true, ruta + ' tiene guía, anclas y muestras válidas con y sin barra final');
}

// 4) muestras sin pérdidas al normalizar (comparando valor a valor, no el contador)
const plano = (o, p = '', out = {}) => { if (o && typeof o === 'object') { for (const [k, x] of Object.entries(o)) plano(x, p ? `${p}.${k}` : k, out); } else out[p] = o; return out; };
const perdidas = [];
const todas = [...GRUPOS_CON_MUESTRA.map((id) => [id, muestraAnim(id)]), ...EXTRAS_IDS.map((id) => [id, muestraExtra(id)]), ...BLOCKS.map((b) => [b.id, muestraBloque(b.id)])];
for (const [id, p] of todas) {
  const a = plano(JSON.parse(JSON.stringify(p))), b = plano(normalizePage(JSON.parse(JSON.stringify(p))));
  for (const k of Object.keys(a)) if (!(k in b) || JSON.stringify(a[k]) !== JSON.stringify(b[k])) perdidas.push(`${id}: ${k}`);
}
v(!perdidas.length, `las ${todas.length} muestras se guardan sin perder nada${perdidas.length ? ': ' + perdidas.slice(0, 5).join(' · ') : ''}`);

console.log(`\n${ok} comprobaciones OK`);
