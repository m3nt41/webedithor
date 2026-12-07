// PLAN 2 de la IA de chat (fase C, 2026-12-03). Lógica pura, sin DOM: se prueba en Node.
//
//   { "plan": 2, "titulo": "Nombre", "secciones": [
//       { "bloque": "services", "variante": "tarjetas",
//         "valores": ["Lo que hacemos", [["Diseño", "Texto…"], ["Web", "Texto…"]]],
//         "efecto": "carrusel", "aparecer": "cascada" } ] }
//
// Diferencias con el plan 1 (core/plan.js):
//   - "valores" es una LISTA en el orden del molde del bloque (core/molde.js): un valor por hueco y, donde el bloque
//     tiene una lista (tarjetas, fotos, planes, enlaces, preguntas…), un array con los elementos que la IA quiera.
//   - "efecto" (opcional): carrusel | mazo | filtro | arrastrar | 3d, sobre la lista principal del bloque.
//     Nombres cortos a propósito (decisión de m3nt41): el editor pone los ajustes buenos y luego se afinan a mano.
//   - "categorias" (con el filtro): una por elemento de la lista, en el mismo orden.
//   - "aparecer" (opcional): fundido | cascada | palabras. Ninguno escala ni mueve texto suelto (regla del texto de
//     CLAUDE.md): el texto solo se funde; lo que sube en la cascada son tarjetas o fotos enteras.

import { t as tr } from '../i18n/index.js';
import { createBlock } from '../blocks/index.js';
import { walk } from './tree.js';
import { aplicarValor, bloqueDe, bloquesIA, variantesIA, esObjeto, limpiar, fondoValido, estiloDelPlan } from './plan.js';
import { moldeDe, moldeItem, ajustarLista, listaPrincipal, MAX_ITEMS } from './molde.js';

export const EFECTOS = ['carrusel', 'mazo', 'filtro', 'arrastrar', '3d'];
export const APARECER = ['fundido', 'cascada', 'palabras'];
// ¿la sección lleva una historia al hacer scroll? (escena apiladas/fija/destapa: ya se mueve con el scroll, como la escena)
const walkHistoria = (nodo) => { let hay = false; walk(nodo, (n) => { if (n.animation?.historia) hay = true; }); return hay; };
const COLOCAN = ['carrusel', 'mazo', 'filtro', 'acordeon', 'pestanas', 'historia']; // animaciones que ya colocan a los hijos

const anim = (x, grupo) => { x.animation = { ...(x.animation || {}), ...grupo }; };
const sinNombreNum = (s) => String(s ?? '').replace(/\s*\d+$/, '');

/** ¿La lista principal es una caja solo de tarjetas o fotos, sin otro efecto que coloque a sus hijos? */
function listaLibre(seccion) {
  const l = listaPrincipal(seccion);
  if (!l || l.padre.type !== 'container' || l.padre.children.length !== l.items.length) return null;
  if (l.padre.content?.marquesina || COLOCAN.some((k) => l.padre.animation?.[k])) return null;
  return l.items.every((x) => x.type === 'container' || x.type === 'image') ? l : null;
}
/** La variante admite "efecto" (la guía lo marca). */
export const admiteEfecto = (seccion) => Boolean(listaLibre(seccion));
/** La variante ya trae galería con filtro (admite "categorias" sin "efecto"). */
export const traeFiltro = (seccion) => Boolean(listaPrincipal(seccion)?.padre.animation?.filtro);

// ---- valores ----

function aplicarCasillas(casillas, valores, ctx, avisos) {
  if (valores.length > casillas.length) avisos.push(tr('plan2.sobran', { ctx, n: valores.length, total: casillas.length }));
  casillas.forEach((c, i) => {
    const v = valores[i];
    if (v == null) return; // sin valor (o null): queda lo de la variante (en fotos, la de relleno)
    if (c.tipo === 'hueco') {
      if (Array.isArray(v)) { avisos.push(tr('plan2.noLista', { ctx: `${ctx}, ${tr('plan2.valor')} ${i + 1}` })); return; }
      const a = aplicarValor(c.nodo, i + 1, v, ctx);
      if (a) avisos.push(a);
    } else aplicarLista(c, v, `${ctx}, ${tr('plan2.valor')} ${i + 1}`, avisos);
  });
}

