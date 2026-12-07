// 3D (Etapa 8, 3D transforms): perspectiva y rotación X/Y, quieta y animada.
// Datos en node.animation.tresd = { effect: 'fija' | 'raton' | 'scroll' | 'entra', fuerza: 'suave'|'media'|'fuerte', lado }
//
// Decisión de m3nt41 (2026-12-03, tras docs/prueba-3d.html): el 3D entra sobre todo para FOTOS E ICONOS, que pueden
// llevar los cuatro efectos. En contenedores (tarjetas con texto) SOLO "Se inclina hacia el ratón": es la excepción a la
// regla "el texto nunca se escala ni se gira" (en Firefox las letras se notan un poco al moverse; en Chrome se ve muy
// bien, y le gusta el efecto). Una tarjeta inclinada FIJA no se ofrece: el texto se quedaría blando para siempre.
//
// Cómo (para no pisar nada de lo que ya hay):
//   - se gira con la propiedad suelta `rotate` (eje 3D + ángulo) y se sube con `translate`: se SUMAN al `transform` de los
//     hovers (Elevar…) en vez de reemplazarlo;
//   - la perspectiva la lleva la caja que lo contiene, con CSS (`:has(> …)`): no hay que configurar nada;
//   - "Inclinada fija" es CSS puro (también se ve en el lienzo); las otras tres llevan un script pequeño (solo si se usan)
//     y solo se mueven en la Vista previa y en el export;
//   - "Entra girando" esconde el elemento hasta que se ve SOLO si hay JavaScript (@media (scripting:enabled)): sin JS se
//     ve normal. Girar no cambia el tamaño de nada, así que no hay saltos al cargar;
//   - en el teléfono (sin ratón) "con el ratón" se queda quieta; con "reducir movimiento", todo quieto y a la vista.

import { t } from '../i18n/index.js';

const EFECTOS = [['fija', t('tresd.fija')], ['raton', t('tresd.raton')], ['scroll', t('tresd.scroll')], ['entra', t('tresd.entra')]];
const FUERZAS = [['suave', t('arrastre.suave')], ['media', t('tresd.media')], ['fuerte', t('tresd.fuerte')]];
const LADOS = [['izquierda', t('tresd.izquierda')], ['derecha', t('tresd.derecha')]];
const de = (v, lista, def) => (lista.some(([k]) => k === v) ? v : def);

/** Ángulos (grados) por efecto y fuerza. */
const ANG = { fija: { suave: 10, media: 16, fuerte: 22 }, raton: { suave: 6, media: 10, fuerte: 14 }, scroll: { suave: 16, media: 26, fuerte: 36 }, entra: { suave: 35, media: 55, fuerte: 75 } };
const PERSPECTIVA = '1200px';

/** Qué efectos admite cada tipo: fotos e iconos, los cuatro; contenedores (texto), solo con el ratón. */
const permitidos = (tipo) => (tipo === 'container' ? ['raton'] : ['image', 'icon'].includes(tipo) ? EFECTOS.map(([k]) => k) : []);
/** Otras animaciones que también giran o mueven el elemento: se pisarían. */
const chocaCon = (node) => {
  const a = node?.animation ?? {};
  return Boolean(a.drag?.effect || a.parallax?.effect || a.scrolllink?.effect || a.scenestep?.effect || (a.tresd?.effect === 'entra' && a.appear?.effect));
};
/** El efecto que de verdad se usa (o null): solo si vale para este tipo y no choca con otra animación. */
export function efecto3d(node) {
  const e = node?.animation?.tresd?.effect;
  return e && permitidos(node.type).includes(e) && !chocaCon(node) ? e : null;
}
export const paginaUsa3d = (page) => { let u = false; (function rec(n) { if (['raton', 'scroll', 'entra'].includes(efecto3d(n))) u = true; n.children.forEach(rec); })(page); return u; };
export const usaFija3d = (node) => efecto3d(node) === 'fija';

/** Giro de la inclinada fija: hacia la izquierda o la derecha, con un poco de inclinación hacia atrás. */
export function giroFijo(node) {
  const a = node.animation.tresd, ang = ANG.fija[de(a.fuerza, FUERZAS, 'media')];
  return `${de(a.lado, LADOS, 'izquierda') === 'derecha' ? '0.35 1' : '0.35 -1'} 0 ${ang}deg`;
}
/** Estilo del lienzo: solo la fija (las demás son movimiento y se ven en la Vista previa). */
export const estilo3dLienzo = (node) => (usaFija3d(node) ? { rotate: giroFijo(node) } : null);

/** Atributo del export (solo para los que llevan script): data-3d="efecto|grados". */
export function atributo3d(node) {
  const e = efecto3d(node);
  if (!e || e === 'fija') return '';
  return ` data-3d="${e}|${ANG[e][de(node.animation.tresd.fuerza, FUERZAS, 'media')]}"`;
}

