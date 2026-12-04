// BLOQUE = CONTENIDO + FORMA (+ TONO, más adelante). Ronda del modelo (docs/ronda-modelo.html), fases F0 y F1, m3nt41 2026-12-04.
//
// Una sección que sale de un bloque sabe de dónde salió: content.bloque = { id, forma, estilo } (lo pone createBlock). Las
// secciones viejas, sin esa marca, se RECONOCEN por su forma (tipos y nombres de lo de dentro, sin contar cuántos elementos
// tiene cada lista). Leer nunca escribe: reconocer no marca nada.
//
// CAMBIAR DE FORMA conserva lo escrito: se crea la forma nueva y se le pasa el contenido POR PAPELES (molde.js, el mismo que
// usa la IA): títulos con títulos, textos con textos, botones con botones, fotos con fotos, por orden, y cada lista con su
// lista (mismo número de elementos) y dentro de cada elemento igual. Se pasan también los RETOQUES: lo que la pieza tiene
// distinto de su plantilla (un color cambiado, un efecto al pasar el ratón). Lo que no cabe en la forma nueva se guarda en
// content.bloque.sobra y vuelve si se regresa a una forma donde cabe.
// Sin DOM: se prueba en Node (tests/bloque.mjs).

import { BLOCKS, createBlock } from '../blocks/index.js';
import { moldeDe, moldeItem, ajustarLista, MAX_ITEMS } from './molde.js';
import { walk } from './tree.js';

const sinNumero = (s) => String(s ?? '').replace(/\s*\d+$/, '');
const clon = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

// ---------------------------------------------------------------- reconocer

/** Firma de la forma de un nodo: tipos y nombres (sin el número final), con las listas plegadas (cuántos da igual). */
function firma(n) {
  const hijos = (n.children ?? []).map(firma);
  const plegados = hijos.filter((h, i) => h !== hijos[i - 1]);
  return `${n.type}:${sinNumero(n.name)}(${plegados.join(',')})`;
}
// Efectos que deciden la forma aunque la firma sea igual (las tres historias tienen los mismos pasos)
const efectosForma = (n) => { const r = []; walk(n, (x) => { if (x.animation?.historia?.effect) r.push(x.animation.historia.effect); }); return r.join(','); };

let indice = null; // firma -> [{ id, forma, efectos }]  (se calcula una vez)
function indiceFirmas() {
  if (indice) return indice;
  indice = new Map();
  for (const b of BLOCKS) {
    for (const forma of Object.keys(b.variants)) {
      const s = createBlock(b.id, forma);
      const f = firma(s);
      if (!indice.has(f)) indice.set(f, []);
      indice.get(f).push({ id: b.id, forma, efectos: efectosForma(s) });
    }
  }
  return indice;
}

const formaExiste = (id, forma) => Boolean(BLOCKS.find((b) => b.id === id)?.variants[forma]);

/**
 * ¿De qué bloque y forma es esta sección? { id, forma, estilo, reconocido } o null (cajas libres).
 * forma puede ser null si hay varias con el mismo esqueleto (hoy, las parejas claro/oscuro: el tono, F3).
 */
export function bloqueDe(seccion) {
  if (seccion?.type !== 'section') return null;
  const b = seccion.content?.bloque;
  if (b && formaExiste(b.id, b.forma)) return { id: b.id, forma: b.forma, estilo: b.estilo, reconocido: false };
  const cands = indiceFirmas().get(firma(seccion)) ?? [];
  if (!cands.length || new Set(cands.map((c) => c.id)).size > 1) return null;
  const ef = efectosForma(seccion);
  const porEfecto = cands.filter((c) => c.efectos === ef);
  const formas = porEfecto.length ? porEfecto : cands;
  return { id: cands[0].id, forma: formas.length === 1 ? formas[0].forma : null, estilo: undefined, reconocido: true };
}

/** Formas (variantes vigentes) de un bloque: [{ forma, label }]. */
export const formasDe = (id) => Object.entries(BLOCKS.find((b) => b.id === id)?.variants ?? {})
  .filter(([, v]) => !v.retirada).map(([forma, v]) => ({ forma, label: v.label }));

