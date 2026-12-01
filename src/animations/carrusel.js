// CARRUSEL (Etapa 8, tanda 2): los hijos de un contenedor en una fila que se desliza.
// Datos en node.animation.carrusel = { effect: 'tarjeta' | 'libre', ver, asoma, verMovil, flechas, puntos }
//
// Es scroll NATIVO (overflow-x + scroll-snap): dedo, trackpad y teclado los lleva el navegador y funciona sin JS. El script
// (solo viaja si se usa, sin librerías) añade lanzarlo con el ratón, las flechas y los puntos.
//   <div class="nX" data-cr="..."><div class="cr-p" tabindex="0"> hijos </div>  [.cr-n: flechas y puntos, los pone el script] </div>
// En el lienzo se ve como una fila que se puede desplazar (renderer.js usa ESTILOS_CARRUSEL y anchoHijo).

import { t } from '../i18n/index.js';
import { usaMarquesina } from '../core/marquesina.js';

const VER = [['centro', t('carrusel.centro')], ['1', t('carrusel.una')], ['2', '2'], ['3', '3'], ['4', '4'], ['propio', t('carrusel.propio')]];
const SINO = [['si', t('anim.si')], ['no', t('comun.no')]];
const de = (v, lista, def) => (lista.some(([k]) => k === v) ? v : def);

/** ¿Es un carrusel? (una marquesina no puede serlo) */
export const usaCarrusel = (node) => node?.type === 'container' && Boolean(node.animation?.carrusel?.effect) && !usaMarquesina(node);

const gapDe = (est) => { const g = String(est?.gap ?? '').trim(); return /^\d+(\.\d+)?(px|rem|em)$/.test(g) ? g : '16px'; };
/** Ancho de cada hijo para que se vean `n` a la vez (y, si asoma, un trozo del siguiente). null = cada uno el suyo.
 *  total = cuántos hay: si caben todos no asoma nada (reservarle sitio a uno que no existe dejaba un hueco). */
export function anchoHijo(c, est, movil = false, total = Infinity) {
  const ver = movil ? de(c?.verMovil, VER, '1') : de(c?.ver, VER, '3');
  if (ver === 'propio') return null;
  if (ver === 'centro') return 'min(86%, 520px)';
  const n = +ver, g = gapDe(est);
  return c?.asoma === 'no' || total <= n ? `calc((100% - ${n - 1} * ${g}) / ${n})` : `calc((100% - ${n} * ${g}) / ${n + 0.15})`;
}

/** Cómo se ve el contenedor en el lienzo. */
export const estilosCarruselLienzo = (est) => ({ display: 'flex', flexDirection: 'row', flexWrap: 'nowrap', gap: gapDe(est), overflowX: 'auto', alignItems: 'stretch', justifyContent: 'flex-start', minWidth: '0', maxWidth: '100%' });

/** Cuántas se ven al encenderlo: 3, o menos si hay pocas, para que siempre quede alguna por pasar. */
export const verInicial = (total) => (total <= 2 ? 'centro' : String(Math.min(3, total - 1)));

export const paginaUsaCarrusel = (page) => { let u = false; (function rec(n) { if (usaCarrusel(n)) u = true; n.children.forEach(rec); })(page); return u; };

const TEXTOS = { es: ['Anterior', 'Siguiente', 'Ir al', 'Carrusel'], en: ['Previous', 'Next', 'Go to', 'Carousel'] };
/** Textos para lectores de pantalla según el idioma de la página. */
export const textosCarrusel = (lang) => TEXTOS[String(lang ?? 'es').slice(0, 2)] ?? TEXTOS.es;

/** Atributo del contenedor en el export (solo valores de las listas). */
export function atributoCarrusel(node) {
  if (!usaCarrusel(node)) return '';
  const c = node.animation.carrusel;
  return ` data-cr="${[c.effect === 'libre' ? 'libre' : 'tarjeta', de(c.flechas, SINO, 'si'), de(c.puntos, SINO, 'si')].join('|')}"`;
}

