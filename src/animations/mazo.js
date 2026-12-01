// MAZO DE CARTAS (Etapa 8, tanda 3): los hijos de un contenedor se apilan y se pasan lanzando la de arriba (o con los botones).
// Datos en node.animation.mazo = { effect: 'abajo' | 'lado' | 'abanico', ancho, rebote, botones }
//
// El script (propio, sin librerías, solo si se usa) le pone .mz-js al contenedor: sin JS, las cartas salen una tras otra con la
// disposición normal del contenedor y no se pierde nada. Las de debajo van con `inert`: ni el teclado ni los lectores entran en ellas.
// Mueve con translate / rotate / scale sueltos, para sumarse al `transform` de los hovers. En el lienzo las cartas se ven separadas.

import { t } from '../i18n/index.js';
import { usaMarquesina } from '../core/marquesina.js';
import { usaCarrusel } from './carrusel.js';

const FORMAS = [['abajo', t('mazo.abajo')], ['lado', t('mazo.lado')], ['abanico', t('mazo.abanico')]];
const ANCHOS = [['propio', t('mazo.propio')], ['260', '260 px'], ['320', '320 px'], ['400', '400 px'], ['520', '520 px']];
const REBOTES = [['suave', t('arrastre.suave')], ['medio', t('arrastre.medio')], ['mucho', t('arrastre.mucho')]];
const SINO = [['si', t('anim.si')], ['no', t('comun.no')]];
const de = (v, lista, def) => (lista.some(([k]) => k === v) ? v : def);

/** ¿Es un mazo? (una marquesina o un carrusel ya colocan ellos a sus hijos) */
export const usaMazo = (node) => node?.type === 'container' && Boolean(node.animation?.mazo?.effect) && !usaMarquesina(node) && !usaCarrusel(node);
export const paginaUsaMazo = (page) => { let u = false; (function rec(n) { if (usaMazo(n)) u = true; n.children.forEach(rec); })(page); return u; };

/** Atributo del contenedor en el export (solo valores de las listas). */
export function atributoMazo(node) {
  if (!usaMazo(node)) return '';
  const m = node.animation.mazo;
  return ` data-mz="${[de(m.effect, FORMAS, 'abajo'), de(m.rebote, REBOTES, 'medio'), de(m.botones, SINO, 'si')].join('|')}"`;
}

/** CSS común (una vez por página). */
export const CSS_MAZO = [
  '.mz-js>:not(.mz-n){grid-area:1/1!important;min-width:0;justify-self:center;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none;will-change:auto}',
  '.mz-js>.mz-mano{cursor:grabbing}',
  '.mz-n{grid-area:2/1;display:flex;align-items:center;justify-content:center;gap:18px;margin-top:64px;color:inherit}',
  '.mz-n button{font:inherit;color:inherit;background:none;border:2px solid currentColor;border-radius:50%;width:48px;height:48px;padding:0;display:grid;place-items:center;cursor:pointer}.mz-n svg{width:20px;height:20px}',
  '.mz-n button:focus-visible{outline:3px solid currentColor;outline-offset:3px}.mz-n span{min-width:4ch;text-align:center;font-variant-numeric:tabular-nums}',
].join('\n');

export default {
  id: 'mazo',
  titulo: t('mazo.titulo'),
  principal: 'effect',
  defaults: { effect: 'abajo', ancho: '320', rebote: 'medio', botones: 'si' },
  campos: [
    { key: 'effect', label: t('anim.efecto'), kind: 'select', options: [['', t('anim.ninguno')], ...FORMAS] },
    { kind: 'nota', cuando: (g, e, nodo) => !!usaMarquesina(nodo) || usaCarrusel(nodo), texto: t('mazo.choca') },
    { kind: 'nota', cuando: (g, e, nodo) => nodo?.children?.length < 2, texto: t('mazo.pocas') },
    { key: 'ancho', label: t('mazo.ancho'), kind: 'select', options: ANCHOS },
    { key: 'rebote', label: t('arrastre.rebote'), kind: 'select', options: REBOTES },
    { key: 'botones', label: t('mazo.botones'), kind: 'select', options: SINO },
  ],

  css(m, sel, node) {
    if (!usaMazo(node)) return '';
    const ancho = de(m.ancho, ANCHOS, '320');
    return [
      // la segunda fila es el sitio de las cartas que asoman (y de los botones)
      `${sel}.mz-js{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(44px,auto);gap:0}`,
      ancho === 'propio' ? '' : `${sel}.mz-js>:not(.mz-n){width:min(100%,${ancho}px)}`,
    ].filter(Boolean).join('\n');
  },
};