function aplicarLista(casilla, v, ctx, avisos) {
  const nombre = sinNombreNum(casilla.items[0].name);
  if (!Array.isArray(v)) { avisos.push(tr('plan2.esLista', { ctx, nombre })); return; }
  if (!v.length) { avisos.push(tr('plan2.vacia', { ctx })); return; }
  if (v.length > MAX_ITEMS) avisos.push(tr('plan2.tope', { ctx, max: MAX_ITEMS }));
  const items = ajustarLista(casilla, Math.min(v.length, MAX_ITEMS));
  items.forEach((item, k) => {
    const val = v[k];
    if (val == null) return;
    const molde = moldeItem(item);
    const ctxItem = `${ctx}, ${tr('plan2.elemento')} ${k + 1}`;
    if (!Array.isArray(val) && molde.length > 1) avisos.push(tr('plan2.itemUno', { ctx: ctxItem, n: molde.length }));
    aplicarCasillas(molde, Array.isArray(val) ? val : [val], ctxItem, avisos);
  });
}

// ---- efecto, categorías y aparecer ----

function aplicarEfecto(seccion, efecto) {
  const l = listaLibre(seccion);
  const n = l.items.length;
  if (efecto === 'carrusel') anim(l.padre, { carrusel: { effect: 'tarjeta', ver: n >= 4 ? '3' : n === 3 ? '2' : '1', verMovil: '1', asoma: 'si', flechas: 'si', puntos: 'si' } });
  else if (efecto === 'mazo') anim(l.padre, { mazo: { effect: 'abajo', ancho: '320', rebote: 'medio', botones: 'si' } });
  else if (efecto === 'filtro') anim(l.padre, { filtro: { effect: 'fundido', vel: 'medio', rebote: 'suave' } });
  else if (efecto === 'arrastrar') l.items.forEach((x) => anim(x, { drag: { effect: 'iman', rebote: 'medio' } }));
  else if (efecto === '3d') l.items.forEach((x) => anim(x, { tresd: { effect: 'raton', fuerza: 'suave' } }));
}

function aplicarCategorias(seccion, cats, ctx, avisos) {
  const l = listaPrincipal(seccion);
  if (cats.length !== l.items.length) avisos.push(tr('plan2.catsCuenta', { ctx, n: cats.length, total: l.items.length }));
  l.items.forEach((x, i) => {
    const c = cats[i] == null ? '' : limpiar(String(cats[i]).trim()).slice(0, 60);
    if (c) anim(x, { filtroitem: { cats: c } });
    else if (x.animation) delete x.animation.filtroitem;
  });
}

function aplicarAparecer(seccion, modo, efecto) {
  if (modo === 'fundido') { anim(seccion, { appear: { effect: 'fade', duration: 0.8 } }); return; }
  if (modo === 'palabras') {
    let h = null;
    walk(seccion, (x) => { if (!h && x.type === 'heading') h = x; });
    if (h) anim(h, { text: { mode: 'words', effect: 'fade', stagger: 0.06 } });
    return;
  }
  // cascada: las tarjetas o fotos suben una tras otra; si la lista ya se coloca sola (carrusel, mazo…) o no hay lista
  // de cajas, se funde la sección por partes. Con arrastrar o 3D, solo fundido (los dos mueven ya cada tarjeta).
  const l = listaLibre(seccion);
  if (l) anim(l.padre, { stagger: { effect: efecto === 'arrastrar' || efecto === '3d' ? 'fade' : 'up', step: 0.1 } });
  else anim(seccion, { stagger: { effect: 'fade', step: 0.12 } });
}

// ---- el plan ----

/** Valida un plan 2 y construye sus secciones. Devuelve { nodos, errores, avisos, titulo, estilo } (lo mismo que el plan 1).
 *  estiloBase = estilo de la página (se usa si el plan no trae "estilo"). */
// Enlaces a Google Maps de los locales: el bloque nace con el mapa de SU dirección de muestra. Si el plan cambia el nombre
// o la dirección de un local y da «Cómo llegar» solo como texto, el enlace seguía llevando a la dirección de muestra
// (pasaba en las plantillas y en cualquier plan de IA). Aquí, los mapas que el plan no tocó se rehacen con el nombre y la
// dirección que quedaron en su tarjeta. Si el plan da su propio enlace ({ texto, enlace }), ese se respeta.
const MAPA = 'https://www.google.com/maps/search/?api=1&query=';
const enlacesMapa = (nodo) => { const s = new Set(); walk(nodo, (n) => { const h = n.content?.href; if (n.type === 'button' && typeof h === 'string' && h.startsWith(MAPA)) s.add(h); }); return s; };
function rehacerMapas(nodo, deMuestra) {
  if (!deMuestra.size) return;
  walk(nodo, (caja) => {
    if (caja.type !== 'container' || caja.name !== 'Local') return;
    let nombre = '', direccion = '';
    walk(caja, (n) => { if (n.name === 'Nombre') nombre = n.content?.text ?? ''; if (n.name === 'Dirección') direccion = n.content?.text ?? ''; });
    const q = `${nombre} ${direccion}`.trim();
    if (!q) return;
    walk(caja, (n) => { if (n.type === 'button' && deMuestra.has(n.content?.href)) n.content = { ...n.content, href: MAPA + encodeURIComponent(q) }; });
  });
}

