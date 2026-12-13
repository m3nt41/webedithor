// HISTORIA AL HACER SCROLL (2026-12-04): las escenas nuevas, elegidas por m3nt41 en docs/comparar-escenas.html.
// Va en un CONTENEDOR cuyos hijos son los PASOS. Cada paso es otro contenedor: su PRIMER hijo es la foto y el segundo, la caja
// de texto (número, título, texto). Los tres efectos usan la misma lista, así se cambia de uno a otro sin tocar el contenido:
//   apila   · Tarjetas que se apilan: cada paso se queda arriba y el siguiente lo tapa. Solo CSS (position:sticky).
//   fija    · Foto fija y pasos: los textos suben con el scroll normal, el del centro se enciende y la foto de al lado
//             (pegada) cambia con un fundido. Solo en escritorio; en el teléfono, foto y texto uno bajo otro.
//   destapa · Foto que se destapa: la pantalla se queda y cada paso nuevo se destapa de abajo arriba al ritmo del scroll.
// Datos en node.animation.historia = { effect: 'apila' | 'fija' | 'destapa', iman: 'si' | 'no' }
//   iman = "se asienta en cada paso": al parar de bajar cerca de un paso, termina de llevarte a él (solo con ratón).
//
// Reglas de siempre: el texto nunca se escala ni se mueve con animación (sube con el scroll normal o se recorta con clip-path);
// las fotos se funden y se acercan un pelín. Sin JavaScript o con "reducir movimiento", todo se ve en su sitio, uno bajo otro
// (apila sigue apilando: no es animación, es scroll). En el lienzo del editor no corre nada: los pasos salen uno bajo otro.
// Se siente mejor con scroll suave: una página con una historia lo lleva encendido salvo que se apague (scrollsuave.js).

import { t } from '../i18n/index.js';
import { usaMarquesina } from '../core/marquesina.js';
import { usaCarrusel } from './carrusel.js';
import { usaMazo } from './mazo.js';
import { usaFiltro } from './filtro.js';
import { usaAcordeon } from './acordeon.js';
import { usaPestanas } from './pestanas.js';

export const EFECTOS_HISTORIA = ['apila', 'fija', 'destapa'];
const EFECTOS = EFECTOS_HISTORIA.map((e) => [e, t(`historia.${e}`)]);
const IMAN = [['no', t('comun.no')], ['si', t('comun.si')]];
export const MAX_PASOS = 12;

/** ¿Choca con otra cosa que ya coloca a sus hijos? */
const choca = (node) => Boolean(usaMarquesina(node) || usaCarrusel(node) || usaMazo(node) || usaFiltro(node) || usaAcordeon(node) || usaPestanas(node) || node?.styles?.base?.apilar === 'si');
/** Un paso de "fija" o "destapa" = una caja con foto (primer hijo) y texto (segundo). */
export const esPasoHistoria = (h) => h?.type === 'container' && h.children.length >= 2;
export const usaHistoria = (node) => node?.type === 'container' && EFECTOS_HISTORIA.includes(node.animation?.historia?.effect)
  && node.children.length >= 2 && !choca(node);
export const efectoHistoria = (node) => (usaHistoria(node) ? node.animation.historia.effect : '');
export const paginaUsaHistoria = (page) => { let u = false; (function rec(n) { if (usaHistoria(n)) u = true; n.children.forEach(rec); })(page); return u; };

/** Atributo del contenedor en el export: data-hs="efecto|imán" (solo valores de las listas). */
export function atributoHistoria(node) {
  if (!usaHistoria(node)) return '';
  return ` data-hs="${node.animation.historia.effect}|${node.animation.historia.iman === 'si' ? 'si' : 'no'}"`;
}

const MOVIL = 768;

