// Una tarjeta o fotografía por hijo directo. La cuadrícula no cambia de columnas.
import { t } from '../i18n/index.js';
import { usaMarquesina } from '../core/marquesina.js';
import { usaCarrusel } from './carrusel.js';
import { usaMazo } from './mazo.js';
import { usaAcordeon } from './acordeon.js';
import { usaPestanas } from './pestanas.js';
import { usaHistoria } from './historia.js';

const choca = n => usaMarquesina(n) || usaCarrusel(n) || usaMazo(n) || usaAcordeon(n) ||
  usaPestanas(n) || usaHistoria(n) || n.styles.base.apilar === 'si';
const tarjeta = n => ['container', 'image'].includes(n.type);
const activa = n => n?.type === 'container' && ['normal', 'ancha'].includes(n.animation?.agrandar?.effect) && !choca(n);
export function paginaUsaAgrandar(n) {
  return (activa(n) && n.children.some(tarjeta)) || n.children.some(paginaUsaAgrandar);
}
export function atributoAgrandar(n, padre) {
  if (!tarjeta(n) || !activa(padre)) return '';
  const { effect, vel } = padre.animation.agrandar;
  return ' data-ag="' + (effect === 'ancha' ? 960 : 640) + '|' + (vel === 'rapido' ? 180 : vel === 'lento' ? 500 : 300) + '"';
}

export default {
  id: 'agrandar', titulo: t('agrandar.titulo'), principal: 'effect',
  defaults: { effect: 'normal', vel: 'medio' },
  campos: [
    { key: 'effect', label: t('agrandar.ancho'), kind: 'select', options: [
      ['', t('anim.ninguno')], ['normal', t('agrandar.normal')], ['ancha', t('agrandar.ancha')]] },
    { kind: 'nota', cuando: (g, e, n) => choca(n) || !n.children.some(tarjeta), texto: t('agrandar.aviso') },
    { key: 'vel', label: t('filtro.vel'), kind: 'select', options: [
      ['rapido', t('filtro.rapido')], ['medio', t('arrastre.medio')], ['lento', t('filtro.lento')]] },
  ],
};

export const CSS_AGRANDAR = [
  '.ag-lista{cursor:zoom-in}.ag-lista:focus-visible{outline:3px solid currentColor;outline-offset:3px}',
  'html:has(dialog.ag[open]){overflow:hidden}',
  'dialog.ag{position:fixed;inset:0;margin:auto;padding:0;border:0;background:transparent;max-width:94vw;max-height:92vh;max-height:92dvh;overscroll-behavior:contain}',
  'dialog.ag::backdrop{background:rgba(10,12,18,.74)}',
  '@keyframes ag-entrada{from{opacity:0}to{opacity:1}}',
  '@media(prefers-reduced-motion:no-preference){dialog.ag[open]::backdrop{animation:ag-entrada var(--ag-entrada,420ms) ease-in-out}}',
  'dialog.ag>button{display:block;position:sticky;top:0;z-index:1;margin:0 0 8px auto;width:44px;height:44px;border:0;border-radius:50%;font:28px/1 system-ui;background:white;color:#171717;cursor:pointer}',
  'dialog.ag>button:focus-visible{outline:3px solid #2864ee;outline-offset:-4px}',
  'dialog.ag>[data-ag]{width:100%!important;max-width:none!important;height:auto!important;max-height:none!important;margin:0!important;transform:none!important;animation:none!important;cursor:zoom-out}',
  'dialog.ag.ag-fondo>[data-ag]{background-color:var(--ag-fondo)}',
  'dialog.ag>img{object-fit:contain!important;max-height:calc(92dvh - 52px)!important;aspect-ratio:auto!important}',
].join('\n');