export function construirPlan2(plan, estiloBase = 'editorial') {
  const errores = [], avisos = [], nodos = [];
  if (!Array.isArray(plan.secciones) || !plan.secciones.length) return { nodos, errores: [tr('plan.sinSecciones')], avisos, titulo: null };
  const estilo = estiloDelPlan(plan, estiloBase, avisos);

  plan.secciones.forEach((s, i) => {
    const ctx0 = tr('plan.seccion', { n: i + 1 });
    if (!esObjeto(s)) { errores.push(tr('plan.noObjeto', { ctx: ctx0 })); return; }
    const b = bloqueDe(s.bloque);
    if (!b) { errores.push(tr('plan.bloqueNoExiste', { ctx: ctx0, bloque: s.bloque, lista: bloquesIA().map((x) => x.id).join(', ') })); return; }
    const claves = variantesIA(b);
    const ctx = `${ctx0} (${b.id})`;
    if (s.variante != null && !claves.includes(s.variante)) { errores.push(tr('plan.varianteNoExiste', { ctx, variante: s.variante, lista: claves.join(', ') })); return; }
    if (s.valores != null && !Array.isArray(s.valores)) { errores.push(tr('plan2.valoresLista', { ctx })); return; }
    const nodo = createBlock(b.id, s.variante ?? claves[0], estilo);
    delete nodo.content.alInicio; // marca solo para "Añadir bloque" del editor: el plan ya fija el orden

    const mapasDeMuestra = enlacesMapa(nodo);
    aplicarCasillas(moldeDe(nodo), s.valores ?? [], ctx, avisos);
    rehacerMapas(nodo, mapasDeMuestra);

    if (s.fondo !== undefined) {
      if (fondoValido(s.fondo)) nodo.styles.base.fondoImagen = s.fondo.trim();
      else avisos.push(tr('plan.fondoInvalido', { ctx }));
    }

    let efecto = null;
    const cats = s.categorias;
    const catsOk = Array.isArray(cats) && cats.every((c) => c == null || typeof c === 'string');
    if (cats !== undefined && !catsOk) avisos.push(tr('plan2.catsTipo', { ctx }));
    if (s.efecto != null) {
      if (!EFECTOS.includes(s.efecto)) avisos.push(tr('plan2.efectoNoExiste', { ctx, efecto: String(s.efecto).slice(0, 30), lista: EFECTOS.join(', ') }));
      else if (!admiteEfecto(nodo)) avisos.push(tr('plan2.efectoNo', { ctx }));
      else if (s.efecto === 'filtro' && !(catsOk && cats.length)) avisos.push(tr('plan2.filtroSinCats', { ctx }));
      else { efecto = s.efecto; aplicarEfecto(nodo, efecto); }
    }
    if (catsOk && cats !== undefined) {
      if (traeFiltro(nodo)) aplicarCategorias(nodo, cats, ctx, avisos);
      else if (s.efecto !== 'filtro') avisos.push(tr('plan2.catsSin', { ctx }));
    }

    if (s.aparecer != null) {
      if (!APARECER.includes(s.aparecer)) avisos.push(tr('plan2.aparecerNoExiste', { ctx, valor: String(s.aparecer).slice(0, 30), lista: APARECER.join(', ') }));
      else if (nodo.animation?.scene || walkHistoria(nodo)) avisos.push(tr('plan2.aparecerEscena', { ctx }));
      else aplicarAparecer(nodo, s.aparecer, efecto);
    }
    nodos.push(nodo);
  });
  const titulo = typeof plan.titulo === 'string' && plan.titulo.trim() ? limpiar(plan.titulo.trim()) : null;
  return { nodos: errores.length ? [] : nodos, errores, avisos, titulo, estilo };
}
