// PESTAÑAS (Etapa 8, layout animations, tanda 4d): botones arriba ("Precios / Funciones / Preguntas") y, al pulsar uno,
// cambia el contenido y la caja ajusta su alto suave.
// Cada hijo del contenedor que sea a su vez un contenedor con al menos dos cosas es una pestaña: su PRIMER hijo es el
// nombre del botón (un título o un texto; en el lienzo se edita ahí mismo) y el resto, su contenido.
// Datos en node.animation.pestanas = { effect: 'linea' | 'pildoras', vel }
//
// Con lo aprendido en el acordeón y el filtro (regla de m3nt41: el texto NUNCA se escala):
//   - el contenido nuevo aparece SOLO con fundido: ni se escala ni se mueve (texto suelto que sube hacía que Firefox
//     cambiara un pelín el suavizado de las letras al terminar; m3nt41 lo vio). La caja cambia de alto sin estirar nada;
//   - la rayita de la pestaña activa sí viaja y se estira: es una línea, sin texto;
//   - la página NACE con su forma final: la barra va en el HTML desde el principio y, con JavaScript, las pestañas que
//     empiezan ocultas ya salen ocultas en el primer pintado (@media (scripting:enabled)). Sin saltos al cargar;
//   - sin JavaScript no hay barra y se ve todo, una pestaña debajo de otra con su título;
//   - teclado y lectores: el patrón oficial (role=tablist/tab/tabpanel; flechas, Inicio y Fin);
//   - en el teléfono, si los botones no caben, la barra se desliza de lado.
// En el lienzo se ven todas una debajo de otra (para editarlas) con la barra quieta encima.

import { t } from '../i18n/index.js';
import { usaMarquesina } from '../core/marquesina.js';
import { usaCarrusel } from './carrusel.js';
import { usaMazo } from './mazo.js';
import { usaFiltro } from './filtro.js';
import { usaAcordeon } from './acordeon.js';

const ESTILOS = [['linea', t('pestanas.linea')], ['pildoras', t('pestanas.pildoras')]];
const VELOCIDADES = [['rapido', t('filtro.rapido')], ['medio', t('arrastre.medio')], ['lento', t('filtro.lento')]];
const de = (v, lista, def) => (lista.some(([k]) => k === v) ? v : def);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const choca = (node) => Boolean(usaMarquesina(node) || usaCarrusel(node) || usaMazo(node) || usaFiltro(node) || usaAcordeon(node) || node?.styles?.base?.apilar === 'si');
export const usaPestanas = (node) => node?.type === 'container' && Boolean(node.animation?.pestanas?.effect) && !choca(node);
export const paginaUsaPestanas = (page) => { let u = false; (function rec(n) { if (usaPestanas(n)) u = true; n.children.forEach(rec); })(page); return u; };
/** Una pestaña = contenedor con nombre (título, texto o caja con texto) y al menos una cosa de contenido. */
export const esPanel = (h) => h.type === 'container' && h.children.length >= 2 && ['heading', 'text', 'container'].includes(h.children[0].type);
const paneles = (node) => node.children.filter(esPanel);

/** Texto del botón: el del primer hijo (si es una caja, el primer título o texto que lleve dentro). */
export function nombrePestana(panel, i) {
  const buscar = (n) => (['heading', 'text', 'button'].includes(n.type) ? String(n.content?.text ?? '').trim() : n.children.map(buscar).find(Boolean) ?? '');
  return buscar(panel.children[0]).replace(/\s+/g, ' ') || `${t('pestanas.titulo')} ${i + 1}`;
}

/** Atributo de la caja en el export (solo valores de las listas). */
export function atributoPestanas(node) {
  if (!usaPestanas(node)) return '';
  const a = node.animation.pestanas;
  return ` data-tb="${[de(a.effect, ESTILOS, 'linea'), de(a.vel, VELOCIDADES, 'medio')].join('|')}"`;
}
/** Atributo de una pestaña: la primera lleva data-tp="a" (la que se ve al cargar; lo usan el CSS y el script). */
export function atributoPanel(node, padre) {
  if (!usaPestanas(padre) || !esPanel(node)) return '';
  return paneles(padre)[0] === node ? ' data-tp="a"' : ' data-tp';
}

/** La barra de botones (UN solo generador para el lienzo y el export). En el export el script le pone roles y teclado. */
export function barraPestanas(node, { lienzo = false } = {}) {
  const pild = de(node.animation.pestanas.effect, ESTILOS, 'linea') === 'pildoras';
  const tag = lienzo ? 'span' : 'button';
  const botones = paneles(node).map((p, i) => `<${tag}${lienzo ? '' : ' type="button"'} class="tb-o${i ? '' : ' on'}">${esc(nombrePestana(p, i))}</${tag}>`).join('');
  return `<div class="tb-b${pild ? ' pi' : ''}"${lienzo ? ' aria-hidden="true"' : ''}>${botones}</div>`;
}

