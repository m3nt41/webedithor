// CRUCETA de espacio interior (padding) del inspector: cuatro brazos (arriba, derecha, abajo, izquierda) y un centro que
// decide qué lados se mueven juntos (Todos / Opuestos / Cada uno).
// - Arrastrar un brazo hacia afuera = más espacio (2 px de ratón = 1 px; Ctrl = múltiplos de 8). Todo el arrastre = 1 Deshacer.
// - Clic en un brazo = +4 px (Shift = +32, Alt = resta).  - En el número: escribir, o flechas arriba/abajo (Shift = 8).
// Leer nunca escribe: un lado con un valor raro (2rem, 5 %...) se muestra tal cual y solo cambia si se toca.
// La lógica de los cuatro lados es la misma de los tiradores (espaciado.js).
import { t as tr } from '../i18n/index.js';
import { getState, setEstilosGesto } from '../core/store.js';
import { findNode } from '../core/tree.js';
import { effectiveStyles } from '../render/renderer.js';
import { LADOS, largas, tokensEfectivos, componer, ajustarValor, aplicarValor, ladosDeModo, verToken, leerTecleado, anchoConMargen } from './espaciado.js';
import { ico } from './iconos.js';

const LS_MODO = 'editor-landings:cruceta';
const MODOS = ['todos', 'opuestos', 'cada'];
const ICONO = {
  todos: ico('<path d="M7.5 10.5 10.5 7.5M8 5.5l1.5-1.5a3 3 0 0 1 4.3 4.3L12.3 9.8M10 12.5 8.5 14a3 3 0 0 1-4.3-4.3l1.5-1.5"/>'),
  opuestos: ico('<path d="M2.5 9h13M5 6.5 2.5 9 5 11.5M13 6.5 15.5 9 13 11.5"/>'),
  cada: ico('<rect x="3" y="3" width="4.5" height="4.5" rx="1"/><rect x="10.5" y="3" width="4.5" height="4.5" rx="1"/><rect x="3" y="10.5" width="4.5" height="4.5" rx="1"/><rect x="10.5" y="10.5" width="4.5" height="4.5" rx="1"/>'),
};
export const FLECHA = ['M5 11 9 7l4 4', 'M7 5l4 4-4 4', 'M5 7l4 4 4-4', 'M11 5 7 9l4 4'].map((d) => ico(`<path d="${d}"/>`));
const CLAVE_LADO = ['comun.arriba', 'comun.derecha', 'comun.abajo', 'comun.izquierda'];
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

let modo = (() => { try { const m = localStorage.getItem(LS_MODO); return MODOS.includes(m) ? m : 'opuestos'; } catch { return 'opuestos'; } })();

/** Claves que maneja la cruceta de `prop` ('padding' | 'margin'): el atajo y sus cuatro lados sueltos. */
export const clavesCruceta = (prop) => [prop, ...largas(prop)];
const NOMBRE = { padding: 'campo.padding', margin: 'campo.margen' };
const propDe = (el) => el.closest('[data-cruceta]').dataset.cruceta;

/** Estado de partida: tokens guardados y px reales medidos en el lienzo (para lados sin valor o en otra unidad). */
export function partidaEspacio(n, prop) {
  const el = document.querySelector(`#preview [data-id="${CSS.escape(n.id)}"]`);
  const cs = el && getComputedStyle(el);
  const tokens = tokensEfectivos(effectiveStyles(n, getState().viewMode), prop);
  const px = LADOS.map((l, i) => (/^\d+(\.\d+)?px$/i.test(tokens[i] ?? '') ? parseFloat(tokens[i]) : parseFloat(cs?.[prop + l]) || 0));
  return { prop, tokens, px };
}
/** Qué hay que escribir (y borrar) para dejar los 4 lados así. Normal: el atajo (`padding`). En móvil, si el escritorio tiene
 *  lados sueltos (paddingTop…), también lados sueltos: si no, los del escritorio pisarían al atajo. */
export function valoresEspacio(n, prop, tokens) {
  const movil = getState().viewMode === 'mobile';
  const sueltos = movil && largas(prop).some((k) => k in n.styles.base);
  const valores = sueltos ? Object.fromEntries(largas(prop).map((k, i) => [k, tokens[i]])) : { [prop]: componer(tokens) };
  Object.assign(valores, anchoConMargen(n, effectiveStyles(n, getState().viewMode).width, prop, tokens));
  return { valores, borrar: clavesCruceta(prop).filter((k) => !(k in valores)) };
}

