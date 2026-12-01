// EFECTOS RECOMENDADOS para un botón o enlace: los tres que todo control debería tener (hover, presionar y foco de teclado),
// discretos y sin mover el texto. Fuentes y motivos: docs/practicas-animacion.md. Lógica pura (la usan store.js y los tests).
import { sinCaja } from './base.js';
import hover from './hover.js';
import press from './press.js';
import focus from './focus.js';

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** { hover, press, focus } para ese botón: con caja, Tinte y Encoger (0.98); sin caja, Subrayado y Oscurecer (nada se escala). */
export function efectosRecomendados(node) {
  const est = node?.styles?.base || {};
  const libre = sinCaja(node);
  // el anillo, del color del botón (o de su letra si no tiene fondo liso)
  const color = [est.background, est.backgroundColor, est.color].map((c) => String(c ?? '').trim()).find((c) => HEX.test(c)) ?? focus.defaults.color;
  return {
    hover: { ...hover.defaults, effect: libre ? 'underline' : 'tint', duration: libre ? 0.2 : 0.15 },
    press: { ...press.defaults, effect: libre ? 'dim' : 'shrink' },
    focus: { ...focus.defaults, effect: 'ring', color },
  };
}
