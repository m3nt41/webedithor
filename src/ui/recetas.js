// TARJETAS DE RECETAS en la pestaña Animación (modo Esencial): una por receta que admita el elemento (animations/recetas.js).
// Cada tarjeta enseña qué hace (miniatura), lo deja ver en el propio lienzo sin guardar nada (▶ Verlo aquí) y lo pone con un clic.
// Puesta, debajo salen solo sus ajustes sencillos y "Quitar". Leer nunca escribe: un valor a mano se marca "Otra" y no se toca.
//
// "Verlo aquí" respeta el lienzo quieto: nada se queda puesto.
//   - Entradas (suave, cascada, lado, texto): se animan UNA vez con Web Animations, con los tiempos de la receta.
//   - Hovers (botón, tarjeta): durante unos segundos se activa el CSS REAL del export para ese elemento (cssNodo) y se pide
//     pasar el ratón por encima. Así se ve exactamente lo que saldrá en la página.

import { t } from '../i18n/index.js';
import { getState, mutate } from '../core/store.js';
import { findNode } from '../core/tree.js';
import { receta, recetasDe, quitarReceta, reemplaza, VELOCIDADES } from '../animations/recetas.js';
import { esTextoSuelto, PARTE_DESLIZAR, FUNDIDO_DESLIZAR } from '../animations/base.js';
import { ordenTrenDom } from '../animations/tren.js';
import { tieneEntradaPropia } from '../animations/stagger.js';
import { cssNodo } from '../animations/index.js';
import { toast } from './plania.js';

const CURVA_DESLIZAR = 'cubic-bezier(.25,.8,.25,1)'; // "deslizar" en base.js
const CURVA_SUAVE = 'cubic-bezier(.22,1,.36,1)'; // "suave" en base.js
const SEG_HOVER = 8; // segundos que el hover queda activo en el lienzo tras "Probarlo aquí"
const MINI = { suave: 1, cascada: 3, lado: 3, texto: 3, boton: 1, tarjeta: 1 }; // piezas de cada miniatura

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const opcion = (val, txt, actual) => `<option value="${esc(val)}"${val === actual ? ' selected' : ''}>${txt}</option>`;

function htmlReceta(nodo, r) {
  const puesta = r.leer(nodo);
  let campos = '';
  if (puesta) for (const a of r.ajustes(nodo)) {
    const v = puesta[a.key] ?? '';
    campos += `<div class="campo"><label>${t(a.label)}</label><select data-receta-campo="${a.key}">`
      + (v ? '' : opcion('', t('receta.otra'), '')) // un valor a mano: "Otra" hasta que se elija una
      + a.options.map(([val, clave]) => opcion(val, t(clave), v)).join('') + '</select></div>';
  }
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
  return `<h4 class="cat">${t('receta.titulo')}</h4>${lista.map((r) => htmlReceta(nodo, r)).join('')}`;
}

/** Ajustes con los que se vería/pondría ahora: los puestos, o los de por defecto. */
const ajustesDe = (nodo, r) => r.leer(nodo) ?? r.porDefecto(nodo);

// ---- ▶ Verlo aquí ----
const enLienzo = (id) => document.querySelector(`.stage [data-id="${id}"]`);

/** Fundido (y, si se pide, viaje desde el lado) de un elemento del lienzo, una vez. Devuelve la animación del fundido. */
function entrar(e, { d, retraso = 0, desde = 0, curva = CURVA_SUAVE, fundido = 'linear', parte = 1 }) {
  if (desde) e.animate([{ translate: `${desde * 100}% 0` }, { translate: '0 0' }], { duration: d * parte, delay: retraso, easing: curva, fill: 'backwards' });
  return e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d, delay: retraso, easing: fundido, fill: 'backwards' });
}

/** Mientras algo entra desde fuera, la sección recorta en horizontal (como en el export); al terminar, como estaba. */
function recortarMientras(el, animaciones) {
  const sec = el.closest('[data-type="section"]') ?? el;
  const antes = sec.style.overflowX;
  sec.style.overflowX = 'clip';
  const fin = animaciones.reduce((a, b) => (b.effect.getComputedTiming().endTime > a.effect.getComputedTiming().endTime ? b : a));
  const volver = () => { sec.style.overflowX = antes; };
  fin.finished.then(volver, volver);
}

