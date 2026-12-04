// TARJETAS DE RECETAS en la pestaña Animación (modo Esencial): una por receta que admita el elemento (animations/recetas.js).
// Cada tarjeta enseña qué hace (miniatura), lo deja ver en el propio lienzo sin guardar nada (▶ Verlo aquí) y lo pone con un clic.
// Puesta, debajo salen solo sus ajustes sencillos y "Quitar". Leer nunca escribe: un valor a mano se marca "Otra" y no se toca.
//
// "Verlo aquí" usa SIEMPRE el CSS REAL del export (cssNodo + KEYFRAMES) sobre una copia del nodo con la receta puesta, así que se
// ve igual que en la Vista previa (antes se imitaba con Web Animations y no coincidía: m3nt41, 2026-12-04). Y respeta el lienzo
// quieto: al terminar se quita todo.
//   - Entradas (suave, cascada, lado): ese CSS va al elemento del lienzo y se le pone .in (como hace el script al hacer scroll).
//   - Texto: en el lienzo el texto no está troceado; se pone ENCIMA una copia troceada como en el export (textoPartidoHtml),
//     se miden sus líneas con la misma función (medirLineas) y se anima esa copia.
//   - Hovers (botón, tarjeta): el CSS queda activo unos segundos y se pide pasar el ratón por encima.

import { t, idioma } from '../i18n/index.js';
import { getState, mutate } from '../core/store.js';
import { findNode } from '../core/tree.js';
import { receta, recetasDe, quitarReceta, reemplaza, EXACTA } from '../animations/recetas.js';
import { ponerModo } from '../core/modo.js';
import { ordenTrenDom, trenDom } from '../animations/tren.js';
import { cssNodo, KEYFRAMES, saltosCascada, usaContenedor } from '../animations/index.js';
import { medirLineas } from '../animations/text.js';
import { tieneEntradaPropia } from '../animations/stagger.js';
import { textoPartidoHtml } from '../export/exporter.js';
import { toast } from './plania.js';

const SEG_HOVER = 8; // segundos que el hover queda activo en el lienzo tras "Probarlo aquí"
const MINI = { suave: 1, cascada: 3, lado: 3, texto: 3, boton: 1, tarjeta: 1 }; // piezas de cada miniatura

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const opcion = (val, txt, actual) => `<option value="${esc(val)}"${val === actual ? ' selected' : ''}>${txt}</option>`;
const segs = (v) => `${Number(v).toLocaleString(idioma)} s`; // 0,8 s en español

/** Un ajuste: su desplegable y, si tiene "Exacta…", el campo de segundos (escondido hasta elegirla). */
function htmlCampo(a, puesta) {
  const v = puesta[a.key] ?? '';
  const opts = a.options.map(([val, clave, s]) => opcion(val, s != null ? `${t(clave)} · ${segs(s)}` : t(clave), v)).join('');
  let h = `<select data-receta-campo="${a.key}">${v ? '' : opcion('', t('receta.otra'), '')}${opts}`; // un valor a mano: "Otra"
  if (a.exacta) {
    h += opcion(EXACTA, t('receta.exacta'), v) + '</select>';
    const n = puesta[a.exacta.key] ?? '';
    h += `<span class="receta-seg"${v === EXACTA ? '' : ' hidden'}><input type="number" data-receta-num="${a.exacta.key}" data-receta-de="${a.key}" step="0.05" min="${a.exacta.min}" max="${a.exacta.max}" value="${n}" aria-label="${t(a.label)} (s)"> s</span>`;
  } else h += '</select>';
  return `<div class="campo"><label>${t(a.label)}</label><div class="receta-valor">${h}</div></div>`;
}

function htmlReceta(nodo, r) {
  const puesta = r.leer(nodo);
  let campos = '';
  if (puesta) for (const a of r.ajustes(nodo)) campos += htmlCampo(a, puesta);
  const otra = puesta ? null : reemplaza(nodo, r);
  const aviso = otra ? `<p class="receta-aviso">${t('receta.sustituye', { nombre: t(`receta.${otra}.titulo`) })}</p>` : '';
  const botones = `<button type="button" data-receta-ver>${t(r.grupos.includes('hover') ? 'receta.probarAqui' : 'receta.verAqui')}</button>`
    + (puesta ? `<button type="button" data-receta-quitar>${t('receta.quitar')}</button>` : `<button type="button" class="primario" data-receta-poner>${t('receta.poner')}</button>`);
  return `<section class="receta${puesta ? ' on' : ''}" data-receta="${r.id}" data-grupo="receta-${r.id}" data-kw="${esc(t(`receta.${r.id}.kw`))}">
<div class="receta-cab"><div class="receta-mini m-${r.id}" aria-hidden="true">${'<i></i>'.repeat(MINI[r.id] ?? 1)}</div>
<div><h3>${t(`receta.${r.id}.titulo`)}</h3><p class="anim-que">${t(`receta.${r.id}.que`)}</p></div></div>
${campos ? `<div class="anim-cuerpo">${campos}</div>` : ''}${aviso}<div class="receta-botones">${botones}</div></section>`;
}