/** Historia: la forma del bloque 'scene' que cuenta con ese efecto (apila → apiladas…), o null. */
export function formaDeHistoria(efecto) {
  for (const { forma } of formasDe('scene')) if (efectosForma(createBlock('scene', forma)) === efecto) return forma;
  return null;
}

// ---------------------------------------------------------------- cambiar de forma

// Retoques que viajan de una forma a otra (lo que es aspecto de la pieza, no su colocación: eso lo pone la forma)
const RETOQUES = ['color', 'background', 'backgroundColor', 'fondoImagen', 'fondoCapa', 'fontFamily', 'fontWeight', 'fontStyle',
  'textTransform', 'letterSpacing', 'textDecoration', 'opacity', 'sombra', 'boxShadow', 'border', 'borderRadius'];
const CONTENIDO = { heading: ['text', 'level'], text: ['text'], button: ['text', 'href'], image: ['src', 'alt'] };

/** Pasa a `nuevo` lo que `viejo` tiene distinto de su plantilla `pl` (estilos de aspecto y animaciones de la pieza). */
function pasarRetoques(viejo, pl, nuevo, { animacion = true } = {}) {
  for (const capa of ['base', 'mobile']) {
    for (const k of RETOQUES) {
      const v = viejo.styles?.[capa]?.[k];
      const p = pl?.styles?.[capa]?.[k];
      if (v !== undefined && v !== p) nuevo.styles[capa][k] = v;
      else if (v === undefined && p !== undefined && nuevo.styles[capa][k] === p) delete nuevo.styles[capa][k]; // lo quitó a propósito
    }
  }
  if (!animacion) return;
  const va = viejo.animation ?? {}, pa = pl?.animation ?? {};
  for (const g of new Set([...Object.keys(va), ...Object.keys(pa)])) {
    if (JSON.stringify(va[g]) === JSON.stringify(pa[g])) continue; // igual que la plantilla: manda la forma nueva
    nuevo.animation = { ...(nuevo.animation ?? {}) };
    if (va[g] === undefined) delete nuevo.animation[g]; else nuevo.animation[g] = clon(va[g]);
  }
  if (nuevo.animation && !Object.keys(nuevo.animation).length) nuevo.animation = null;
}

const leerValor = (n) => { const r = { tipo: n.type }; for (const k of CONTENIDO[n.type]) if (n.content[k] !== undefined) r[k] = n.content[k]; return r; };
const ponerValor = (n, val) => { for (const k of CONTENIDO[n.type]) if (val[k] !== undefined && (k !== 'level' || n.type === 'heading')) n.content[k] = val[k]; };

/**
 * Empareja dos moldes por papeles y llama a fn(viejo, plantillaVieja, nuevo) por cada pareja de huecos, de elementos de lista
 * y de cajas de lista. Ajusta las listas de `nuevo` al número de elementos de `viejo`. Devuelve los huecos viejos que no
 * cupieron y los nuevos que se quedaron sin pareja.
 */