/** Los hijos que entran en la cascada, en orden (en tren: por filas reales, como el script del export). */
function hijosEnOrden(nodo, el, tren) {
  const porId = new Map(nodo.children.map((h) => [h.id, h]));
  return (tren ? ordenTrenDom(el) : [...el.children]).map((e) => [e, porId.get(e.dataset.id)]).filter(([, h]) => h && !tieneEntradaPropia(h));
}

const VER = {
  suave(nodo, el, a) {
    entrar(el, { d: ({ lenta: 1.2, normal: 0.8, rapida: 0.5 }[a.velocidad] ?? 0.8) * 1000 });
  },
  cascada(nodo, el, a) {
    const d = ({ lenta: 1.1, normal: 0.7, rapida: 0.45 }[a.velocidad] ?? 0.7) * 1000;
    const paso = ({ poca: 0.08, media: 0.12, mucha: 0.2 }[a.separacion] ?? 0.12) * 1000;
    hijosEnOrden(nodo, el, false).forEach(([e], i) => entrar(e, { d, retraso: i * paso }));
  },
  lado(nodo, el, a) {
    const d = (VELOCIDADES[a.velocidad] ?? 1.2) * 1000;
    const desde = a.lado === 'right' ? 1 : -1;
    const opts = { d, curva: CURVA_DESLIZAR, fundido: FUNDIDO_DESLIZAR, parte: PARTE_DESLIZAR };
    const anims = [];
    if (a.que === 'caja') anims.push(entrar(el, { ...opts, desde }));
    else {
      const tren = a.lado === 'left' && nodo.animation?.stagger?.orden !== 'pagina';
      const paso = (nodo.animation?.stagger?.step ?? 0.12) * 1000;
      hijosEnOrden(nodo, el, tren).forEach(([e, h], i) => anims.push(entrar(e, { ...opts, retraso: i * paso, desde: esTextoSuelto(h) ? 0 : desde })));
    }
    if (anims.length) recortarMientras(el, anims);
  },
  texto(nodo, el, a) {
    // En el lienzo el texto no está partido en piezas: una máscara lo destapa en el mismo sentido (el texto no se mueve ni escala)
    const d = ({ lenta: 1.1, normal: 0.7, rapida: 0.45 }[a.velocidad] ?? 0.7) * 1000;
    const vertical = a.partir !== 'palabras';
    const prev = [el.style.maskImage, el.style.maskSize, el.style.maskRepeat];
    el.style.maskImage = `linear-gradient(${vertical ? 'to bottom' : 'to right'},#000 40%,transparent 60%)`;
    el.style.maskSize = vertical ? '100% 300%' : '300% 100%';
    el.style.maskRepeat = 'no-repeat';
    const an = el.animate([{ maskPosition: vertical ? '0 100%' : '100% 0' }, { maskPosition: '0 0' }], { duration: d * 2.5, easing: 'linear', fill: 'backwards' });
    const volver = () => { [el.style.maskImage, el.style.maskSize, el.style.maskRepeat] = prev; };
    an.finished.then(volver, volver);
  },
  boton: hoverVivo,
  tarjeta: hoverVivo,
};

/** Hover de verdad durante SEG_HOVER segundos: el CSS del export para este elemento, con la receta puesta (en una copia). */
function hoverVivo(nodo, el, a, r) {
  const copia = structuredClone(nodo);
  r.poner(copia, a);
  document.getElementById('receta-viva')?.remove();
  const st = document.createElement('style');
  st.id = 'receta-viva';
  st.textContent = cssNodo(copia, `.stage [data-id="${nodo.id}"]`, { scroll: true, viewMode: getState().viewMode });
  document.head.append(st);
  toast(t('receta.pasaRaton', { s: SEG_HOVER }), false, 3500);
  setTimeout(() => { if (st.isConnected) st.remove(); }, SEG_HOVER * 1000);
}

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
    const campo = e.target.dataset?.recetaCampo;
    const r = campo && receta(e.target.closest('[data-receta]')?.dataset.receta);
    if (!r) return;
    cambiar((n) => r.poner(n, { ...ajustesDe(n, r), [campo]: e.target.value }));
  });
}
