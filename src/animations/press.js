// ANIMACIÓN "AL PRESIONAR": mientras se mantiene el clic / el toque (:active). CSS puro.
// Datos en node.animation.press = { effect, duration, ease }

import { t } from '../i18n/index.js';
import { EASES, camposCurva, sinSpring, filtroConReposo } from './base.js';

const EFECTOS = [
  ['', t('anim.ninguno')],
  ['shrink', t('anim.encoger')],
  ['sink', t('anim.hundir')],
  ['grow', t('anim.agrandar')],
  ['dim', t('anim.oscurecer')],
  ['bright', t('anim.aclarar')],
];

const ESCALA = { shrink: '.98', grow: '1.03', sink: '.985' };

/** Qué cambia al presionar. m.capa: hay capa, y es ella la que se escala.
 *  Devuelve { nodo, capa } (declaraciones del nodo y de su capa). */
export function declaraPress(p, node, m) {
  if (p?.effect === 'dim') return { nodo: filtroConReposo(node, 'brightness(.88)') };
  if (p?.effect === 'bright') return { nodo: filtroConReposo(node, 'brightness(1.12)') };
  const esc = ESCALA[p?.effect];
  if (!esc) return null;
  const hunde = p.effect === 'sink';
  if (m.capa) return { nodo: hunde ? 'transform:translateY(2px)' : '', capa: `transform:scale(${esc})` };
  return { nodo: `transform:${hunde ? 'translateY(2px) ' : ''}scale(${esc})` };
}

export default {
  id: 'press',
  estado: true, // se ve siempre en el preview (como hover)
  titulo: t('anim.al_presionar'),
  principal: 'effect',
  defaults: { effect: 'shrink', duration: 0.12, ease: 'suave' },
  campos: [
    { key: 'effect', label: t('anim.efecto'), kind: 'select', options: EFECTOS },
    { key: 'duration', label: t('anim.duracion_s'), kind: 'num', step: 0.05, min: 0.05, cuando: sinSpring },
    { key: 'ease', label: t('anim.curva'), kind: 'select', options: EASES },
    ...camposCurva,
  ],
  // el CSS lo arma estados.js (después de hover: si se mantiene el clic con el mouse encima, gana presionar)
};