// El diálogo recibe el original con sus eventos. La miniatura queda inerte en su lugar.
function agrandar() {
  if (!window.HTMLDialogElement?.prototype.showModal) return;
  const en = document.documentElement.lang.startsWith('en');
  const controles = 'a,button,input,select,textarea,label,[contenteditable],[data-dg],[role="button"]';
  for (const el of document.querySelectorAll('[data-ag]:not(.ag-lista)')) {
    const [ancho, ms] = el.dataset.ag.split('|').map(Number);
    const nombre = el.alt || el.querySelector('h1,h2,h3,h4,h5,h6')?.textContent ||
      el.textContent.trim().slice(0, 80) || el.querySelector('img')?.alt || (en ? 'Card' : 'Tarjeta');
    function preparar() {
      el.classList.add('ag-lista');
      el.tabIndex = 0;
      el.setAttribute('role', el.querySelector(controles) ? 'group' : 'button');
      el.setAttribute('aria-haspopup', 'dialog');
      el.setAttribute('aria-label', (en ? 'Expand: ' : 'Ampliar: ') + nombre);
    }
    preparar();
    function abrir() {
      if (el.closest('dialog.ag')) return;
      const raiz = document.documentElement;
      const gutter = raiz.style.scrollbarGutter;
      const dialogo = document.createElement('dialog');
      dialogo.className = 'ag';
      dialogo.setAttribute('data-lenis-prevent', '');
      dialogo.setAttribute('aria-label', nombre);
      dialogo.style.width = ancho + 'px';
      const cerrar = document.createElement('button');
      cerrar.type = 'button';
      cerrar.textContent = '×';
      cerrar.setAttribute('aria-label', en ? 'Close' : 'Cerrar');
      // La miniatura evita el destello de un hueco vacío al empezar el fundido.
      const miniatura = el.cloneNode(true);
      miniatura.inert = true;
      miniatura.setAttribute('aria-hidden', 'true');
      for (const n of [miniatura, ...miniatura.querySelectorAll('[id],[name],[data-ag]')]) {
        n.removeAttribute('id');
        n.removeAttribute('name');
        n.removeAttribute('data-ag');
      }
      const estilo = getComputedStyle(el);
      // Si la tarjeta era transparente, conservar el fondo sobre el que se leía.
      if (el.tagName !== 'IMG' && estilo.backgroundColor === 'rgba(0, 0, 0, 0)') {
        let fondo = el.parentElement;
        while (fondo && getComputedStyle(fondo).backgroundColor === 'rgba(0, 0, 0, 0)') fondo = fondo.parentElement;
        dialogo.classList.add('ag-fondo');
        dialogo.style.setProperty('--ag-fondo', fondo ? getComputedStyle(fondo).backgroundColor : 'white');
      }
      dialogo.style.font = estilo.font;
      dialogo.style.color = estilo.color;
      dialogo.style.textAlign = estilo.textAlign;
      el.replaceWith(miniatura);
      dialogo.append(cerrar, el);
      document.body.append(dialogo);
      el.tabIndex = -1;
      // Dentro del diálogo se puede leer el contenido completo, incluidos títulos y enlaces.
      el.removeAttribute('role');
      el.removeAttribute('aria-label');
      el.removeAttribute('aria-haspopup');
      dialogo.addEventListener('close', () => {
        raiz.style.scrollbarGutter = gutter;
        miniatura.replaceWith(el);
        preparar();
        dialogo.remove();
        el.focus({ preventScroll: true });
      });
      // Escape pertenece al diálogo antes que al atajo global de Vista previa.
      dialogo.addEventListener('keydown', e => {
        if (e.key === 'Escape') e.stopPropagation();
      });
      dialogo.addEventListener('click', e => {
        if (e.target === dialogo || e.target === cerrar) dialogo.close();
        else if (e.target.closest('a[href^="#"]')) dialogo.close();
      });
      if (innerWidth > raiz.clientWidth) raiz.style.scrollbarGutter = 'stable';
      const entrada = ms * 1.4;
      dialogo.style.setProperty('--ag-entrada', entrada + 'ms');
      dialogo.showModal();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        dialogo.animate({ opacity: [0, 1] }, { duration: entrada, easing: 'cubic-bezier(.3,0,.25,1)' });
        dialogo.animate({ clipPath: ['inset(6% 12% round 20px)', 'inset(0 round 0px)'] },
          { duration: ms, easing: 'ease-out' });
      }
    }
    el.addEventListener('click', e => {
      const control = e.target.closest(controles);
      if (e.target.closest('[data-ag]') !== el || (control && control !== el && el.contains(control))) return;
      if (window.getSelection()?.isCollapsed === false) return;
      const abierto = el.parentElement;
      if (abierto.matches('dialog.ag')) abierto.close();
      else abrir();
    });
    el.addEventListener('keydown', e => {
      if (e.target !== el || el.tabIndex < 0 || !['Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      abrir();
    });
  }
}
export const SCRIPT_AGRANDAR = `(${agrandar.toString()})();`;