/** CSS común (una vez por página si hay algún efecto con script). */
export const CSS_3D = [
  '[data-3d^="raton"]{transition:rotate .5s cubic-bezier(.22,1,.36,1)}[data-3d^="raton"].t3-m{transition:rotate .12s linear}',
  '[data-3d^="scroll"]{transform-origin:50% 100%;rotate:x calc(var(--t3a) * (1 - var(--t3q, 1)));translate:0 calc(40px * (1 - var(--t3q, 1)))}',
  '[data-3d^="entra"]{transition:rotate 1s cubic-bezier(.22,1,.36,1),translate 1s cubic-bezier(.22,1,.36,1),opacity .6s ease-out}',
  '@media (scripting:enabled){[data-3d^="entra"]:not(.t3-in){opacity:0;rotate:y var(--t3a);translate:40px 0}}',
  '@media (prefers-reduced-motion:reduce){[data-3d]{transition:none!important;rotate:none!important;translate:none!important;opacity:1!important}}',
].join('\n');

export default {
  id: 'tresd',
  titulo: t('tresd.titulo'),
  principal: 'effect',
  defaults: { effect: 'raton', fuerza: 'media', lado: 'izquierda' },
  campos: [
    { key: 'effect', label: t('anim.efecto'), kind: 'select', options: [['', t('anim.ninguno')], ...EFECTOS],
      opcionesNodo: (nodo) => [['', t('anim.ninguno')], ...EFECTOS.filter(([k]) => permitidos(nodo.type).includes(k))] },
    // info: solo explica (no es un problema); el validador (core/validar.js) no la cuenta como aviso
    { kind: 'nota', info: true, cuando: (g, e, nodo) => nodo?.type === 'container', texto: t('tresd.notaTexto') },
    { kind: 'nota', cuando: (g, e, nodo) => chocaCon(nodo), texto: t('tresd.choca') },
    { key: 'fuerza', label: t('tresd.fuerza'), kind: 'select', options: FUERZAS },
    { key: 'lado', label: t('tresd.lado'), kind: 'select', options: LADOS, cuando: (g, e) => e === 'fija' },
  ],

  css(a, sel, node) {
    const e = efecto3d(node);
    if (!e) return '';
    const reglas = [`:has(>${sel}){perspective:${PERSPECTIVA}}`]; // la perspectiva la lleva la caja que lo contiene
    if (e === 'fija') reglas.push(`${sel}{rotate:${giroFijo(node)};transform-origin:60% 50%}`);
    if (e === 'scroll' || e === 'entra') reglas.push(`${sel}{--t3a:${ANG[e][de(a.fuerza, FUERZAS, 'media')]}deg}`);
    return reglas.join('\n');
  },
};

// Esta función se copia (toString) al .html exportado: NO puede usar nada de fuera.
export function tresd() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const raton = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const scroll = [];
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('t3-in'); io.unobserve(e.target); } }), { threshold: 0.3 });
  document.querySelectorAll('[data-3d]').forEach((el) => {
    const [efecto, grados] = el.getAttribute('data-3d').split('|');
    const max = +grados || 10;
    if (efecto === 'raton' && raton) {
      // se inclina hacia donde está el ratón: el eje de giro es perpendicular a la dirección del ratón desde el centro.
      // La caja de referencia es la de REPOSO, medida al entrar (en coordenadas de la página, por si hay scroll) y se
      // sigue al ratón por toda la página. Antes se usaba la caja girada y el "salir" del propio elemento: al inclinarse,
      // el borde bajo el ratón se aleja, el ratón "salía", la tarjeta volvía recta, "entraba" otra vez… y parpadeaba.
      let caja = null;
      const soltar = () => {
        if (!caja) return;
        caja = null; el.classList.remove('t3-m'); el.style.rotate = '';
        removeEventListener('pointermove', mover);
      };
      const mover = (e) => {
        const x = (e.pageX - caja.x) / caja.w - 0.5, y = (e.pageY - caja.y) / caja.h - 0.5;
        if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) return soltar(); // fuera de la caja de reposo: vuelve recta
        const fuerza = Math.min(1, Math.hypot(x, y) * 2);
        el.classList.add('t3-m');
        el.style.rotate = fuerza < 0.01 ? '' : `${-y} ${x} 0 ${(fuerza * max).toFixed(2)}deg`;
      };
      el.addEventListener('pointerenter', (e) => {
        if (caja) return;
        const r = el.getBoundingClientRect();
        caja = { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
        addEventListener('pointermove', mover, { passive: true });
        mover(e);
      });
      // el ratón sale de la ventana (o del marco que la contiene) o cambia el tamaño: recta
      document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) soltar(); });
      addEventListener('resize', soltar);
    }
    if (efecto === 'scroll') scroll.push(el);
    if (efecto === 'entra') io.observe(el);
  });
  if (scroll.length) {
    // --t3q: 0 = asomando por abajo de la pantalla, 1 = ya a media pantalla (recta)
    const mover = () => scroll.forEach((el) => {
      const r = (el.parentElement || el).getBoundingClientRect();
      el.style.setProperty('--t3q', Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.6))).toFixed(3));
    });
    let pedido = false;
    addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(() => { pedido = false; mover(); }); } }, { passive: true });
    addEventListener('resize', mover);
    mover();
  }
}

/** Texto del <script> del export (solo viaja si algún 3D lo necesita: con el ratón, con el scroll o al entrar). */
export const SCRIPT_3D = `(${tresd.toString()})();`;