/** HTML interior del export: la pista que se desliza. */
export const htmlCarrusel = (partes, nivel, lang) => {
  const s = '  '.repeat(nivel + 1);
  return `${s}<div class="cr-p" tabindex="0" role="region" aria-label="${textosCarrusel(lang)[3]}">\n${partes.join('\n')}\n${s}</div>`;
};

/** CSS común (una vez por página). */
export const CSS_CARRUSEL = [
  '.cr-js{scrollbar-width:none;cursor:grab}.cr-js::-webkit-scrollbar{display:none}.cr-mano{cursor:grabbing;user-select:none;-webkit-user-select:none}',
  '.cr-n{display:flex;align-items:center;justify-content:center;gap:16px;margin-top:40px;color:inherit}.cr-n[hidden]{display:none}',
  '.cr-n button{font:inherit;color:inherit;background:none;border:2px solid currentColor;border-radius:50%;padding:0;cursor:pointer}.cr-n button:focus-visible{outline:3px solid currentColor;outline-offset:3px}',
  '.cr-f{width:48px;height:48px;display:grid;place-items:center;flex:none}.cr-f svg{width:20px;height:20px}.cr-n .cr-f:disabled{opacity:.3;cursor:default}',
  '.cr-d{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}.cr-n .cr-d button{width:14px;height:14px;position:relative}.cr-n .cr-d button::after{content:"";position:absolute;inset:-7px}.cr-n .cr-d [aria-current]{background:currentColor}',
].join('\n');

export default {
  id: 'carrusel',
  titulo: t('carrusel.titulo'),
  principal: 'effect',
  defaults: { effect: 'tarjeta', ver: '3', asoma: 'si', verMovil: '1', flechas: 'si', puntos: 'si' },
  campos: [
    { key: 'effect', label: t('anim.efecto'), kind: 'select', options: [['', t('anim.ninguno')], ['tarjeta', t('carrusel.tarjeta')], ['libre', t('carrusel.libre')]] },
    { kind: 'nota', cuando: (g, e, nodo) => !!usaMarquesina(nodo), texto: t('carrusel.choca') },
    // caben todas: no hay nada que pasar
    { kind: 'nota', cuando: (g, e, nodo) => usaCarrusel(nodo) && +g.ver >= nodo.children.length, texto: t('carrusel.caben') },
    { key: 'ver', label: t('carrusel.ver'), kind: 'select', options: VER },
    { key: 'verMovil', label: t('carrusel.verMovil'), kind: 'select', options: VER },
    { key: 'asoma', label: t('carrusel.asoma'), kind: 'select', options: SINO, cuando: (g) => [g?.ver, g?.verMovil].some((x) => x !== 'propio' && x !== 'centro') },
    { key: 'flechas', label: t('carrusel.flechas'), kind: 'select', options: SINO },
    { key: 'puntos', label: t('carrusel.puntos'), kind: 'select', options: SINO },
  ],

  css(c, sel, node) {
    if (!usaCarrusel(node)) return '';
    const p = `${sel}>.cr-p`, est = node.styles.base, movil = { ...est, ...node.styles.mobile };
    const snap = c.effect === 'libre' ? 'none' : 'x mandatory';
    // centro: el relleno de los lados deja a cada tarjeta en medio (y a la primera y la última también); las vecinas asoman
    const CENTRO = `${p}{padding-inline:max(7%,calc((100% - 520px) / 2))}${p}>*{width:100%;scroll-snap-align:center}`;
    const centro = c.ver === 'centro', centroMovil = c.verMovil === 'centro';
    const ancho = (w, cen, reset) => (cen ? CENTRO : (reset ? `${p}{padding-inline:0}${p}>*{scroll-snap-align:start}` : '') + (w ? `${p}>*{width:${w}}` : ''));
    const a = anchoHijo(c, est, false, node.children.length), b = anchoHijo(c, movil, true, node.children.length);
    return [
      `${sel}{display:block;min-width:0}`,
      // el relleno vertical (compensado con margen) deja sitio a sombras y a Elevar, que overflow recortaría
      `${p}{display:flex;gap:${gapDe(est)};overflow-x:auto;scroll-snap-type:${snap};overscroll-behavior-x:contain;padding-block:24px;margin-block:-24px}`,
      `${p}>*{flex:none;min-width:0;scroll-snap-align:start}:where(${p}>*){max-width:100%}`,
      a && !b ? `@media (min-width:769px){${ancho(a, centro)}}` : ancho(a, centro), // en el teléfono cada una el suyo
      `@media (max-width:768px){${p}{gap:${gapDe(movil)}}${ancho(b, centroMovil, centro && !!b)}}`,
    ].filter(Boolean).join('\n');
  },
};