/** CSS del contenedor (solo export y Vista previa: el lienzo no lleva el CSS de animación). */
function css(g, sel, node) {
  if (!usaHistoria(node)) return '';
  const n = Math.min(MAX_PASOS, node.children.length);
  const k = (fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  if (g.effect === 'apila') {
    // cada tarjeta se pega un poco más abajo que la anterior (se ve el borde de las de detrás)
    // Fondo: una tarjeta tapa a la de detrás, así que tiene que ser opaca. Si el paso no trae fondo propio (los de "Foto fija" no
    // lo traen y al cambiar a "Se apilan" los textos se veían todos a la vez; m3nt41, 2026-12-04), toma el de su sección
    // (--hs-fondo lo mide el script; sin script, el del navegador). :where = especificidad 0: el fondo propio del paso manda.
    return '@media (prefers-reduced-motion:no-preference){'
      + `:where(${sel}>*){background-color:var(--hs-fondo,Canvas)}`
      + `${sel}>*{position:sticky;top:calc(var(--hs-arr,0px) + 8vh + var(--hs-k,0) * 22px)}`
      + k((i) => `${sel}>:nth-child(${i + 1}){--hs-k:${i}}`)
      + '}';
  }
  if (g.effect === 'fija') {
    // Ritmo: una pantalla de scroll por paso (con 70 % los pasos pasaban volando; m3nt41 eligió la B de tests/out/comparar-ritmo-fija.html)
    // dos columnas: los textos a la izquierda (una fila cada uno) y todas las fotos en la derecha, en la misma celda, pegadas.
    // El paso no tiene caja propia (display:contents) para que su foto y su texto sean piezas de la cuadrícula.
    return `@media (min-width:${MOVIL + 1}px) and (prefers-reduced-motion:no-preference){`
      + `${sel}{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)!important;grid-template-rows:repeat(${n},auto)!important;column-gap:clamp(32px,5vw,72px)!important;row-gap:0!important;align-items:start!important;flex-direction:initial!important}`
      + `${sel}>*{display:contents!important}`
      + `${sel}>*>:first-child{grid-column:2!important;grid-row:1/-1!important;position:sticky!important;top:calc(var(--hs-arr,0px) + 12vh)!important;height:calc(76vh - var(--hs-arr,0px))!important;width:100%!important;max-width:none!important;margin:0!important;align-self:start!important;object-fit:cover;opacity:0;scale:1.06;transition:opacity .7s ease,scale 1.2s cubic-bezier(.22,1,.36,1)}`
      + `${sel}>*>:nth-child(n+2){grid-column:1!important;min-height:100vh;display:flex!important;flex-direction:column!important;justify-content:center!important;opacity:.25;transition:opacity .5s ease}`
      + k((i) => `${sel}>:nth-child(${i + 1})>:nth-child(n+2){grid-row:${i + 1}!important}`)
      + `${sel}>.on>:first-child,${sel}:not(.hs-js)>:first-child>:first-child{opacity:1;scale:1}`
      + `${sel}>.on>:nth-child(n+2),${sel}:not(.hs-js)>:first-child>:nth-child(n+2){opacity:1}`
      + '}';
  }
  // destapa: el contenedor mide n pantallas; los pasos, en la misma celda y pegados arriba; el script los destapa (clip-path)
  return '@media (scripting:enabled) and (prefers-reduced-motion:no-preference){'
    + `${sel}{display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto!important;gap:0!important;height:calc(${n} * 100svh)!important;flex-direction:initial!important}`
    + `${sel}>*{grid-area:1/1!important;position:sticky!important;top:var(--hs-arr,0px)!important;height:calc(100svh - var(--hs-arr,0px))!important;min-height:0!important;align-self:start!important;margin:0!important;width:100%!important;max-width:none!important;box-sizing:border-box}`
    + `${sel}>:not(:first-child){clip-path:var(--hs-clip,inset(100% 0 0 0))}`
    + `:where(${sel}>*){background-color:var(--hs-fondo,Canvas)}` // el paso que se destapa tapa al de debajo: opaco (como en apila)
    + '}';
}

export default {
  id: 'historia',
  titulo: t('historia.titulo'),
  principal: 'effect',
  defaults: { effect: 'apila', iman: 'no' },
  campos: [
    { key: 'effect', label: t('historia.tipo'), kind: 'select', options: [['', t('anim.ninguno')], ...EFECTOS] },
    { kind: 'nota', cuando: (g, e, nodo) => choca(nodo), texto: t('historia.choca') },
    { kind: 'nota', cuando: (g, e, nodo) => !choca(nodo) && (nodo.children.length < 2 || (e !== 'apila' && !nodo.children.every(esPasoHistoria))), texto: t('historia.sinPasos') },
    { key: 'iman', label: t('historia.iman'), kind: 'select', options: IMAN },
  ],
  css,
};

// Esta función se copia (toString) al .html exportado: NO puede usar nada de fuera.
export function historia() {
  const cajas = [...document.querySelectorAll('[data-hs]')];
  if (!cajas.length) return;
  const reducir = matchMedia('(prefers-reduced-motion:reduce)');
  const tipo = (c) => c.dataset.hs.split('|')[0];
  const conIman = (c) => c.dataset.hs.split('|')[1] === 'si';
  const ancho = () => innerWidth > 768;

  // Alto del navbar pegado (los que tengan data-nav): las historias dejan ese hueco arriba
  const navs = [...document.querySelectorAll('[data-nav]')];
  const medir = () => {
    const h = Math.max(0, ...navs.filter((n) => getComputedStyle(n).position === 'sticky').map((n) => n.offsetHeight + (parseFloat(getComputedStyle(n).top) || 0)));
    cajas.forEach((c) => c.style.setProperty('--hs-arr', h + 'px'));
  };
  medir();
  addEventListener('resize', medir);

  // Fondo de los pasos que se tapan unos a otros (apila, destapa): el primer fondo opaco de sus antepasados (la sección, la
  // página…). Solo se usa si el paso no trae fondo propio (el CSS lo pone con especificidad 0).
  cajas.filter((c) => tipo(c) !== 'fija').forEach((c) => {
    let e = c.parentElement, bg = '';
    while (e && !bg) {
      const b = getComputedStyle(e).backgroundColor;
      if (b && b !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(b)) bg = b;
      e = e.parentElement;
    }
    c.style.setProperty('--hs-fondo', bg || '#fff');
  });

  // Foto fija: se enciende el paso cuyo texto cruza el centro de la pantalla (y con él, su foto)
  cajas.filter((c) => tipo(c) === 'fija').forEach((c) => {
    const pasos = [...c.children];
    const encender = (i) => pasos.forEach((p, k) => p.classList.toggle('on', k === i));
    // Se mide con el scroll (no con IntersectionObserver + rootMargin): dentro de un iframe aislado, como la Vista previa,
    // el navegador ignora el rootMargin y se encendía el paso que apenas asomaba por abajo (m3nt41, 2026-12-04).
    let actual = -1;
    const elegir = () => {
      const centro = innerHeight / 2;
      let mejor = 0, dist = Infinity;
      pasos.forEach((p, k) => {
        const tx = p.children[1]; if (!tx) return;
        const r = tx.getBoundingClientRect();
        const d = r.top <= centro && r.bottom >= centro ? 0 : Math.min(Math.abs(r.top - centro), Math.abs(r.bottom - centro));
        if (d < dist) { dist = d; mejor = k; }
      });
      if (mejor !== actual) { actual = mejor; encender(mejor); }
    };
    let pend = false;
    addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; elegir(); }); } }, { passive: true });
    addEventListener('resize', elegir);
    elegir();
    c.classList.add('hs-js');
  });

  // Foto que se destapa: progreso dentro del contenedor (0 … nº de pasos − 1); el paso i se destapa en el tramo i
  const destapa = cajas.filter((c) => tipo(c) === 'destapa');
  const pintar = () => {
    if (reducir.matches) return;
    destapa.forEach((c) => {
      const pasos = [...c.children];
      const rec = c.offsetHeight - innerHeight;
      if (rec <= 0) return;
      const p = Math.min(1, Math.max(0, -c.getBoundingClientRect().top / rec)) * (pasos.length - 1);
      pasos.forEach((e, i) => {
        if (!i) return;
        const t = Math.min(1, Math.max(0, p - (i - 1)));
        e.style.setProperty('--hs-clip', t >= 1 ? 'none' : `inset(${((1 - t) * 100).toFixed(2)}% 0 0 0)`);
      });
    });
  };
  let pendiente = false;
  if (destapa.length) {
    addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(() => { pendiente = false; pintar(); }); } }, { passive: true });
    addEventListener('resize', pintar);
    reducir.addEventListener('change', pintar);
    pintar();
  }

  // Imán: al parar entre dos pasos, termina de llevarte al más cercano (fuera de la historia, solo a menos de un tercio de
  // pantalla del primero o del último). Solo con ratón.
  const imanes = cajas.filter(conIman);
  if (!imanes.length || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  const arriba = (e) => e.getBoundingClientRect().top + scrollY;
  const puntos = () => {
    const p = [];
    imanes.forEach((c) => {
      const pasos = [...c.children];
      const tp = tipo(c);
      if (tp === 'fija') { if (ancho()) pasos.forEach((x) => { const tx = x.children[1]; if (tx) p.push(arriba(tx) + tx.offsetHeight / 2 - innerHeight / 2); }); }
      else if (tp === 'destapa') { const rec = c.offsetHeight - innerHeight; pasos.forEach((_, i) => p.push(arriba(c) + (rec * i) / Math.max(1, pasos.length - 1))); }
      else { // apila: dónde queda cada tarjeta sin pegar, menos su "top" de pegado
        const cs = getComputedStyle(c);
        const gap = parseFloat(cs.rowGap) || 0;
        let y = arriba(c) + (parseFloat(cs.paddingTop) || 0);
        pasos.forEach((x) => { p.push(y - (parseFloat(getComputedStyle(x).top) || 0)); y += x.offsetHeight + gap; });
      }
    });
    return p;
  };
  let espera = null;
  let asentando = false;
  const asentar = () => {
    if (reducir.matches) return;
    const l = window.__lenis;
    if (l && l.isScrolling === 'smooth' && Math.abs(l.velocity) > 0.5) { espera = setTimeout(asentar, 90); return; } // aún se desliza
    const y = scrollY;
    // Dentro de una historia (entre su primer y su último paso) siempre va al paso más cercano: con una pantalla por paso, el
    // "menos de un tercio de pantalla" dejaba sin imán el tramo del medio (m3nt41, 2026-12-04: "a veces no funciona").
    // Fuera (antes del primero o después del último) solo si está a menos de un tercio de pantalla, para no secuestrar la página.
    let mejor = null;
    const pts = puntos().sort((a, b) => a - b);
    for (const q of pts) if (mejor === null || Math.abs(q - y) < Math.abs(mejor - y)) mejor = q;
    if (mejor === null) return;
    // entre dos pasos seguidos de la misma historia (no más de pantalla y media entre ellos)
    const dentro = pts.some((q, i) => i && pts[i - 1] <= y && y <= q && q - pts[i - 1] < innerHeight * 1.6);
    if (!dentro && Math.abs(mejor - y) >= innerHeight / 3) return;
    if (Math.abs(mejor - y) < 2) return;
    asentando = true;
    clearTimeout(seguro); seguro = setTimeout(listo, 1200); // por si el recorrido se corta y nadie avisa
    if (l && !l.isStopped) l.scrollTo(mejor, { duration: 0.8, easing: (x) => 1 - Math.pow(1 - x, 3), onComplete: listo });
    else { scrollTo({ top: mejor, behavior: 'smooth' }); }
  };
  let seguro = null;
  const listo = () => { asentando = false; clearTimeout(seguro); };
  // Si la rueda interrumpe el recorrido del imán, Lenis lo cancela sin avisar (no llama a onComplete): sin esto el imán
  // se quedaba "asentando" para siempre y ya no volvía a funcionar en toda la página.
  addEventListener('wheel', () => { if (asentando) listo(); }, { passive: true, capture: true });
  addEventListener('scroll', () => { if (asentando) return; clearTimeout(espera); espera = setTimeout(asentar, 150); }, { passive: true });
}

/** Texto del <script> del export (solo viaja si la página tiene alguna historia). */
export const SCRIPT_HISTORIA = `(${historia.toString()})();`;