export function htmlCruceta(prop, est, heredado) {
  const tk = tokensEfectivos(est, prop);
  const brazo = (i) => `<div class="brazo" data-lado="${i}" title="${esc(tr('cruceta.ayuda'))}">${FLECHA[i]}<input data-cruz="${i}" value="${esc(verToken(tk[i]))}" placeholder="–" spellcheck="false" autocomplete="off" aria-label="${esc(`${tr(NOMBRE[prop])}: ${tr(CLAVE_LADO[i])}`)}"></div>`;
  return `<div class="cruceta${heredado ? ' heredado' : ''}" data-cruceta="${prop}" data-modo="${modo}">${brazo(0)}${brazo(3)}` +
    `<button type="button" class="centro" data-cruz-centro title="${esc(tr('cruceta.centro'))}">${htmlCentro()}</button>${brazo(1)}${brazo(2)}</div>`;
}
const htmlCentro = () => `${ICONO[modo]}<span>${tr(`cruceta.${modo}`)}</span>`;

/** Pone al día los números sin reconstruir el panel (el que se está escribiendo no se toca, salvo `todo`). */
export function pintarCruceta(host, est, todo = false) {
  host.querySelectorAll('[data-cruz]').forEach((inp) => {
    if (inp === document.activeElement && !todo) return;
    inp.value = verToken(tokensEfectivos(est, propDe(inp))[+inp.dataset.cruz]);
    inp.classList.remove('invalido');
  });
}