/** HTML de la sección de recetas para `nodo` ('' si no se le ofrece ninguna). */
export function htmlRecetas(nodo) {
  const lista = recetasDe(nodo);
  if (!lista.length) return '';
  // lo fino (curva, distancia, otros efectos de entrada…) está en Completo: un botón para ir ahí sin buscar el interruptor
  return `<h4 class="cat">${t('receta.titulo')}</h4>${lista.map((r) => htmlReceta(nodo, r)).join('')}`
    + `<p class="receta-todo"><button type="button" class="enlace" data-receta-completo>${t('receta.verTodo')}</button></p>`;
}

/** Ajustes con los que se vería/pondría ahora: los puestos, o los de por defecto. */
const ajustesDe = (nodo, r) => r.leer(nodo) ?? r.porDefecto(nodo);

// ---- ▶ Verlo aquí ----
const enLienzo = (id) => document.querySelector(`.stage [data-id="${id}"]`);

/** Copia del nodo con la receta puesta (el nodo de verdad no se toca). */
function conReceta(nodo, r, a) {
  const copia = structuredClone(nodo);
  r.poner(copia, a);
  return copia;
}

/** Mete un <style> con el CSS real de `copia` para el selector `sel`. Devuelve la función que lo quita. */
function cssVivo(copia, sel) {
  document.getElementById('receta-viva')?.remove();
  const st = document.createElement('style');
  st.id = 'receta-viva';
  st.textContent = `${KEYFRAMES}
${cssNodo(copia, sel, { scroll: true, viewMode: getState().viewMode })}`;
  document.head.append(st);
  return () => st.remove();
}

/** Arranca (.in) y, cuando terminan todas sus animaciones, deja todo como estaba con `limpiar`. */
function arrancar(el, limpiar) {
  requestAnimationFrame(() => {
    el.classList.add('in');
    requestAnimationFrame(() => {
      const anims = el.getAnimations({ subtree: true });
      const fin = () => { el.classList.remove('in'); limpiar(); };
      if (!anims.length) return fin();
      Promise.allSettled(anims.map((x) => x.finished)).then(fin);
    });
  });
}

/** Entradas (Aparece suave, Uno tras otro, Entra desde el lado): el CSS del export en el propio elemento del lienzo. */
function entradaReal(nodo, el, a, r) {
  const copia = conReceta(nodo, r, a);
  const quitarCss = cssVivo(copia, `.stage [data-id="${nodo.id}"]`);
  const deshacer = [quitarCss];
  // como el export: la sección recorta en horizontal mientras algo entra desde fuera…
  if (r.id === 'lado') {
    const sec = el.closest('[data-type="section"]') ?? el;
    const antes = sec.style.overflowX;
    sec.style.overflowX = 'clip';
    deshacer.push(() => { sec.style.overflowX = antes; });
  }
  // …y, si la cascada va en tren sin columnas fijas, el turno de cada hijo sale de sus filas reales (lo mismo que SCRIPT_TREN)
  if (trenDom(copia)) {
    const s = copia.animation.stagger;
    const salta = new Set(copia.children.filter(tieneEntradaPropia).map((h) => h.id)); // como el script: los de entrada propia no
    let i = 0;
    for (const e of ordenTrenDom(el)) {
      if (salta.has(e.dataset.id)) continue;
      const r0 = `${((s.delay ?? 0) + i++ * (s.step ?? 0.12)).toFixed(3)}s`;
      const antes = e.style.animationDelay;
      e.style.animationDelay = `${r0},${r0}`;
      deshacer.push(() => { e.style.animationDelay = antes; });
    }
  }
  arrancar(el, () => deshacer.forEach((f) => f()));
}

