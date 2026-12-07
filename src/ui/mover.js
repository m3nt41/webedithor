// MANDO "MOVER" del inspector (títulos, textos, botones, imágenes e iconos): la flecha dice hacia dónde va el elemento.
// Nada de posiciones libres: la página tiene que seguir siendo flexible, así que por dentro solo escribe márgenes.
// - Dentro de una columna (lo normal) o una rejilla:
//     ← →  izquierda / centro / derecha, con márgenes `auto` (valen en cualquier pantalla).
//     ↑ ↓  quita o pone aire encima (margin-top): 8 px por clic, 32 con Shift; nunca menos de 0.
// - Dentro de una fila: ← → lo cambia de sitio con su vecino; ↑ ↓ lo pone arriba / al centro / abajo de la fila (align-self).
// - Dentro de un contenedor que superpone (core/apilar.js): 9 puntos para decir dónde va y dos botones de capa.
// - Centro: lo deja como estaba antes de moverlo (o, si ya no se sabe, sin margen).
import { t as tr } from '../i18n/index.js';
import { getState, setEstilosGesto, setStyles, moveBy } from '../core/store.js';
import { findNode, findParent } from '../core/tree.js';
import { effectiveStyles } from '../render/renderer.js';
import { usaCarrusel } from '../animations/carrusel.js';
import { PUNTOS } from '../core/apilar.js';
import { tokensEfectivos, aplicarValor, anchoConMargen, posicionDe, tokensPosicion } from './espaciado.js';
import { clavesCruceta, valoresEspacio, partidaEspacio, FLECHA } from './cruceta.js';
import { ico } from './iconos.js';
import { toast } from './plania.js';

const DIRS = ['arriba', 'derecha', 'abajo', 'izquierda']; // mismo orden que los lados
const CLAVES = [...clavesCruceta('margin'), 'alignSelf'];
const VOLVER = ico('<path d="M4 7.5A5.5 5.5 0 1 1 3.6 10.5M4 3.5v4h4"/>');
const ESTIRAR = ico('<path d="M3 7V3h4M15 11v4h-4M11 3h4v4M7 15H3v-4"/>');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function htmlMover() {
  // Una fila como las demás: ← ↑ ↓ → y ↺ Volver (solo icono; su nombre, para el lector de pantalla y al pasar el ratón)
  const b = (i) => `<button type="button" class="brazo" data-lado="${i}" data-mover="${i}" title="${esc(tr(`mover.${DIRS[i]}`))}" aria-label="${esc(tr(`mover.${DIRS[i]}`))}">${FLECHA[i]}</button>`;
  return `<div class="campo ctl"><label>${tr('mover.fila')}</label><div class="botones mover" data-mando>${b(3)}${b(0)}${b(2)}${b(1)}` +
    `<button type="button" class="volver" data-mover="volver" title="${esc(tr('mover.volverAyuda'))}">${VOLVER}<span class="sr">${tr('mover.volver')}</span></button></div></div>`;
}

const FILAS = ['arriba', 'medio', 'abajo'], COLS = ['izquierda', 'centro', 'derecha'];
const punto = (v) => { const i = PUNTOS.indexOf(String(v ?? '').replace('flex-', '')); return i < 0 ? 0 : i; };

/** Los 9 puntos de un elemento: en un contenedor que superpone (con sus botones de capa) o dentro de su celda de una cuadrícula
 *  (rejilla = true: con Estirar, que es lo de fábrica). */
export function htmlPuntos(est, rejilla = false) {
  const libre = rejilla && !est.alignSelf && !est.justifySelf || (rejilla && /^(auto|stretch)$/.test(est.alignSelf) && /^(auto|stretch)$/.test(est.justifySelf));
  const f = libre ? -1 : punto(est.alignSelf), c = libre ? -1 : punto(est.justifySelf);
  const b = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => {
    const txt = esc(`${tr(`apilar.${FILAS[i]}`)}, ${tr(`apilar.${COLS[j]}`)}`);
    return `<button type="button" data-punto="${i},${j}" class="${i === f && j === c ? 'on' : ''}" aria-pressed="${i === f && j === c}" title="${txt}" aria-label="${txt}"><i></i></button>`;
  })).join('');
  return `<div class="puntos-caja"><div class="puntos" data-puntos role="group" aria-label="${esc(tr('apilar.donde'))}">${b}</div>` +
    (rejilla ? `<div class="capas"><button type="button" data-estirar class="${libre ? 'on' : ''}" title="${esc(tr('celda.estirarAyuda'))}">${ESTIRAR}<span>${tr('celda.estirar')}</span></button></div></div>` :
    `<div class="capas"><button type="button" data-capa-z="1" title="${esc(tr('apilar.frenteAyuda'))}">${FLECHA[0]}<span>${tr('apilar.frente')}</span></button>` +
    `<button type="button" data-capa-z="-1" title="${esc(tr('apilar.fondoAyuda'))}">${FLECHA[2]}<span>${tr('apilar.fondo')}</span></button></div></div>`);
}

