// ANIMACIÓN "AL ENFOCAR": cuando se llega con el teclado (:focus-visible). CSS puro.
// Solo tiene sentido en botones (enlaces), que son lo enfocable de la página.
// Datos en node.animation.focus = { effect, duration, ease, color }

import { t } from '../i18n/index.js';
import { EASES, camposCurva, sinSpring, DEF_CURVA, modoSombra, filtroConReposo, conAlfa } from './base.js';

const EFECTOS = [
  ['', t('anim.ninguno')],
  ['ring', t('anim.anillo')],
  ['glow', t('anim.resplandor')],
  ['grow', t('anim.agrandar')],
  ['bright', t('anim.aclarar')],
];

/** Qué cambia al enfocar (ver declaraPress). */
export function declaraFocus(f, node, m) {
  const c = f?.color || '#7c5cff';
  if (f?.effect === 'ring') return { nodo: `outline:3px solid ${c};outline-offset:4px` };
  if (f?.effect === 'bright') return { nodo: filtroConReposo(node, 'brightness(1.12)') };
  if (f?.effect === 'grow') return m.capa ? { capa: 'transform:scale(1.03)' } : { nodo: 'transform:scale(1.03)' };
  if (f?.effect !== 'glow') return null;
  // sin caja visible (ver modoSombra): con texto text-shadow, sin texto drop-shadow; el halo de 4px se aproxima con un 2º drop-shadow
  const modo = modoSombra(node);
  if (modo === 'texto') return { nodo: `outline:0;text-shadow:0 0 3px ${c},0 0 10px ${c}` };
  if (modo) return { nodo: `outline:0;filter:drop-shadow(0 0 3px ${c}) drop-shadow(0 0 10px ${c})` };
  const halo = `box-shadow:0 0 0 4px ${conAlfa(c, 35)},0 6px 28px ${conAlfa(c, 55)}`;
  return m.capa ? { nodo: 'outline:0', capa: halo } : { nodo: `outline:0;${halo}` };
}

export default {
  id: 'focus',
  estado: true,
  titulo: t('anim.al_enfocar_teclado'),
  principal: 'effect',
  defaults: { effect: 'ring', duration: 0.2, ease: 'suave', ...DEF_CURVA, color: '#7c5cff' },
  campos: [
    { key: 'effect', label: t('anim.efecto'), kind: 'select', options: EFECTOS },
    { key: 'duration', label: t('anim.duracion_s'), kind: 'num', step: 0.05, min: 0.05, cuando: sinSpring },
    { key: 'ease', label: t('anim.curva'), kind: 'select', options: EASES },
    ...camposCurva,
    { key: 'color', label: t('anim.color'), kind: 'color', cuando: (g, efecto) => efecto === 'ring' || efecto === 'glow' },
  ],
  // el CSS lo arma estados.js
};