/** Eventos (delegados en el panel). idActual() = nodo dibujado; redibujar() = que el próximo cambio reconstruya el panel. */
export function initCruceta(host, { idActual, forzarDibujo }) {
  let arrastre = null, cont = 0;

  const nodoActual = () => { const id = idActual(); return id ? findNode(getState().page, id) : null; };
  const estilosDe = (n) => effectiveStyles(n, getState().viewMode);
  const partida = partidaEspacio;
  function escribir(n, prop, tokens, clave) {
    const { valores, borrar } = valoresEspacio(n, prop, tokens);
    setEstilosGesto(n.id, valores, borrar, clave);
  }
  const repintar = () => {
    const n = nodoActual();
    if (!n) return;
    const est = estilosDe(n);
    pintarCruceta(host, est);
    for (const k of ['padding', 'margin', 'width']) {
      const crudo = host.querySelector(`input[data-s="${k}"]`);
      if (crudo && crudo !== document.activeElement) crudo.value = est[k] ?? '';
    }
  };
  /** Un lado pasa a `valor` px (y los que digan el centro). No escribe nada si no cambia nada. */
  function poner(n, p, lado, valor, clave) {
    const af = ladosDeModo(lado, modo);
    if (af.every((i) => p.tokens[i] === `${valor}px`)) return false;
    escribir(n, p.prop, aplicarValor(p.tokens, p.px, af, valor), clave);
    return true;
  }

  host.addEventListener('click', (e) => {
    const centro = e.target.closest('[data-cruz-centro]');
    if (centro) { // solo cambia qué lados van juntos: no toca la página
      modo = MODOS[(MODOS.indexOf(modo) + 1) % MODOS.length];
      try { localStorage.setItem(LS_MODO, modo); } catch { /* sin localStorage: no pasa nada */ }
      host.querySelectorAll('[data-cruceta]').forEach((c) => { c.dataset.modo = modo; c.querySelector('[data-cruz-centro]').innerHTML = htmlCentro(); });
      return;
    }
    const q = e.target.closest('[data-cruz-quitar]'), n = q && nodoActual();
    if (n) {
      const prop = q.dataset.cruzQuitar, movil = getState().viewMode === 'mobile';
      // sin margen, el ancho que se descontó vuelve a ser el de antes (en móvil: el de escritorio)
      const ancho = anchoConMargen(n, (movil ? n.styles.mobile : n.styles.base).width, prop, ['0', '0', '0', '0']);
      forzarDibujo();
      setEstilosGesto(n.id, movil ? {} : ancho, [...clavesCruceta(prop), ...(movil ? Object.keys(ancho) : [])]);
    }
  });

  // ---- Arrastrar (o clic) en un brazo ----
  host.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-cruceta] .brazo');
    const n = b && nodoActual();
    if (!n || e.button !== 0 || e.target.matches('input')) return;
    e.preventDefault(); // que no seleccione texto
    if (host.contains(document.activeElement)) document.activeElement.blur();
    arrastre = { b, id: n.id, lado: +b.dataset.lado, x: e.clientX, y: e.clientY, p: partida(n, propDe(b)), clave: `gesto:cruceta:${n.id}:${Date.now()}:${++cont}`, movido: false, escrito: false };
    b.setPointerCapture(e.pointerId);
    b.classList.add('activo');
  });
  host.addEventListener('pointermove', (e) => {
    const a = arrastre;
    const n = a && nodoActual();
    if (!n || n.id !== a.id) return;
    const k = [a.y - e.clientY, e.clientX - a.x, e.clientY - a.y, a.x - e.clientX][a.lado]; // hacia afuera suma
    if (Math.abs(k) > 3) a.movido = true;
    if (!a.movido) return;
    const valor = ajustarValor(a.p.px[a.lado] + k / 2, { ctrl: e.ctrlKey });
    if (!a.escrito && valor === Math.round(a.p.px[a.lado])) return;
    if (a.ultimo === valor) return;
    a.ultimo = valor; a.escrito = true;
    escribir(n, a.p.prop, aplicarValor(a.p.tokens, a.p.px, ladosDeModo(a.lado, modo), valor), a.clave);
    repintar();
  });
  const fin = (e) => {
    const a = arrastre;
    if (!a) return;
    arrastre = null;
    a.b.classList.remove('activo');
    const n = nodoActual();
    if (e.type !== 'pointerup' || a.movido || !n || n.id !== a.id) return;
    const paso = (e.shiftKey ? 32 : 4) * (e.altKey ? -1 : 1);
    forzarDibujo();
    if (!poner(n, a.p, a.lado, ajustarValor(a.p.px[a.lado] + paso))) forzarDibujo(false);
  };
  host.addEventListener('pointerup', fin);
  host.addEventListener('pointercancel', fin);

  // ---- El número ----
  host.addEventListener('input', (e) => {
    const t = e.target;
    const n = t.dataset.cruz !== undefined && nodoActual();
    if (!n) return;
    const prop = propDe(t), tk = leerTecleado(t.value, prop);
    t.classList.toggle('invalido', !tk && t.value.trim() !== '');
    if (!tk) return;
    const p = partida(n, prop), af = ladosDeModo(+t.dataset.cruz, modo);
    if (af.every((i) => p.tokens[i] === tk)) return;
    const base = aplicarValor(p.tokens, p.px, [], 0); // los lados sin valor, a lo que miden hoy
    escribir(n, prop, base.map((v, i) => (af.includes(i) ? tk : v)), `cruceta:${prop}:${n.id}:${t.dataset.cruz}:${getState().viewMode}`);
    repintar();
  });
  host.addEventListener('keydown', (e) => {
    const t = e.target;
    const n = t.dataset?.cruz !== undefined && nodoActual();
    if (!n) return;
    if (e.key === 'Enter') { t.blur(); return; }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const p = partida(n, propDe(t)), lado = +t.dataset.cruz;
    const valor = ajustarValor(p.px[lado] + (e.shiftKey ? 8 : 1) * (e.key === 'ArrowUp' ? 1 : -1));
    if (poner(n, p, lado, valor, `cruceta:${p.prop}:${n.id}:${lado}:${getState().viewMode}`)) { repintar(); t.value = String(valor); t.classList.remove('invalido'); }
  });
  host.addEventListener('focusin', (e) => { // entrar en un número lo selecciona entero: se teclea encima
    const t = e.target;
    if (t.dataset?.cruz !== undefined) setTimeout(() => { if (document.activeElement === t) t.select(); }, 0);
  });
  host.addEventListener('focusout', (e) => { // al salir, se ve lo guardado (aunque quedara algo a medias)
    const n = e.target.dataset?.cruz !== undefined && nodoActual();
    if (n) pintarCruceta(host, estilosDe(n), true);
  });
}
