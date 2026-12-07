// ATAJOS (recetas de un clic) y ▶ "Verlo aquí" de la pestaña Animación.
// Una receta (animations/recetas.js) solo RELLENA grupos normales (Al aparecer, Cascada, Texto, hover…) con valores buenos: aquí
// es un chip arriba de la pestaña. Al pulsarlo escribe sus grupos (un paso de Deshacer) y abre sus tarjetas; si pisó algo que
// ya estaba puesto, lo dice con un botón Deshacer. Los ajustes (velocidad, retraso…) se cambian luego en la tarjeta de cada
// efecto, como cualquier otro (m3nt41, 2026-12-07: "las recetas son solo atajos").
//
// "Verlo aquí" usa SIEMPRE el CSS REAL del export (cssNodo + KEYFRAMES) sobre una copia del nodo, así que se ve igual que en la
// Vista previa. Y respeta el lienzo quieto: al terminar se quita todo.
//   - Entradas (Al aparecer, Cascada): ese CSS va al elemento del lienzo y se le pone .in (como hace el script al hacer scroll).
//   - Texto: en el lienzo el texto no está troceado; se pone ENCIMA una copia troceada como en el export (textoPartidoHtml),
//     se miden sus líneas con la misma función (medirLineas) y se anima esa copia.
//   - Al pasar el mouse: el CSS queda activo unos segundos y se pide pasar el ratón por encima.

import { t } from '../i18n/index.js';
import { getState, mutate, undo } from '../core/store.js';
import { findNode } from '../core/tree.js';
import { receta, recetasDe, reemplaza } from '../animations/recetas.js';
import { ordenTrenDom, trenDom } from '../animations/tren.js';
import { cssNodo, KEYFRAMES, saltosCascada, usaContenedor, GRUPOS_ANIM } from '../animations/index.js';
import { medirLineas } from '../animations/text.js';
import { tieneEntradaPropia } from '../animations/stagger.js';
import { textoPartidoHtml } from '../export/exporter.js';
import { toast } from './plania.js';

const SEG_HOVER = 8; // segundos que el hover queda activo en el lienzo tras "Verlo aquí"

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Fila de atajos para `nodo` ('' si no se le ofrece ninguno). Un atajo ya puesto sale marcado (✓) y lleva a sus tarjetas. */
export function htmlAtajos(nodo) {
  const lista = recetasDe(nodo);
  if (!lista.length) return '';
  const chips = lista.map((r) => {
    const puesta = !!r.leer(nodo);
    return `<button type="button" class="atajo${puesta ? ' on' : ''}" data-receta="${r.id}" aria-pressed="${puesta}" title="${esc(t(`receta.${r.id}.que`))}">${puesta ? '✓ ' : '+ '}${t(`receta.${r.id}.titulo`)}</button>`;
  }).join('');
  return `<div class="atajos" data-grupo="atajos" data-kw="${esc(lista.map((r) => t(`receta.${r.id}.kw`)).join(' '))}"><p class="atajos-t">${t('receta.titulo')}</p><div class="atajos-fila">${chips}</div></div>`;
}

// ---- ▶ Verlo aquí ----
const enLienzo = (id) => document.querySelector(`.stage [data-id="${id}"]`);

/** Grupos que se pueden ver en el lienzo. */
export const VISIBLES = ['appear', 'stagger', 'text', 'hover'];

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

/** Entradas (Al aparecer, Cascada): el CSS del export en el propio elemento del lienzo. */
function entradaReal(copia, el) {
  const quitarCss = cssVivo(copia, `.stage [data-id="${copia.id}"]`);
  const deshacer = [quitarCss];
  // como el export: la sección recorta en horizontal mientras algo entra desde todo su ancho…
  if (copia.animation.appear?.recorrido === 'ancho' || copia.animation.stagger?.recorrido === 'ancho') {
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
function textoReal(copia, el) {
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

/** Hover de verdad durante SEG_HOVER segundos (el CSS del export). */
function hoverVivo(copia) {
  const quitar = cssVivo(copia, `.stage [data-id="${copia.id}"]`);
  toast(t('receta.pasaRaton', { s: SEG_HOVER }), false, 3500);
  setTimeout(quitar, SEG_HOVER * 1000);
}

/** ▶ de la tarjeta del grupo `gid`: enseña en el lienzo SOLO ese efecto, tal como está puesto (no guarda nada). */
export function verGrupo(nodo, gid) {
  const el = enLienzo(nodo.id);
  if (!el || !nodo.animation?.[gid]) return;
  const copia = structuredClone(nodo);
  copia.animation = { [gid]: copia.animation[gid] }; // solo ese efecto (los demás no se mezclan en la prueba)
  if (gid === 'text') textoReal(copia, el);
  else if (gid === 'hover') hoverVivo(copia);
  else entradaReal(copia, el);
}

/** Clic en un atajo. `idActual()` = el nodo del panel; `alPoner(ids)` = qué tarjetas abrir tras ponerlo. */
export function initRecetas(host, { idActual, forzarDibujo, alPoner, irA }) {
  host.addEventListener('click', (e) => {
    const b = e.target.closest('.atajo[data-receta]');
    const r = b && receta(b.dataset.receta);
    const id = idActual();
    const nodo = id && findNode(getState().page, id);
    if (!r || !nodo) return;
    if (r.leer(nodo)) return irA(r.grupos.find((g) => nodo.animation?.[g]) ?? r.grupos[0]); // ya puesta: a su tarjeta
    // ¿pisa algo? otra receta que comparte un grupo, o un grupo puesto a mano
    const otra = reemplaza(nodo, r);
    const pisados = r.grupos.filter((g) => nodo.animation?.[g]);
    alPoner(r.grupos);
    forzarDibujo();
    mutate((page) => { const n = findNode(page, id); if (n) r.poner(n, r.porDefecto(n)); });
    if (otra || pisados.length) {
      const antes = otra ? t(`receta.${otra}.titulo`) : pisados.map((g) => GRUPOS_ANIM.find((x) => x.id === g)?.titulo ?? g).join(', ');
      toast(t('receta.cambio', { nombre: t(`receta.${r.id}.titulo`), antes }), false, 6000, { texto: t('barra.deshacer'), fn: undo });
    }
  });
}
