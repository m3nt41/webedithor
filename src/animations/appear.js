// ANIMACIÓN "AL APARECER": el elemento entra cuando se ve en pantalla (scroll).
// Datos en node.animation.appear = { effect, recorrido, duration, delay, ease, distance }

import { t } from '../i18n/index.js';
import { EFECTOS, camposComunes, campoDisparo, campoRecorrido, CAPA_LISTA, animEntrada, cargaInmediata, curva, curvaFundido, duracion, pideAncho, esTextoSuelto, DEF_CURVA } from './base.js';

export default {
  id: 'appear',
  titulo: t('anim.al_aparecer'),
  principal: 'effect', // campo que enciende/apaga el grupo ('' = apagado)
  defaults: { effect: 'up', trigger: 'scroll', duration: 0.8, delay: 0, ease: 'suave', ...DEF_CURVA, distance: 40, angle: -90 },
  campos: [{ key: 'effect', label: t('anim.efecto'), kind: 'select', options: EFECTOS }, campoRecorrido, campoDisparo, ...camposComunes],

  /** CSS del grupo para el selector `sel` (la clase .in la pone el script al hacer scroll). */
  css(a, sel, nodo) {
    if (!a?.effect) return '';
    const d = duracion(a, 0.8);
    const de = a.delay ?? 0;
    const ancho = pideAncho(a);
    // "Todo su ancho" en un título o párrafo suelto: no se mueve, solo se funde (regla del texto en CLAUDE.md)
    const efecto = ancho && esTextoSuelto(nodo) ? 'fade' : a.effect;
    const distancia = ancho ? '100%' : `${a.distance ?? 40}px`;
    const anim = animEntrada(efecto, d, curva(a), `${de}s`, a);
    if (ancho && efecto !== 'fade' && !cargaInmediata(a)) {
      // Mientras espera, SOLO el fundido: si ya estuviera desplazada su ancho, el detector de "entró en pantalla"
      // (IntersectionObserver, que mide la caja movida) no la vería al borde de la pantalla. El movimiento empieza con .in.
      return `${sel}{--ad:${distancia};${CAPA_LISTA};animation:a-fade ${d}s ${curvaFundido(a)} ${de}s backwards paused}
${sel}.in{animation:${anim};animation-play-state:running}`;
    }
    const capa = ancho && efecto !== 'fade' ? `${CAPA_LISTA};` : ''; // "Al cargar la página" con Todo su ancho
    const base = `${sel}{--ad:${distancia};${capa}--ar:${a.angle ?? -90}deg;animation:${anim}}`;
    return cargaInmediata(a) ? base : `${base}\n${sel}.in{animation-play-state:running}`;
  },
};
