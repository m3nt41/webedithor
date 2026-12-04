// CASCADA ENTRE HIJOS: los elementos de un contenedor/sección entran uno tras otro.
// CSS puro: cada hijo recibe su animación con un retraso = retraso + posición × cascada
// (se escribe una regla :nth-child(k) por hijo; el editor conoce cuántos hay al exportar).
// Los hijos que ya tienen su propia animación de entrada (Al aparecer / texto) se respetan
// y NO entran en la cascada.
// Datos en node.animation.stagger = { effect, recorrido, trigger, duration, delay, step, ease, distance, angle }

import { t } from '../i18n/index.js';
import { estadosEntrada } from './variants.js';
import { EFECTOS, camposComunes, campoDisparo, campoRecorrido, CAPA_LISTA, animEntrada, cargaInmediata, curva, duracion, pideAncho, esTextoSuelto, DEF_CURVA } from './base.js';

// Incluye los estados "al cargar"/"al entrar" (variants): llevan su propio `animation` y la regla
// `:nth-child` de la cascada (más específica) se lo pisaría.
const tieneEntradaPropia = (n) => Boolean(n.animation?.appear?.effect || n.animation?.text?.mode || estadosEntrada(n).length);

export default {
  id: 'stagger',
  titulo: t('anim.cascada_de_hijos'),
  principal: 'effect',
  defaults: { effect: 'up', trigger: 'scroll', duration: 0.7, delay: 0, step: 0.12, ease: 'suave', ...DEF_CURVA, distance: 40, angle: -90 },
  campos: [
    { key: 'effect', label: t('anim.efecto'), kind: 'select', options: EFECTOS },
    campoRecorrido,
    campoDisparo,
    { key: 'step', label: t('anim.cascada_entre_hijos_s'), kind: 'num', step: 0.01, min: 0 },
    ...camposComunes,
  ],

  /** `nodo` = el contenedor; sus hijos deciden qué reglas :nth-child se escriben. */
  css(s, sel, nodo) {
    if (!s?.effect || !nodo?.children?.length) return '';
    const d = duracion(s, 0.7);
    const de = s.delay ?? 0;
    const paso = s.step ?? 0.12;
    const carga = cargaInmediata(s);
    // "Todo su ancho": cada hijo entra desde su propio ancho; los títulos y párrafos sueltos solo se funden.
    // (Aquí el detector mira el contenedor, que no se mueve: los hijos pueden esperar ya desplazados.)
    const ancho = pideAncho(s);
    const reglas = [];
    const corriendo = [];
    nodo.children.forEach((h, k) => {
      if (tieneEntradaPropia(h)) return; // su animación manda
      const hijo = `${sel} > :nth-child(${k + 1})`;
      const efecto = ancho && esTextoSuelto(h) ? 'fade' : s.effect;
      const anim = animEntrada(efecto, d, curva(s), `calc(${de}s + ${k}*${paso}s)`, s);
      reglas.push(`${hijo}{--ad:${ancho ? '100%' : `${s.distance ?? 40}px`};${ancho && efecto !== 'fade' ? `${CAPA_LISTA};` : ''}--ar:${s.angle ?? -90}deg;animation:${anim}}`);
      corriendo.push(`${sel}.in > :nth-child(${k + 1})`);
    });
    if (!reglas.length) return '';
    return carga ? reglas.join('\n') : `${reglas.join('\n')}\n${corriendo.join(',')}{animation-play-state:running}`;
  },
};
