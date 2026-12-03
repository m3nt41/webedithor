// ACORDEÓN / FAQ (Etapa 8, layout animations, tanda 4b): cada cosa de dentro del contenedor que sea a su vez un contenedor
// es un ítem: su PRIMER hijo es la pregunta (siempre visible) y el resto, la respuesta (se abre y se cierra con un clic).
// Datos en node.animation.acordeon = { effect: 'una' | 'varias', primera: 'si' | 'no', icono: 'flecha' | 'mas' | 'nada', vel }
//
// Sin JS se ve todo abierto (no se pierde nada). El script (propio, solo si se usa) mete en cada pregunta un <button
// aria-expanded> con su contenido (el patrón WAI-ARIA del acordeón: el título sigue siendo título) y anima el ALTO del ítem:
// lo de debajo baja o sube solo, sin escalar nada (el texto no se deforma). Se puede interrumpir a medias.
// En el lienzo todo se ve abierto, para editarlo.

import { t } from '../i18n/index.js';
import { usaMarquesina } from '../core/marquesina.js';
import { usaCarrusel } from './carrusel.js';
import { usaMazo } from './mazo.js';
import { usaFiltro } from './filtro.js';

const MODOS = [['una', t('acordeon.una')], ['varias', t('acordeon.varias')]];
const PRIMERA = [['si', t('acordeon.primeraSi')], ['no', t('acordeon.primeraNo')]];
const ICONOS = [['flecha', t('acordeon.flecha')], ['mas', t('acordeon.mas')], ['nada', t('acordeon.nada')]];
const VELOCIDADES = [['rapido', t('filtro.rapido')], ['medio', t('arrastre.medio')], ['lento', t('filtro.lento')]];
const de = (v, lista, def) => (lista.some(([k]) => k === v) ? v : def);

/** ¿Choca con otra cosa que ya coloca a sus hijos? */
const choca = (node) => Boolean(usaMarquesina(node) || usaCarrusel(node) || usaMazo(node) || usaFiltro(node) || node?.styles?.base?.apilar === 'si');
export const usaAcordeon = (node) => node?.type === 'container' && Boolean(node.animation?.acordeon?.effect) && !choca(node);
export const paginaUsaAcordeon = (page) => { let u = false; (function rec(n) { if (usaAcordeon(n)) u = true; n.children.forEach(rec); })(page); return u; };
/** Un ítem = contenedor con pregunta (título, texto o caja: no imagen, icono ni botón) y al menos una cosa de respuesta. */
export const esItem = (h) => h.type === 'container' && h.children.length >= 2 && ['heading', 'text', 'container'].includes(h.children[0].type);

/** Atributo de un hijo que es ítem (el script solo toca esos). El que empieza abierto lleva data-ai="a": el CSS de abajo
 *  oculta desde el primer pintado las respuestas de los demás, así la página NACE con su alto final. */
export function atributoItemAcordeon(node, padre) {
  if (!usaAcordeon(padre) || !esItem(node)) return '';
  const abierto = de(padre.animation.acordeon.primera, PRIMERA, 'si') === 'si' && padre.children.find(esItem) === node;
  return abierto ? ' data-ai="a"' : ' data-ai';
}

/** Atributo de la caja en el export (solo valores de las listas). */
export function atributoAcordeon(node) {
  if (!usaAcordeon(node)) return '';
  const a = node.animation.acordeon;
  return ` data-ac="${[de(a.effect, MODOS, 'una'), de(a.primera, PRIMERA, 'si'), de(a.icono, ICONOS, 'flecha'), de(a.vel, VELOCIDADES, 'medio')].join('|')}"`;
}

/** CSS común (una vez por página). El botón hereda la letra y el color de la pregunta. */
export const CSS_ACORDEON = [
  '.ac-b{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:16px;width:100%;cursor:pointer;font:inherit;color:inherit;text-align:inherit;-webkit-tap-highlight-color:transparent}',
  '.ac-b:focus-visible{outline:3px solid currentColor;outline-offset:4px;border-radius:4px}',
  '.ac-t{flex:1;min-width:0}',
  '.ac-i{flex:none;width:1.1em;height:1.1em;opacity:.75;transition:rotate .3s cubic-bezier(.22,1,.36,1)}',
  '.ac-i path{transition:scale .3s cubic-bezier(.22,1,.36,1);transform-origin:center;transform-box:fill-box}',
  '.ac-b[aria-expanded=true] .ac-i.fl{rotate:180deg}',
  '.ac-b[aria-expanded=true] .ac-i .v{scale:1 0}',
  '.ac-x{display:none!important}',
  // Antes de que corra el script, las respuestas que van a empezar cerradas ya no se ven (solo si hay JavaScript; sin JS
  // se ve todo). Si no, la página cargaba con todo abierto y encogía al correr el script: Firefox, al volver a tu sitio
  // tras un F5, se descolocaba (y el clic siguiente pegaba un tirón), y es un salto de diseño (CLS) que Google penaliza.
  '@media (scripting:enabled){[data-ac]:not(.ac-js)>[data-ai]:not([data-ai=a])>:not(:first-child){display:none!important}}',
  '@media (prefers-reduced-motion:reduce){.ac-i,.ac-i path{transition:none}}',
].join('\n');