export function initMover(host, { idActual, forzarDibujo }) {
  const originales = new Map(); // "id:vista" -> lo que tenía antes del primer movimiento (solo en memoria)

  const destino = (n) => (getState().viewMode === 'mobile' ? n.styles.mobile : n.styles.base);
  const el = (id) => document.querySelector(`#preview [data-id="${CSS.escape(id)}"]`);

  /** Cómo está colocado dentro de su padre: 'fila' | 'filaReves' | 'columna'. */
  function disposicion(padre) {
    if (usaCarrusel(padre)) return 'fila';
    const s = effectiveStyles(padre, getState().viewMode);
    if (!/flex/.test(s.display ?? '')) return 'columna';
    const d = s.flexDirection || 'row';
    return d === 'row' ? 'fila' : d === 'row-reverse' ? 'filaReves' : 'columna';
  }

  /** Hueco a los lados [izquierda, derecha] dentro del padre, y si cabe moverlo (un texto largo ocupa todo el ancho). */
  function medir(n, padre) {
    const e = el(n.id), p = el(padre.id);
    if (!e || !p) return null;
    const cs = getComputedStyle(p), a = e.getBoundingClientRect(), b = p.getBoundingClientRect();
    const izq = b.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
    const der = b.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
    let ancho = a.width;
    if (['heading', 'text'].includes(n.type) && !effectiveStyles(n, getState().viewMode).width) { // con `auto` el texto se ajusta a sus letras
      const antes = e.style.width;
      e.style.width = 'max-content';
      ancho = Math.min(e.getBoundingClientRect().width, a.width);
      e.style.width = antes;
    }
    const grid = /grid/.test(cs.display); // en rejilla, su hueco es la celda: no se sabe desde aquí, se deja probar
    return { izq: a.left - izq, der: der - a.right, cabe: grid || der - izq - ancho > 1, alineado: getComputedStyle(e).textAlign };
  }

  function recordar(n) {
    const k = `${n.id}:${getState().viewMode}`;
    if (originales.has(k)) return;
    originales.set(k, Object.fromEntries(CLAVES.filter((c) => c in destino(n)).map((c) => [c, destino(n)[c]])));
  }
  const clave = (n, eje) => `mover:${n.id}:${eje}:${getState().viewMode}`;
  function escribir(n, tokens, eje) {
    recordar(n);
    forzarDibujo();
    const { valores, borrar } = valoresEspacio(n, 'margin', tokens);
    setEstilosGesto(n.id, valores, borrar, clave(n, eje));
  }

  /** ← → en una columna: izquierda (0) / centro (1) / derecha (2). */
  function aLosLados(n, padre, paso) {
    const m = medir(n, padre);
    if (m && !m.cabe) return toast(tr('mover.sinSitio'));
    const { tokens, px } = partidaEspacio(n, 'margin');
    const antes = posicionDe(tokens, m);
    const pos = antes + paso;
    if (pos < 0 || pos > 2) return toast(tr('mover.tope'));
    escribir(n, tokensPosicion(aplicarValor(tokens, px, [], 0), pos), 'x');
  }

  /** ↑ ↓ en una columna: aire encima. */
  function enVertical(n, paso) {
    const { tokens, px } = partidaEspacio(n, 'margin');
    if (paso < 0 && px[0] <= 0) return toast(tr('mover.pegado'));
    escribir(n, aplicarValor(tokens, px, [0], Math.max(0, Math.round(px[0] + paso))), 'y');
  }

  /** ↑ ↓ en una fila: arriba / centro / abajo de la fila. */
  function enFila(n, padre, paso) {
    const orden = ['flex-start', 'center', 'flex-end'];
    const est = effectiveStyles(n, getState().viewMode), ep = effectiveStyles(padre, getState().viewMode);
    const ahora = [est.alignSelf, ep.alignItems].find((v) => v && v !== 'auto') ?? 'stretch';
    const i = Math.max(0, ['flex-start', 'center', 'flex-end', 'start', '', 'end'].indexOf(ahora) % 3);
    const j = i + paso;
    if (j < 0 || j > 2) return toast(tr('mover.tope'));
    recordar(n);
    forzarDibujo();
    setEstilosGesto(n.id, { alignSelf: orden[j] }, [], clave(n, 'fila'));
  }

  function volver(n) {
    const k = `${n.id}:${getState().viewMode}`, movil = getState().viewMode === 'mobile';
    const final = { ...(originales.get(k) ?? {}) }; // sin recuerdo (otra sesión): fuera márgenes y align-self
    originales.delete(k);
    const d = destino(n), borrar = CLAVES.filter((c) => !(c in final));
    // el ancho solo se toca si era el que se descontó por el margen (en móvil vuelve a valer el de escritorio)
    const ancho = anchoConMargen(n, d.width, 'margin', tokensEfectivos(movil ? { ...n.styles.base, ...final } : final, 'margin'));
    if (movil) borrar.push(...Object.keys(ancho)); else Object.assign(final, ancho);
    if (CLAVES.every((c) => d[c] === final[c]) && !Object.keys(ancho).length) return;
    forzarDibujo();
    setEstilosGesto(n.id, final, borrar);
  }

  // ---- Estirar (en una cuadrícula): vuelve a llenar su celda ----
  host.addEventListener('click', (e) => {
    const id = e.target.closest('[data-estirar]') && idActual();
    const n = id && findNode(getState().page, id);
    if (!n) return;
    const movil = getState().viewMode === 'mobile';
    forzarDibujo();
    setStyles(id, Object.fromEntries(['alignSelf', 'justifySelf'].map((k) => [k, movil && n.styles.base[k] ? 'stretch' : ''])));
  });

  // ---- 9 puntos y capas ----
  host.addEventListener('click', (e) => {
    const p = e.target.closest('[data-punto]'), z = e.target.closest('[data-capa-z]');
    const id = (p || z) && idActual();
    const { page, viewMode } = getState();
    const n = id && findNode(page, id), padre = n && findParent(page, id);
    if (!padre) return;
    if (z) {
      const paso = +z.dataset.capaZ, k = padre.children.findIndex((x) => x.id === id) + paso;
      if (k < 0 || k >= padre.children.length) { toast(tr(paso > 0 ? 'apilar.yaFrente' : 'apilar.yaFondo')); return; }
      forzarDibujo();
      moveBy(id, paso); // el último de la lista se ve encima
      if (viewMode === 'mobile') toast(tr('mover.ordenMovil'));
    } else {
      const [i, j] = p.dataset.punto.split(',').map(Number);
      const est = effectiveStyles(n, viewMode), valores = { alignSelf: PUNTOS[i], justifySelf: PUNTOS[j] };
      // un margen `auto` (Mover, Centrar) mandaría más que el punto: se quita
      const m = tokensEfectivos(est, 'margin');
      if (m.includes('auto')) {
        const { valores: v2, borrar } = valoresEspacio(n, 'margin', m.map((t) => (t === 'auto' || t == null ? '0px' : t)));
        Object.assign(valores, v2, Object.fromEntries(borrar.filter((k) => k in destino(n)).map((k) => [k, ''])));
      }
      if (est.alignSelf === valores.alignSelf && est.justifySelf === valores.justifySelf && Object.keys(valores).length === 2) return;
      forzarDibujo();
      setStyles(id, valores);
    }
    if (e.detail === 0) host.querySelector(p ? `[data-punto="${p.dataset.punto}"]` : `[data-capa-z="${z.dataset.capaZ}"]`)?.focus({ preventScroll: true });
  });

  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mover]');
    const id = b && idActual();
    const { page } = getState();
    const n = id && findNode(page, id), padre = n && findParent(page, id);
    if (!padre) return;
    const que = b.dataset.mover;
    if (que === 'volver') volver(n);
    else {
      const disp = disposicion(padre), i = +que, paso = i === 1 || i === 2 ? 1 : -1;
      if (i % 2 === 0) {
        if (disp === 'columna') enVertical(n, paso * (e.shiftKey ? 32 : 8));
        else enFila(n, padre, paso);
      } else if (disp === 'columna') aLosLados(n, padre, paso);
      else {
        const delta = disp === 'filaReves' ? -paso : paso;
        const k = padre.children.findIndex((x) => x.id === id) + delta;
        if (k < 0 || k >= padre.children.length) toast(tr('mover.tope'));
        else {
          forzarDibujo();
          moveBy(id, delta);
          if (getState().viewMode === 'mobile') toast(tr('mover.ordenMovil'));
        }
      }
    }
    // con teclado (Enter/espacio) el foco vuelve a la misma flecha para poder repetir
    if (e.detail === 0) host.querySelector(`[data-mover="${que}"]`)?.focus({ preventScroll: true });
  });
}
