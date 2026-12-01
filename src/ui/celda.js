// CELDA DE LA REJILLA (inspector): cuadrito con las columnas y filas del padre. Clic = esa celda; arrastrar = ocupar varias.
// Encima van los 9 puntos (ui/mover.js), que aquí dicen dónde queda DENTRO de su celda. Lógica en core/celda.js.
import { t as tr } from '../i18n/index.js';
import { getState, setStyles } from '../core/store.js';
import { findNode } from '../core/tree.js';
import { leerCelda, valoresCelda, CLAVES_CELDA } from '../core/celda.js';

const MAX = 12, MAX_FILAS = 8;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Columnas y filas reales de la rejilla, medidas en el lienzo (así valen también las automáticas). */
function medirRejilla(padre) {
  const el = document.querySelector(`#preview [data-id="${CSS.escape(padre.id)}"]`);
  const cs = el && getComputedStyle(el);
  const cuenta = (v) => { const x = String(v ?? '').trim(); return !x || x === 'none' ? 1 : x.replace(/\[[^\]]*\]/g, ' ').trim().split(/\s+/).length; };
  return { cols: Math.min(MAX, cuenta(cs?.gridTemplateColumns)), filas: cuenta(cs?.gridTemplateRows) };
}

export function htmlCelda(nodo, est, padre, movil) {
  const { cols, filas: reales } = medirRejilla(padre);
  const c = leerCelda(est, cols, reales);
  const filas = Math.min(MAX_FILAS, Math.max(reales, (c.fila?.[1] ?? 1) - 1) + 1); // una de más, para poder crear fila
  const dentro = (i, r) => r && i >= r[0] && i < r[1];
  let celdas = '';
  for (let f = 1; f <= filas; f++) for (let k = 1; k <= cols; k++) {
    const on = dentro(k, c.col) && dentro(f, c.fila);
    const txt = esc(tr('celda.una', { c: k, f }));
    celdas += `<button type="button" data-celda="${k},${f}" class="${on ? 'on' : ''}${f > reales ? ' nueva' : ''}" title="${txt}" aria-label="${txt}" aria-pressed="${!!on}"></button>`;
  }
  const propio = CLAVES_CELDA.some((k) => k in (movil ? nodo.styles.mobile : nodo.styles.base));
  const auto = !c.col && !c.fila;
  return `<div class="campo v campo-celda"><label>${tr('celda.titulo')}</label><div class="rejilla" data-rejilla style="--c:${cols}">${celdas}</div>` +
    `<div class="botones"><button type="button" data-celda-auto class="${auto ? 'on' : ''}">${tr('celda.auto')}</button>` +
    `${movil && propio ? `<button type="button" data-celda-igual>${tr('insp.igualDesk')}</button>` : ''}</div><p class="modo">${tr('celda.ayuda')}</p></div>`;
}

export function initCelda(host, { idActual, forzarDibujo }) {
  let ini = null; // [col, fila] donde empezó el arrastre
  const leer = (b) => b.dataset.celda.split(',').map(Number);
  const nodo = () => { const id = idActual(); return id ? findNode(getState().page, id) : null; };
  const marcar = (a, b) => host.querySelectorAll('[data-celda]').forEach((x) => {
    const [c, f] = leer(x);
    x.classList.toggle('on', c >= Math.min(a[0], b[0]) && c <= Math.max(a[0], b[0]) && f >= Math.min(a[1], b[1]) && f <= Math.max(a[1], b[1]));
  });
  const guardar = (valores) => { forzarDibujo(); setStyles(idActual(), valores); };

  host.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-celda]');
    if (!b || e.button) return;
    e.preventDefault();
    ini = leer(b);
    marcar(ini, ini);
  });
  const debajo = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-celda]');
  addEventListener('pointermove', (e) => { const b = ini && debajo(e); if (b) marcar(ini, leer(b)); });
  addEventListener('pointerup', (e) => {
    if (!ini) return;
    const a = ini, b = debajo(e);
    ini = null;
    if (nodo()) guardar(valoresCelda(...a, ...(b ? leer(b) : a)));
  });
  addEventListener('pointercancel', () => { if (ini) { ini = null; forzarDibujo(); } });
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-celda]');
    if (b && e.detail === 0 && nodo()) { const k = b.dataset.celda; guardar(valoresCelda(...leer(b), ...leer(b))); host.querySelector(`[data-celda="${k}"]`)?.focus({ preventScroll: true }); return; } // teclado
    const n = e.target.closest('[data-celda-auto], [data-celda-igual]') && nodo();
    if (!n) return;
    const vacio = Object.fromEntries(CLAVES_CELDA.map((k) => [k, '']));
    const enMovil = getState().viewMode === 'mobile';
    // automático en móvil con celda en escritorio: hay que decirlo, si no se hereda
    const explicito = e.target.closest('[data-celda-auto]') && enMovil && CLAVES_CELDA.some((k) => k in n.styles.base);
    guardar(explicito ? { gridColumn: 'auto', gridRow: 'auto', gridArea: n.styles.base.gridArea ? 'auto' : '' } : vacio);
  });
}