function emparejar(mv, mp, mn, fn) {
  const sobra = [], faltan = [];
  const huecos = (m) => { const r = {}; for (const c of m) if (c.tipo === 'hueco') (r[c.nodo.type] ??= []).push(c.nodo); return r; };
  const listas = (m) => m.filter((c) => c.tipo === 'lista');
  const hv = huecos(mv), hp = huecos(mp ?? []), hn = huecos(mn);
  for (const tipo of new Set([...Object.keys(hv), ...Object.keys(hn)])) {
    const a = hv[tipo] ?? [], b = hn[tipo] ?? [], p = hp[tipo] ?? [];
    a.forEach((x, i) => { if (i < b.length) fn(x, p[i], b[i]); else sobra.push(x); });
    for (let i = a.length; i < b.length; i++) faltan.push(b[i]);
  }
  const lv = listas(mv), lp = listas(mp ?? []), ln = listas(mn);
  lv.forEach((L, i) => {
    const N = ln[i], P = lp[i];
    if (!N) { L.items.forEach((it) => moldeItem(it).forEach(function hojas(c) { if (c.tipo === 'hueco') sobra.push(c.nodo); else c.items.forEach((x) => moldeItem(x).forEach(hojas)); })); return; }
    fn(L.padre, P?.padre, N.padre, { caja: true });
    const items = ajustarLista(N, Math.min(MAX_ITEMS, Math.max(1, L.items.length)));
    L.items.forEach((it, k) => {
      if (k >= items.length) return;
      const pit = P ? P.items[Math.min(k, P.items.length - 1)] : null; // los elementos de una lista comparten plantilla
      fn(it, pit, items[k], { item: true });
      const r = emparejar(moldeItem(it), pit ? moldeItem(pit) : null, moldeItem(items[k]), fn);
      sobra.push(...r.sobra); faltan.push(...r.faltan);
    });
  });
  for (let i = lv.length; i < ln.length; i++) ln[i].items.forEach((it) => moldeItem(it).forEach((c) => { if (c.tipo === 'hueco') faltan.push(c.nodo); }));
  return { sobra, faltan };
}

/**
 * La sección `seccion` con otra forma de su bloque, conservando lo escrito, los retoques y lo que sobre. No toca `seccion`:
 * devuelve una sección nueva (mismo id, nombre y ancla). Lanza Error si la sección no es de un bloque o la forma no existe.
 */
export function cambiarForma(seccion, forma, estiloPagina) {
  const info = bloqueDe(seccion);
  if (!info) throw new Error('La sección no sale de un bloque');
  if (!formaExiste(info.id, forma)) throw new Error(`Forma desconocida: ${forma}`);
  const estilo = info.estilo ?? estiloPagina;
  const nueva = createBlock(info.id, forma, estilo);
  const plantilla = info.forma ? createBlock(info.id, info.forma, estilo) : null; // para saber qué es retoque

  // la sección: se queda con su id, su nombre, su ancla y su menú; aspecto y animaciones propias si se retocaron
  nueva.id = seccion.id;
  nueva.name = seccion.name;
  for (const k of ['anchor', 'menuMovil', 'alInicio']) { if (seccion.content[k] !== undefined) nueva.content[k] = seccion.content[k]; else delete nueva.content[k]; }
  pasarRetoques(seccion, plantilla, nueva);

  const { sobra, faltan } = emparejar(moldeDe(seccion), plantilla ? moldeDe(plantilla) : null, moldeDe(nueva), (v, p, n, { caja, item } = {}) => {
    if (caja) { // la caja de la lista: su efecto de lista lo pone la forma; el resto de sus ajustes (el imán…) se conserva
      const va = v.animation ?? {}, pa = p?.animation ?? {};
      for (const [g, datos] of Object.entries(n.animation ?? {})) {
        if (!va[g] || typeof datos !== 'object') continue;
        for (const [k, x] of Object.entries(va[g])) if (k !== 'effect' && JSON.stringify(x) !== JSON.stringify(pa[g]?.[k])) datos[k] = clon(x);
      }
      pasarRetoques(v, p, n, { animacion: false });
      return;
    }
    if (item) { n.name = v.name; pasarRetoques(v, p, n); return; }
    ponerValor(n, leerValor(v));
    pasarRetoques(v, p, n);
  });

  // lo que no cupo se guarda; lo que falta se rellena primero con lo guardado de antes (por tipo, en orden)
  const guardado = [...(seccion.content.bloque?.sobra ?? [])];
  for (const n of faltan) {
    const i = guardado.findIndex((x) => x.tipo === n.type);
    if (i >= 0) ponerValor(n, guardado.splice(i, 1)[0]);
  }
  const resto = [...sobra.map(leerValor), ...guardado];
  nueva.content.bloque = { id: info.id, forma, ...(estilo ? { estilo } : {}), ...(resto.length ? { sobra: resto } : {}) };
  return nueva;
}
