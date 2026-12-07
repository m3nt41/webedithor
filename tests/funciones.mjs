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
const viejos = [...archivos].filter(([ruta, c]) => !existsSync(`public/funciones/${ruta}`) || readFileSync(`public/funciones/${ruta}`, 'utf8').replace(/
/g, '
') !== c.replace(/
/g, '
')).map(([r]) => r);
const colgados = readdirSync('public/funciones/demos').filter((f) => !archivos.has(`demos/${f}`));
v(!viejos.length && !colgados.length, `public/funciones está al día (${archivos.size} archivos)${viejos.length || colgados.length ? ': corre npm run gen:funciones (' + [...viejos, ...colgados].slice(0, 5).join(', ') + ')' : ''}`);
const index = archivos.get('index.html');
v([...archivos.keys()].filter((r) => r.startsWith('demos/')).every((r) => index.includes(`src="${r}"`)), 'cada muestra tiene su marco en el índice');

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