export default {
  id: 'acordeon',
  titulo: t('acordeon.titulo'),
  principal: 'effect',
  defaults: { effect: 'una', primera: 'si', icono: 'flecha', vel: 'medio' },
  campos: [
    { key: 'effect', label: t('acordeon.modo'), kind: 'select', options: [['', t('anim.ninguno')], ...MODOS] },
    { kind: 'nota', cuando: (g, e, nodo) => choca(nodo), texto: t('acordeon.choca') },
    { kind: 'nota', cuando: (g, e, nodo) => usaAcordeon(nodo) && !nodo.children.some(esItem), texto: t('acordeon.sinItems') },
    { key: 'primera', label: t('acordeon.primera'), kind: 'select', options: PRIMERA },
    { key: 'icono', label: t('acordeon.icono'), kind: 'select', options: ICONOS },
    { key: 'vel', label: t('filtro.vel'), kind: 'select', options: VELOCIDADES },
  ],
};

// Esta función se copia (toString) al .html exportado: NO puede usar nada de fuera.
export function acordeon() {
  const MS = { rapido: 220, medio: 320, lento: 480 };
  const CURVA = 'cubic-bezier(.22,1,.36,1)';
  const SVG = {
    flecha: '<svg class="ac-i fl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    mas: '<svg class="ac-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path class="v" d="M12 5v14"/></svg>',
  };
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  let n = 0;
  document.querySelectorAll('[data-ac]').forEach((caja) => {
    const [modo, , icono, vel] = caja.dataset.ac.split('|'); // el 2.º (la primera abierta) va en data-ai="a"
    const ms = MS[vel] || 320;
    const items = [...caja.querySelectorAll(':scope>[data-ai]')];
    items.forEach((it, i) => {
      const preg = it.children[0], resto = [...it.children].slice(1);
      // El botón se lleva el contenido de la pregunta; si la pregunta era una caja, el botón copia cómo colocaba lo suyo
      const b = document.createElement('button'), txt = document.createElement('span');
      b.type = 'button'; b.className = 'ac-b'; txt.className = 'ac-t';
      if (preg.children.length && !/^H\d|^P$|^A$|^SPAN$/.test(preg.tagName)) {
        const cs = getComputedStyle(preg);
        ['display', 'flexDirection', 'flexWrap', 'alignItems', 'justifyContent', 'gap', 'gridTemplateColumns'].forEach((k) => { txt.style[k] = cs[k]; });
      } else txt.style.display = 'block';
      txt.append(...preg.childNodes);
      b.append(txt);
      if (SVG[icono]) b.insertAdjacentHTML('beforeend', SVG[icono]);
      preg.append(b);
      const id = 'ac' + (++n);
      resto[0].id = resto[0].id || id;
      b.setAttribute('aria-controls', resto[0].id);
      it.acPon = (abrir, anima) => {
        if (it.acAbierto === abrir) return;
        it.acAbierto = abrir;
        b.setAttribute('aria-expanded', abrir);
        const h0 = it.getBoundingClientRect().height;
        // opacidad que se ve AHORA (a medio fundido incluido): el fundido nuevo sale de ahí, sin saltos
        const oAhora = resto.map((e) => (e.classList.contains('ac-x') ? 0 : +getComputedStyle(e).opacity));
        if (it.acAn) { it.acAn.cancel(); it.acAn = null; }
        (it.acRs || []).forEach((a) => a.cancel()); it.acRs = null;
        resto.forEach((e) => e.classList.toggle('ac-x', !abrir));
        if (!anima || quieto.matches) { if (it.acOv != null) { it.style.overflow = it.acOv; it.acOv = null; } return; }
        const h1 = it.getBoundingClientRect().height;
        if (!abrir) resto.forEach((e) => e.classList.remove('ac-x')); // se siguen viendo mientras se cierra
        if (it.acOv == null) it.acOv = it.style.overflow;
        it.style.overflow = 'clip';
        it.acAn = it.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: ms, easing: CURVA });
        // Al abrir, la respuesta se funde (sin moverse: m3nt41 eligió la B en docs/comparar-acordeon.html) hasta SU opacidad,
        // no hasta 1: un texto con opacidad 0,8 llegaba a 1 y luego saltaba a 0,8. Al cerrar se funde antes de que el alto la recorte.
        const oFin = resto.map((e) => +getComputedStyle(e).opacity);
        it.acRs = resto.map((e, i) => e.animate([{ opacity: oAhora[i] }, { opacity: abrir ? oFin[i] : 0 }], abrir
          ? { duration: ms, delay: oAhora[i] > 0 ? 0 : ms * 0.15, easing: 'ease-out', fill: 'backwards' }
          : { duration: ms * 0.6, easing: 'ease-out', fill: 'forwards' }));
        it.acAn.onfinish = () => {
          it.acAn = null;
          it.style.overflow = it.acOv; it.acOv = null;
          // al abrir, el fundido acaba solo (dura un poco más que el alto; cortarlo aquí hacía parpadear el texto)
          if (!it.acAbierto) { resto.forEach((e) => e.classList.add('ac-x')); (it.acRs || []).forEach((a) => a.cancel()); it.acRs = null; }
        };
      };
      b.addEventListener('click', () => {
        const abrir = !it.acAbierto;
        if (abrir && modo === 'una') items.forEach((o) => { if (o !== it) o.acPon(false, true); });
        it.acPon(abrir, true);
      });
      it.acPon(it.dataset.ai === 'a', false); // el que empieza abierto lo marca el export (el mismo dato que usa el CSS)
    });
    caja.classList.add('ac-js'); // el script toma el relevo del CSS de primer pintado, sin que nada se mueva
  });
}

/** Texto del <script> del export (solo viaja si hay algún acordeón). */
export const SCRIPT_ACORDEON = `(${acordeon.toString()})();`;