/** Texto por líneas o palabras: una copia troceada como en el export, encima del original, con su CSS y sus líneas medidas. */
function textoReal(nodo, el, a, r) {
  const copia = conReceta(nodo, r, a);
  const tx = copia.animation.text;
  const clon = el.cloneNode(false);
  clon.removeAttribute('data-id');
  clon.removeAttribute('contenteditable');
  clon.classList.remove('sel', 'hov');
  clon.setAttribute('data-receta-clon', '');
  if (tx.mode === 'linesm') clon.setAttribute('data-lm', '');
  else clon.style.setProperty('--g', saltosCascada(copia.content.text, tx.mode));
  const partido = textoPartidoHtml(copia.content.text, tx.mode);
  clon.innerHTML = usaContenedor(tx) ? `<span class="tw">${partido}</span>` : partido;
  // encima del original, con su mismo sitio y ancho (fuera del flujo: no mueve nada)
  Object.assign(clon.style, { position: 'absolute', left: `${el.offsetLeft}px`, top: `${el.offsetTop}px`, width: `${el.offsetWidth}px`, margin: '0', pointerEvents: 'none' });
  el.after(clon);
  const vis = el.style.visibility;
  el.style.visibility = 'hidden';
  medirLineas(el.parentElement);
  const quitarCss = cssVivo(copia, '[data-receta-clon]');
  arrancar(clon, () => { clon.remove(); el.style.visibility = vis; quitarCss(); });
}

/** Hover de verdad durante SEG_HOVER segundos (el CSS del export, con la receta puesta en una copia). */
function hoverVivo(nodo, el, a, r) {
  const quitar = cssVivo(conReceta(nodo, r, a), `.stage [data-id="${nodo.id}"]`);
  toast(t('receta.pasaRaton', { s: SEG_HOVER }), false, 3500);
  setTimeout(quitar, SEG_HOVER * 1000);
}

const VER = { suave: entradaReal, cascada: entradaReal, lado: entradaReal, texto: textoReal, boton: hoverVivo, tarjeta: hoverVivo };

function verAqui(nodo, r, tarjeta) {
  const el = enLienzo(nodo.id);
  if (!el) return;
  VER[r.id]?.(nodo, el, ajustesDe(nodo, r), r);
  const mini = tarjeta.querySelector('.receta-mini'); // la miniatura se mueve a la vez
  if (mini) { mini.classList.remove('play'); void mini.offsetWidth; mini.classList.add('play'); }
}

/** Clics y cambios de las tarjetas. `idActual()` = el nodo del panel; `forzarDibujo()` = reconstruir el panel tras el cambio. */
export function initRecetas(host, { idActual, forzarDibujo }) {
  const nodoActual = () => { const id = idActual(); return id ? findNode(getState().page, id) : null; };
  const cambiar = (fn) => {
    const id = idActual();
    if (!id) return;
    forzarDibujo();
    mutate((page) => { const n = findNode(page, id); if (n) fn(n); });
  };
  host.addEventListener('click', (e) => {
    if (e.target.closest('[data-receta-completo]')) return ponerModo('completo');
    const b = e.target.closest('[data-receta-ver],[data-receta-poner],[data-receta-quitar]');
    const tarjeta = b?.closest('[data-receta]');
    const r = tarjeta && receta(tarjeta.dataset.receta);
    const nodo = nodoActual();
    if (!r || !nodo) return;
    if (b.dataset.recetaVer !== undefined) return verAqui(nodo, r, tarjeta);
    if (b.dataset.recetaPoner !== undefined) return cambiar((n) => r.poner(n, ajustesDe(n, r)));
    cambiar((n) => quitarReceta(n, r));
  });
  host.addEventListener('change', (e) => {
    const r = receta(e.target.closest('[data-receta]')?.dataset.receta);
    const { recetaCampo: campo, recetaNum: num, recetaDe: de } = e.target.dataset ?? {};
    if (!r || !(campo || num)) return;
    if (num) { // los segundos de "Exacta": se escriben al teclear (Intro o salir del campo)
      if (e.target.value === '' || Number.isNaN(Number(e.target.value))) return;
      return cambiar((n) => r.poner(n, { ...ajustesDe(n, r), [de]: EXACTA, [num]: Number(e.target.value) }));
    }
    if (e.target.value === EXACTA) { // elegir "Exacta…" aún no cambia nada: solo enseña el campo con los segundos de ahora
      const caja = e.target.parentElement.querySelector('.receta-seg');
      if (caja) { caja.hidden = false; caja.querySelector('input').select(); }
      return;
    }
    cambiar((n) => r.poner(n, { ...ajustesDe(n, r), [campo]: e.target.value }));
  });
}