// Esta función se copia (toString) al .html exportado: NO puede usar nada de fuera. txt = [anterior, siguiente, ir al].
export function carrusel(txt) {
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  document.querySelectorAll('[data-cr]').forEach((caja) => {
    const pista = caja.firstElementChild;
    if (!pista || !pista.classList.contains('cr-p') || caja.closest('[inert]')) return;
    const [modo, flechas, puntos] = caja.dataset.cr.split('|');
    let cuadro = 0, destino = null, g = null;
    pista.classList.add('cr-js');

    const tope = () => Math.max(0, pista.scrollWidth - pista.clientWidth);
    /** Dónde se puede parar (sin repetir: las últimas tarjetas comparten el final). */
    const paradas = () => {
      const t = tope(), x0 = pista.firstElementChild ? pista.firstElementChild.offsetLeft : 0, l = [];
      [...pista.children].forEach((h) => { const x = Math.min(t, h.offsetLeft - x0); if (!l.length || x - l[l.length - 1] > 2) l.push(x); });
      return l.length ? l : [0];
    };
    const cerca = (x, l) => l.reduce((m, v, i) => (Math.abs(v - x) < Math.abs(l[m] - x) ? i : m), 0);
    const actual = () => cerca(destino ?? pista.scrollLeft, paradas());

    const acaba = () => { cuadro = 0; destino = null; pista.style.scrollSnapType = ''; pinta(); };
    const frena = () => { if (cuadro) cancelAnimationFrame(cuadro); cuadro = 0; destino = null; };
    /** Lleva el scroll a x con un muelle sin rebote (o de golpe con "reducir movimiento"). */
    function ir(x, vel = 0) {
      frena();
      x = Math.max(0, Math.min(tope(), x));
      if (quieto.matches) { pista.scrollLeft = x; acaba(); return; }
      pista.style.scrollSnapType = 'none';
      destino = x;
      let p = pista.scrollLeft, v = vel, antes = performance.now();
      const paso = (t) => {
        const dt = Math.min(0.05, (t - antes) / 1000); antes = t;
        for (let q = dt; q > 1e-6; q -= 0.004) { const h = Math.min(q, 0.004); v += (-170 * (p - x) - 26 * v) * h; p += v * h; }
        if (Math.abs(p - x) < 0.5 && Math.abs(v) < 10) { pista.scrollLeft = x; acaba(); return; }
        pista.scrollLeft = p;
        cuadro = requestAnimationFrame(paso);
      };
      cuadro = requestAnimationFrame(paso);
      pinta();
    }
    const irA = (i) => { const l = paradas(); ir(l[Math.max(0, Math.min(l.length - 1, i))]); };

    // ---- Flechas y puntos ----
    const nav = document.createElement('div');
    nav.className = 'cr-n';
    const boton = (cls, nombre, dentro, f) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = cls; b.setAttribute('aria-label', nombre); b.innerHTML = dentro; b.onclick = f;
      return b;
    };
    const flecha = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    const ant = boton('cr-f', txt[0], flecha('M15 5l-7 7 7 7'), () => irA(actual() - 1));
    const sig = boton('cr-f', txt[1], flecha('M9 5l7 7-7 7'), () => irA(actual() + 1));
    const dots = document.createElement('div');
    dots.className = 'cr-d';
    if (flechas === 'si') nav.append(ant);
    if (puntos === 'si') nav.append(dots);
    if (flechas === 'si') nav.append(sig);
    if (nav.children.length) caja.append(nav);

    function pinta() {
      const l = paradas(), i = cerca(destino ?? pista.scrollLeft, l);
      nav.hidden = tope() < 2; // cabe todo: no hay nada que pasar
      pista.style.cursor = nav.hidden ? 'auto' : '';
      ant.disabled = i === 0;
      sig.disabled = i === l.length - 1;
      if (puntos !== 'si') return;
      if (dots.children.length !== l.length) dots.replaceChildren(...l.map((_, k) => boton('', txt[2] + ' ' + (k + 1), '', () => irA(k))));
      [...dots.children].forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    let pend = 0;
    pista.addEventListener('scroll', () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; pinta(); }); }, { passive: true });
    // si el usuario mueve con rueda, dedo o teclado, manda el navegador
    ['wheel', 'touchstart', 'keydown'].forEach((e) => pista.addEventListener(e, () => { if (cuadro) { frena(); pista.style.scrollSnapType = ''; } }, { passive: true }));

    // ---- Lanzarlo con el ratón (el dedo ya lo lleva el navegador) ----
    pista.addEventListener('dragstart', (e) => e.preventDefault());
    pista.addEventListener('pointerdown', (e) => {
      if (g || e.button || e.pointerType !== 'mouse' || tope() < 2) return;
      const dg = e.target.closest('[data-dg]');
      if (dg && pista.contains(dg)) return; // algo que se arrastra por su cuenta
      const volando = !!cuadro;
      frena();
      g = { id: e.pointerId, x: e.clientX, s: pista.scrollLeft, mueve: false, volando, puntos: [[e.timeStamp, e.clientX]] };
    });
    addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x;
      if (!g.mueve) {
        if (Math.abs(dx) < 5) return;
        g.mueve = true;
        pista.setPointerCapture(e.pointerId);
        pista.style.scrollSnapType = 'none';
        pista.classList.add('cr-mano');
      }
      pista.scrollLeft = g.s - dx;
      g.puntos.push([e.timeStamp, e.clientX]);
      while (g.puntos.length > 2 && e.timeStamp - g.puntos[0][0] > 100) g.puntos.shift();
    });
    const suelta = (e) => {
      if (!g || e.pointerId !== g.id) return;
      const f = g; g = null;
      if (!f.mueve) { if (f.volando) (modo === 'libre' ? acaba() : irA(cerca(pista.scrollLeft, paradas()))); return; }
      pista.classList.remove('cr-mano');
      if (e.type === 'pointerup') { // el clic de soltar no abre el enlace de la tarjeta
        const no = (c) => { c.preventDefault(); c.stopPropagation(); };
        addEventListener('click', no, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', no, { capture: true }), 50);
      }
      const a = f.puntos[0], b = f.puntos[f.puntos.length - 1], dt = (b[0] - a[0]) / 1000;
      const v = e.type !== 'pointerup' || e.timeStamp - b[0] > 100 || dt < 0.005 ? 0 : Math.max(-4000, Math.min(4000, (a[1] - b[1]) / dt));
      let x = pista.scrollLeft + v * 0.3;
      if (modo !== 'libre') {
        const l = paradas();
        let i = cerca(x, l);
        // un gesto corto pero decidido pasa al menos una tarjeta
        if (i === cerca(f.s, l) && Math.abs(v) > 250) i = Math.max(0, Math.min(l.length - 1, i + Math.sign(v)));
        x = l[i];
      }
      ir(x, v * 0.6);
    };
    addEventListener('pointerup', suelta);
    addEventListener('pointercancel', suelta);
    new ResizeObserver(pinta).observe(pista);
    pinta();
  });
}

/** Texto del <script> del export (solo viaja si hay algún carrusel). */
export const scriptCarrusel = (lang) => `(${carrusel.toString()})(${JSON.stringify(textosCarrusel(lang).slice(0, 3))});`;
