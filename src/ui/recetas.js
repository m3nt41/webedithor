// TARJETAS DE RECETAS en la pestaña Animación (modo Esencial). Hoy, una: "Entra desde el lado".
// La tarjeta enseña qué hace (miniatura), lo deja ver en el propio lienzo (▶ Verlo aquí, sin guardar nada) y lo pone con un clic.
// Puesta, debajo salen solo los ajustes sencillos: lado, velocidad y (si se puede elegir) qué entra.
// La lógica (qué grupos escribe) está en animations/recetas.js. Leer nunca escribe: una duración a mano se marca "Otro".

import { t } from '../i18n/index.js';
import { getState, mutate } from '../core/store.js';
import { findNode } from '../core/tree.js';
import { VELOCIDADES, admiteLado, puedeSola, puedeCascada, quePorDefecto, leerLado, ponerLado, quitarLado } from '../animations/recetas.js';
import { esTextoSuelto, PARTE_DESLIZAR, FUNDIDO_DESLIZAR } from '../animations/base.js';
import { ordenTrenDom } from '../animations/tren.js';
import { tieneEntradaPropia } from '../animations/stagger.js';

const CURVA_DESLIZAR = 'cubic-bezier(.25,.8,.25,1)'; // la de "deslizar" en base.js (CURVAS)

const opcion = (val, txt, actual) => `<option value="${val}"${val === actual ? ' selected' : ''}>${txt}</option>`;

/** HTML de la sección de recetas para `nodo` ('' si no se le ofrece ninguna). */
export function htmlRecetas(nodo) {
  if (!admiteLado(nodo)) return '';
  const r = leerLado(nodo);
  let campos = '';
  if (r) {
    campos += `<div class="campo"><label>${t('receta.lado')}</label><select data-receta-campo="lado">${opcion('left', t('receta.desdeIzquierda'), r.lado)}${opcion('right', t('receta.desdeDerecha'), r.lado)}</select></div>`;
    campos += `<div class="campo"><label>${t('receta.velocidad')}</label><select data-receta-campo="velocidad">`
      + (r.velocidad ? '' : opcion('', t('receta.otra'), '')) // duración a mano: se ve "Otra" y no se toca hasta que se elija
      + Object.keys(VELOCIDADES).map((v) => opcion(v, t(`receta.vel_${v}`), r.velocidad)).join('') + '</select></div>';
    if (puedeSola(nodo) && puedeCascada(nodo)) {
      campos += `<div class="campo"><label>${t('receta.entra')}</label><select data-receta-campo="que">${opcion('caja', t('receta.entraCaja'), r.que)}${opcion('tarjetas', t('receta.entraTarjetas'), r.que)}</select></div>`;
    }
  }
  const botones = `<button type="button" data-receta-ver>${t('receta.verAqui')}</button>`
    + (r ? `<button type="button" data-receta-quitar>${t('receta.quitar')}</button>` : `<button type="button" class="primario" data-receta-poner>${t('receta.poner')}</button>`);
  return `<h4 class="cat">${t('receta.titulo')}</h4><section class="receta${r ? ' on' : ''}" data-grupo="receta-lado" data-kw="${t('receta.kw')}">
<div class="receta-cab"><div class="receta-mini" aria-hidden="true"><i></i><i></i><i></i></div>
<div><h3>${t('receta.lado.titulo')}</h3><p class="anim-que">${t('receta.lado.que')}</p></div></div>
${campos ? `<div class="anim-cuerpo">${campos}</div>` : ''}<div class="receta-botones">${botones}</div></section>`;
}

/** Lo que pondría la receta ahora: lo elegido si ya está puesta; si no, lo de por defecto. */
const elegido = (nodo) => leerLado(nodo) ?? { que: quePorDefecto(nodo), lado: 'left', velocidad: 'normal' };

/** ▶ Verlo aquí: anima UNA vez el elemento en el lienzo (el lienzo sigue quieto: nada se guarda ni se queda puesto). */
function verAqui(nodo, host) {
  const stage = document.querySelector('.stage');
  const el = stage?.querySelector(`[data-id="${nodo.id}"]`);
  if (!el) return;
  const { que, lado, velocidad } = elegido(nodo);
  const d = (VELOCIDADES[velocidad] ?? nodo.animation?.[que === 'caja' ? 'appear' : 'stagger']?.duration ?? 1.2) * 1000;
  const signo = lado === 'left' ? -1 : 1;
  const mover = (e, retraso, soloFundido) => {
    if (!soloFundido) e.animate([{ translate: `${signo * 100}% 0` }, { translate: '0 0' }], { duration: d * PARTE_DESLIZAR, delay: retraso, easing: CURVA_DESLIZAR, fill: 'backwards' });
    return e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d, delay: retraso, easing: FUNDIDO_DESLIZAR, fill: 'backwards' });
  };
  // mientras entra desde fuera, la sección recorta en horizontal (como en el export) para que no salga barra de scroll
  const sec = el.closest('[data-type="section"]') ?? el;
  const antes = sec.style.overflowX;
  sec.style.overflowX = 'clip';
  let ultima;
  if (que === 'caja') ultima = mover(el, 0, false);
  else {
    // el mismo orden que el export: filas reales del lienzo (ordenTrenDom, la misma función que viaja en el script)
    const tren = lado === 'left' && nodo.animation?.stagger?.orden !== 'pagina';
    const paso = (nodo.animation?.stagger?.step ?? 0.12) * 1000;
    const porId = new Map(nodo.children.map((h) => [h.id, h]));
    const orden = tren ? ordenTrenDom(el) : [...el.children];
    let i = 0;
    orden.forEach((e) => {
      const h = porId.get(e.dataset.id);
      if (!h || tieneEntradaPropia(h)) return; // su animación manda (como en el export)
      const a = mover(e, i++ * paso, esTextoSuelto(h));
      if (!ultima || a.effect.getComputedTiming().endTime > ultima.effect.getComputedTiming().endTime) ultima = a;
    });
  }
  // la miniatura de la tarjeta se mueve a la vez
  const mini = host.querySelector('.receta-mini');
  if (mini) { mini.classList.remove('play'); void mini.offsetWidth; mini.classList.add('play'); }
  ultima?.finished.then(() => { sec.style.overflowX = antes; }, () => { sec.style.overflowX = antes; });
}

/** Clics y cambios de la tarjeta. `idActual()` = el nodo del panel; `forzarDibujo()` = reconstruir el panel tras el cambio. */
export function initRecetas(host, { idActual, forzarDibujo }) {
  const nodoActual = () => { const id = idActual(); return id ? findNode(getState().page, id) : null; };
  const poner = (cambios) => {
    const id = idActual();
    const nodo = nodoActual();
    if (!nodo) return;
    const opts = { ...elegido(nodo), ...cambios };
    forzarDibujo();
    mutate((page) => { const n = findNode(page, id); if (n) ponerLado(n, opts); });
  };
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-receta-ver],[data-receta-poner],[data-receta-quitar]');
    if (!b) return;
    const nodo = nodoActual();
    if (!nodo) return;
    if (b.dataset.recetaVer !== undefined) return verAqui(nodo, host);
    if (b.dataset.recetaPoner !== undefined) return poner({});
    forzarDibujo();
    const id = nodo.id;
    mutate((page) => { const n = findNode(page, id); if (n) quitarLado(n); });
  });
  host.addEventListener('change', (e) => {
    const campo = e.target.dataset?.recetaCampo;
    if (!campo) return;
    e.stopPropagation(); // no es un campo de estilo ni de animación del inspector
    poner({ [campo]: e.target.value });
  });
}