const TEXTOS = { es: ['Anterior', 'Siguiente', 'Carta', 'de'], en: ['Previous', 'Next', 'Card', 'of'] };
export const textosMazo = (lang) => TEXTOS[String(lang ?? 'es').slice(0, 2)] ?? TEXTOS.es;

// Esta función se copia (toString) al .html exportado: NO puede usar nada de fuera.
export function mazo(txt) {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  const REB = { suave: 'cubic-bezier(.22,1,.36,1)', medio: 'cubic-bezier(.3,1.5,.5,1)', mucho: 'cubic-bezier(.3,2,.45,1)' };
  document.querySelectorAll('[data-mz]').forEach((caja) => {
    // la que vuelve a entrar rebota mucho menos: viene de lejos y se pasaría de largo
    const ENTRA = { suave: REB.suave, medio: 'cubic-bezier(.25,1.08,.4,1)', mucho: 'cubic-bezier(.25,1.16,.4,1)' };
    const orden = [...caja.children]; // orden[0] = la de arriba
    if (orden.length < 2 || caja.closest('[inert]')) return;
    const total = orden.length, inicial = [...orden];
    const [forma, rebote, botones] = caja.dataset.mz.split('|');
    let g = null, volando = false;
    caja.classList.add('mz-js');
    const seccion = caja.closest('section');
    if (seccion && getComputedStyle(seccion).overflowX === 'visible') seccion.style.overflowX = 'clip'; // lo lanzado no ensancha la página

    /** Cómo se ve la carta que está a profundidad i. */
    const pose = (i) => {
      const k = Math.min(i, 3);
      if (forma === 'lado') return [k * 18 + 'px 0px', '0deg', 1 - k * 0.05];
      if (forma === 'abanico') return [k * 4 + 'px ' + k * 4 + 'px', [0, 5, -5, 9][k] + 'deg', 1 - k * 0.02];
      return ['0px ' + k * 16 + 'px', '0deg', 1 - k * 0.05];
    };
    const pon = (el, p, o) => {
      const cero = p[0] === '0px 0px' && p[2] === 1 && p[1] === '0deg';
      el.style.translate = cero ? '' : p[0]; el.style.rotate = cero ? '' : p[1]; el.style.scale = cero ? '' : p[2];
      el.style.opacity = o === 1 ? '' : o;
    };
    /** Transición solo mientras se mueve: en reposo la carta recupera las suyas (hovers). */
    const suave = (el, ms, curva) => {
      clearTimeout(el.mzT);
      el.style.transition = quieto.matches || !ms ? 'none' : ['translate', 'rotate', 'scale'].map((p) => p + ' ' + ms + 'ms ' + curva).join() + ',opacity ' + ms + 'ms linear';
      el.mzT = setTimeout(() => { el.style.transition = ''; }, (ms || 0) + 60);
    };
    const cuenta = document.createElement('span');
    const numera = (el) => {
      const n = inicial.indexOf(el) + 1;
      cuenta.textContent = n + ' / ' + total;
      cuenta.setAttribute('aria-label', txt[2] + ' ' + n + ' ' + txt[3] + ' ' + total);
    };
    function coloca(ms, curva) {
      orden.forEach((el, i) => {
        el.style.zIndex = total - i;
        el.inert = i > 0;
        suave(el, ms, curva);
        pon(el, pose(i), i < 4 ? 1 : 0);
      });
      numera(orden[0]);
    }
    const lejos = () => Math.max(caja.clientWidth, 400) * 0.9;
    /** La de arriba sale por un lado y pasa al fondo. */
    function pasar(lado) {
      if (volando) return;
      const el = orden[0], ms = quieto.matches ? 0 : 280;
      el.mzLado = lado; // para volver por donde se fue
      volando = true;
      numera(orden[1]); // el número cambia ya, sin esperar a que la carta acabe de salir
      suave(el, ms, 'ease-out');
      pon(el, [lado * lejos() + 'px 0px', lado * 16 + 'deg', 1], 0);
      setTimeout(() => {
        orden.push(orden.shift());
        el.style.transition = 'none';
        pon(el, pose(total - 1), 0);
        void el.offsetWidth;
        volando = false;
        coloca(ms && 380, REB[rebote]);
      }, ms);
    }
    /** La del fondo vuelve a entrar arriba por el lado por el que salió (la que nunca salió, por la izquierda). */
    function volver() {
      if (volando) return;
      const el = orden.pop(), lado = el.mzLado || -1;
      orden.unshift(el);
      el.style.transition = 'none';
      pon(el, [lado * lejos() + 'px 0px', lado * 16 + 'deg', 1], 0);
      el.style.zIndex = total;
      void el.offsetWidth;
      coloca(quieto.matches ? 0 : 380, REB[rebote]);
      suave(el, quieto.matches ? 0 : 420, ENTRA[rebote]);
    }

    // ---- Lanzarla (ratón o dedo a los lados; el dedo hacia arriba o abajo sigue moviendo la página) ----
    caja.addEventListener('dragstart', (e) => e.preventDefault());
    caja.addEventListener('pointerdown', (e) => {
      const el = orden[0];
      if (g || volando || e.button || !e.isPrimary || !el.contains(e.target)) return;
      const otro = e.target.closest('[data-dg],[data-cr]');
      if (otro && otro !== el && el.contains(otro)) return; // algo de dentro que se mueve por su cuenta
      g = { id: e.pointerId, el, x: e.clientX, y: e.clientY, dx: 0, mueve: false, puntos: [[e.timeStamp, e.clientX]] };
    });
    addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.mueve) {
        if (Math.hypot(dx, dy) < 5) return;
        g.mueve = true;
        g.el.setPointerCapture(e.pointerId);
        g.el.classList.add('mz-mano');
      }
      g.dx = dx;
      clearTimeout(g.el.mzT);
      g.el.style.transition = 'none';
      pon(g.el, [dx + 'px ' + dy * 0.35 + 'px', dx * 0.04 + 'deg', 1], 1);
      g.puntos.push([e.timeStamp, e.clientX]);
      while (g.puntos.length > 2 && e.timeStamp - g.puntos[0][0] > 100) g.puntos.shift();
    });
    const suelta = (e) => {
      if (!g || e.pointerId !== g.id) return;
      const f = g; g = null;
      if (!f.mueve) return;
      f.el.classList.remove('mz-mano');
      if (e.type === 'pointerup') { // el clic de soltar no abre el enlace de la carta
        const no = (c) => { c.preventDefault(); c.stopPropagation(); };
        addEventListener('click', no, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', no, { capture: true }), 50);
      }
      const a = f.puntos[0], b = f.puntos[f.puntos.length - 1], dt = (b[0] - a[0]) / 1000;
      const v = e.type !== 'pointerup' || e.timeStamp - b[0] > 100 || dt < 0.005 ? 0 : (b[1] - a[1]) / dt;
      const lanzada = Math.abs(f.dx) > f.el.offsetWidth * 0.35 || (Math.abs(v) > 500 && Math.abs(f.dx) > 20 && Math.sign(v) === Math.sign(f.dx));
      if (lanzada && e.type === 'pointerup') pasar(Math.sign(f.dx));
      else coloca(quieto.matches ? 0 : 420, REB[rebote]);
    };
    addEventListener('pointerup', suelta);
    addEventListener('pointercancel', suelta);

    if (botones === 'si') {
      const nav = document.createElement('div');
      nav.className = 'mz-n';
      const boton = (nombre, d, f) => {
        const b = document.createElement('button');
        b.type = 'button'; b.setAttribute('aria-label', nombre); b.onclick = f;
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
        return b;
      };
      cuenta.setAttribute('role', 'status');
      nav.append(boton(txt[0], 'M15 5l-7 7 7 7', volver), cuenta, boton(txt[1], 'M9 5l7 7-7 7', () => pasar(1)));
      caja.append(nav);
    }
    coloca(0);
  });
}

/** Texto del <script> del export (solo viaja si hay algún mazo). Va el último: deja inertes las cartas de debajo. */
export const scriptMazo = (lang) => `(${mazo.toString()})(${JSON.stringify(textosMazo(lang))});`;
