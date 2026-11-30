// PASO DE ESCENA: qué hace un hijo directo de una sección con "Escena por scroll" (ver scene.js).
// Datos en node.animation.scenestep = { effect, step, move, distance }
//   effect: 'in' aparece en su paso y se queda · 'out' está desde el inicio y se va en su paso ·
//           'inout' aparece en su paso y se va al llegar el siguiente
//   step: número de paso (1..pasos de la escena). El cambio ocupa la primera mitad de ese tramo de scroll.
//   move: movimiento que acompaña al fundido (nada, subir, bajar, izquierda, derecha o zoom)
//   distance: px del movimiento (o % de zoom)
// RELEVO: si en un mismo paso un hijo SALE y otro hermano ENTRA, el cambio va en secuencia (la 1ª mitad para salir y la
// 2ª para entrar) para que no se vean montados. Sin relevo (p. ej. elementos que se van acumulando) cada uno usa el cambio entero.
// CSS puro sobre --ep (progreso de la escena, lo escribe el motor de scroll) y --n (nº de pasos). La duración del cambio
// dentro de cada tramo la fija la escena padre ("Transición (% del tramo)"); aquí se hornea en el número, igual en escritorio y móvil.
// Las reglas solo valen dentro de una escena (`.sc [data-es] > hijo`): fuera de una escena no hacen nada.
// La opacidad va con !important para que preview y exportado coincidan (la opacidad propia del elemento se ignora).
import { t } from '../i18n/index.js';


// Progreso del cambio del paso j (0..1). `k` = 1 / (fracción del tramo que dura el cambio): con 50 % es 2 (como siempre).
const Q = (j, k = '2') => `clamp(0,calc((var(--ep,0) * var(--n,3) - ${j - 1}) * ${k}),1)`;
// 2ª mitad del cambio del paso j (`k2` = el doble de k): empieza justo cuando la 1ª mitad, Q(j, k2), termina.
const Q2 = (j, k2) => `clamp(0,calc((var(--ep,0) * var(--n,3) - ${j - 1}) * ${k2} - 1),1)`;

/** Número de paso de un "Paso de escena" (falta o inválido = 2). */
const pasoDe = (g) => Math.max(1, Math.round(+g.step || 2));
const entraEn = (g, j) => (g?.effect === 'in' || g?.effect === 'inout') && pasoDe(g) === j;
const saleEn = (g, j) => (g?.effect === 'out' && pasoDe(g) === j) || (g?.effect === 'inout' && pasoDe(g) + 1 === j);

/** ¿En el paso j hay relevo entre los hijos de la escena (uno sale y otro entra)? */
export function hayRelevo(padre, j) {
  const pasos = (padre?.children ?? []).map((h) => h.animation?.scenestep);
  return pasos.some((g) => saleEn(g, j)) && pasos.some((g) => entraEn(g, j));
}

/** Factor k de la escena padre: campo "Transición (% del tramo)" de scene.js. Falta o inválido = 50 % -> '2' (export idéntico al de antes). */
export function factorTransicion(padre) {
  const pct = +padre?.animation?.scene?.transition;
  if (!Number.isFinite(pct) || pct === 50) return '2';
  return String(+(100 / Math.min(80, Math.max(20, pct))).toFixed(4));
}

export default {
  id: 'scenestep',
  titulo: t('anim.paso_de_escena'),
  principal: 'effect',
  defaults: { effect: 'in', step: 2, move: 'up', distance: 40 },
  campos: [
    { key: 'effect', label: t('anim.que_hace'), kind: 'select', options: [['', t('anim.ninguno')], ['in', t('anim.aparece_en_el_paso')], ['out', t('anim.se_va_en_el_paso')], ['inout', t('anim.aparece_y_se_va_en_el_siguiente')]] },
    { key: 'step', label: t('anim.paso'), kind: 'num', step: 1, min: 1 },
    { key: 'move', label: t('anim.movimiento'), kind: 'select', options: [['', t('anim.solo_fundido')], ['up', t('anim.subir')], ['down', t('anim.bajar')], ['left', t('anim.izquierda')], ['right', t('anim.derecha')], ['zoom', t('anim.zoom')]] },
    { key: 'distance', label: t('anim.distancia_px_o_zoom'), kind: 'num', step: 5, min: 0, cuando: (g) => !!g?.move },
  ],

  css(g, sel, node, op = {}) {
    if (!g?.effect) return '';
    const kk = factorTransicion(op.padre);
    const k = pasoDe(g);
    const d = Math.max(0, +(g.distance ?? 40));
    const k2 = String(+(2 * kk).toFixed(4));
    const entrada = (j) => (hayRelevo(op.padre, j) ? Q2(j, k2) : Q(j, kk));
    const salida = (j) => Q(j, hayRelevo(op.padre, j) ? k2 : kk);
    const qi = g.effect === 'out' ? '1' : entrada(k);
    const qo = g.effect === 'out' ? salida(k) : g.effect === 'inout' ? salida(k + 1) : '0';
    // recorrido: llega desde (1-qi)·d y se va hasta -qo·d
    const off = `calc((1 - var(--qi)) * ${d}px - var(--qo) * ${d}px)`;
    const mov = {
      up: `translate:0 ${off}`,
      down: `translate:0 calc(-1 * ${off})`,
      left: `translate:${off} 0`,
      right: `translate:calc(-1 * ${off}) 0`,
      zoom: `scale:calc((1 - (1 - var(--qi)) * ${Math.min(0.9, d / 100)}) * (1 + var(--qo) * ${Math.min(0.9, d / 100)}))`,
    }[g.move] ?? '';
    return `.sc [data-es] > ${sel}{--qi:${qi};--qo:${qo};opacity:calc(var(--qi) * (1 - var(--qo)))!important;${mov}}`;
  },
};