/** CSS común (una vez por página; la parte de la barra la usa también el lienzo). Colores con currentColor: claro y oscuro. */
export const CSS_PESTANAS = [
  '.tb-b{display:flex;gap:4px;max-width:100%;overflow-x:auto;scrollbar-width:none;flex:none}.tb-b::-webkit-scrollbar{display:none}',
  // la línea de abajo es un fondo de 1 px: con box-shadow inset, Firefox la pintaba también ARRIBA (la barra tiene scroll lateral)
  '.tb-b:not(.pi){background:linear-gradient(color-mix(in srgb,currentColor 18%,transparent),color-mix(in srgb,currentColor 18%,transparent)) left bottom/100% 1px no-repeat}',
  '.tb-o{all:unset;box-sizing:border-box;position:relative;padding:10px 16px;cursor:pointer;white-space:nowrap;font:inherit;color:inherit;opacity:.6;transition:opacity .2s,background-color .2s,border-color .2s}',
  '.tb-o:hover,.tb-o.on{opacity:1}',
  '.tb-o:focus-visible{outline:3px solid currentColor;outline-offset:-3px;border-radius:8px}',
  '.tb-b:not(.pi) .tb-o.on::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:currentColor;transform-origin:0 0}',
  '.tb-b.pi{gap:8px}.tb-b.pi .tb-o{border-radius:999px;border:2px solid color-mix(in srgb,currentColor 25%,transparent)}',
  '.tb-b.pi .tb-o.on{border-color:currentColor;background:color-mix(in srgb,currentColor 14%,transparent)}',
].join('\n');
/** Lo que solo vale en el export: sin JS no hay barra; con JS, el primer pintado ya es el final. */
export const CSS_PESTANAS_EXPORT = [
  '@media (scripting:none){.tb-b{display:none}}',
  '@media (scripting:enabled){[data-tb]:not(.tb-js)>[data-tp]:not([data-tp=a]){display:none!important}[data-tb]>[data-tp]>:first-child{display:none!important}}',
  '.tb-x{display:none!important}',
  '[data-tb] [role=tabpanel]:focus-visible{outline:3px solid currentColor;outline-offset:4px}',
  '@media (prefers-reduced-motion:reduce){.tb-o{transition:none}}',
].join('\n');

export default {
  id: 'pestanas',
  titulo: t('pestanas.titulo'),
  principal: 'effect',
  defaults: { effect: 'linea', vel: 'medio' },
  campos: [
    { key: 'effect', label: t('pestanas.estilo'), kind: 'select', options: [['', t('anim.ninguno')], ...ESTILOS] },
    { kind: 'nota', cuando: (g, e, nodo) => choca(nodo), texto: t('pestanas.choca') },
    { kind: 'nota', cuando: (g, e, nodo) => usaPestanas(nodo) && paneles(nodo).length < 2, texto: t('pestanas.pocas') },
    { key: 'vel', label: t('filtro.vel'), kind: 'select', options: VELOCIDADES },
  ],
};

// Esta función se copia (toString) al .html exportado: NO puede usar nada de fuera.
export function pestanas() {
  const MS = { rapido: 200, medio: 300, lento: 450 };
  const CURVA = 'cubic-bezier(.22,1,.36,1)';
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  let n = 0;
  const abrirPanel = new Map();
  document.querySelectorAll('[data-tb]').forEach((caja) => {
    const [estilo, vel] = caja.dataset.tb.split('|');
    const ms = MS[vel] || 300;
    const barra = caja.querySelector(':scope>.tb-b');
    const botones = barra ? [...barra.querySelectorAll('.tb-o')] : [];
    const paneles = [...caja.querySelectorAll(':scope>[data-tp]')];
    if (!botones.length || botones.length !== paneles.length) return;
    // roles y enlaces entre botón y pestaña (no cambian nada de cómo se ve)
    barra.setAttribute('role', 'tablist');
    botones.forEach((b, i) => {
      const id = 'tb' + (++n), p = paneles[i];
      b.id = id; b.setAttribute('role', 'tab');
      if (!p.id) p.id = id + 'p';
      b.setAttribute('aria-controls', p.id);
      p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', id); p.tabIndex = 0;
    });
    let act = Math.max(0, paneles.findIndex((p) => p.dataset.tp === 'a'));
    const pon = (i, anima) => {
      const h0 = caja.getBoundingClientRect().height, r0 = botones[act].getBoundingClientRect();
      if (caja.tbAn) { caja.tbAn.cancel(); caja.tbAn = null; }
      (caja.tbRs || []).forEach((a) => a.cancel()); caja.tbRs = null;
      paneles.forEach((p, k) => p.classList.toggle('tb-x', k !== i));
      botones.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
      act = i;
      if (!anima || quieto.matches) { if (caja.tbOv) { caja.style.cssText = caja.tbOv[0]; caja.tbOv = null; } return; }
      const h1 = caja.getBoundingClientRect().height;
      // la caja cambia de alto (recortando, y sin que una cuadrícula estire sus filas mientras tanto)
      if (Math.abs(h1 - h0) > 1) {
        if (!caja.tbOv) caja.tbOv = [caja.style.cssText];
        caja.style.overflow = 'clip'; caja.style.alignContent = 'start';
        caja.tbAn = caja.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: ms, easing: CURVA });
        caja.tbAn.onfinish = () => { caja.tbAn = null; if (caja.tbOv) { caja.style.cssText = caja.tbOv[0]; caja.tbOv = null; } };
      }
      // el contenido nuevo aparece con un fundido: ni se escala ni se mueve
      const p = paneles[i], oFin = +getComputedStyle(p).opacity;
      caja.tbRs = [p.animate([{ opacity: 0 }, { opacity: oFin }],
        { duration: ms, delay: ms * 0.1, easing: 'ease-out', fill: 'backwards' })];
      // la rayita viaja desde el botón de antes (es una línea: estirarla no afecta a ningún texto)
      if (estilo === 'linea') {
        const r1 = botones[i].getBoundingClientRect();
        caja.tbRs.push(botones[i].animate([{ translate: r0.left - r1.left + 'px 0px', scale: r0.width / r1.width + ' 1' }, { translate: '0px 0px', scale: '1 1' }],
          { duration: ms, easing: CURVA, pseudoElement: '::after' }));
      }
    };
    // con teclado el foco va al botón nuevo; con un clic ya lo tiene (forzarlo mostraba el marco de teclado tras un clic de ratón)
    const ir = (i, teclado) => { if (i !== act) pon(i, true); if (teclado) botones[i].focus(); botones[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
    botones.forEach((b, i) => b.addEventListener('click', () => ir(i, false)));
    barra.addEventListener('keydown', (e) => {
      const k = { ArrowRight: act + 1, ArrowLeft: act - 1, Home: 0, End: botones.length - 1 }[e.key];
      if (k == null) return;
      e.preventDefault();
      ir((k + botones.length) % botones.length, true);
    });
    paneles.forEach((panel, i) => abrirPanel.set(panel, (anima) => {
      if (i !== act) pon(i, anima);
      return caja.tbAn;
    }));
    pon(act, false);
    caja.classList.add('tb-js'); // el script toma el relevo del CSS de primer pintado, sin que nada se mueva
  });

  // Tanto el hash del export como el puente de Vista previa abren los paneles
  // de fuera hacia dentro. El destino aún puede quedar recortado durante el cambio de alto.
  let solicitud = 0;
  const abrirAncla = (el, anima) => {
    const actual = ++solicitud;
    const paneles = [];
    for (let p = el; p; p = p.parentElement) if (abrirPanel.has(p)) paneles.unshift(p);
    if (!paneles.length) return false;
    const animaciones = paneles.map((p) => abrirPanel.get(p)(anima)).filter(Boolean);
    const desplazar = () => {
      if (actual === solicitud && el.isConnected && paneles.every((p) => !p.classList.contains('tb-x'))) el.scrollIntoView();
    };
    // finished rechaza al cancelar la animación: no desplazamos hacia un panel abandonado.
    // Esperar otro frame deja que onfinish quite el recorte, también en paneles anidados.
    if (animaciones.length) Promise.all(animaciones.map((a) => a.finished)).then(() => requestAnimationFrame(desplazar), () => {});
    else desplazar();
    return true;
  };
  const abrirHash = (anima) => {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch {}
    abrirAncla(id ? document.getElementById(id) : null, anima);
  };
  abrirHash(false);
  addEventListener('hashchange', () => abrirHash(true));
  // Volver a pulsar el mismo hash no dispara hashchange.
  addEventListener('click', (e) => {
    const a = e.target?.closest?.('a[href^="#"]');
    if (a && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey &&
        a.getAttribute('href') === location.hash) abrirHash(true);
  });
  addEventListener('tb-anchor', (e) => { if (abrirAncla(e.detail, true)) e.preventDefault(); });
}

/** Texto del <script> del export (solo viaja si hay alguna caja con pestañas). */
export const SCRIPT_PESTANAS = `(${pestanas.toString()})();`;
