// CASCADA ENTRE HIJOS: los elementos de un contenedor/sección entran uno tras otro.
// CSS puro: cada hijo recibe su animación con un retraso = retraso + posición × cascada
// (se escribe una regla :nth-child(k) por hijo; el editor conoce cuántos hay al exportar).
// Los hijos que ya tienen su propia animación de entrada (Al aparecer / texto) se respetan
// y NO entran en la cascada.
// Datos en node.animation.stagger = { effect, recorrido, orden, trigger, duration, delay, step, ease, distance, angle }

import { t } from '../i18n/index.js';
import { estadosEntrada } from './variants.js';
import { porColumnas, trenFila, MOVIL_MAX } from './tren.js';
import { EFECTOS, camposComunes, campoDisparo, campoRecorrido, CAPA_LISTA, animEntrada, cargaInmediata, curva, duracion, pideAncho, esTextoSuelto, DEF_CURVA } from './base.js';

// Incluye los estados "al cargar"/"al entrar" (variants): llevan su propio `animation` y la regla
// `:nth-child` de la cascada (más específica) se lo pisaría.
export const tieneEntradaPropia = (n) => Boolean(n.animation?.appear?.effect || n.animation?.text?.mode || estadosEntrada(n).length);

export default {
  id: 'stagger',
  titulo: t('anim.cascada_de_hijos'),
  principal: 'effect',
  defaults: { effect: 'up', trigger: 'scroll', duration: 0.7, delay: 0, step: 0.12, ease: 'suave', ...DEF_CURVA, distance: 40, angle: -90 },
  campos: [
    { key: 'effect', label: t('anim.efecto'), kind: 'select', options: EFECTOS },
    campoRecorrido,
    // Solo pinta algo desde la IZQUIERDA con "Todo su ancho": desde la derecha, el orden de la página ya es "en tren".
    { key: 'orden', label: t('anim.orden'), kind: 'select', options: [['', t('anim.orden_tren')], ['pagina', t('anim.orden_pagina')]],
      cuando: (g, efecto) => efecto === 'left' && g.recorrido === 'ancho' },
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
    // "En tren" (por defecto desde la izquierda con Todo su ancho): en cada FILA sale primero la que va delante (la de la derecha),
    // así las de detrás siempre van más atrasadas y no se pisan. Las filas, de arriba abajo. En el teléfono, con sus columnas.
    const tren = ancho && s.effect === 'left' && s.orden !== 'pagina';
    const total = nodo.children.length;
    const cols = tren ? porColumnas(nodo) : null;
    const turno = (k, n) => (n === 1 ? k : trenFila(k, n, total)); // una columna: de arriba abajo
    const movil = [];
    const reglas = [];
    const corriendo = [];
    nodo.children.forEach((h, k) => {
      if (tieneEntradaPropia(h)) return; // su animación manda
      const hijo = `${sel} > :nth-child(${k + 1})`;
      const efecto = ancho && esTextoSuelto(h) ? 'fade' : s.effect;
      const i = tren ? turno(k, cols.base) : k;
      const anim = animEntrada(efecto, d, curva(s), `calc(${de}s + ${i}*${paso}s)`, s);
      if (tren && cols.movil !== cols.base) { // en el teléfono cambian las columnas: solo cambia el retraso
        const r = `calc(${de}s + ${turno(k, cols.movil)}*${paso}s)`;
        movil.push(`${hijo}{animation-delay:${efecto === 'fade' ? r : `${r},${r}`}}`);
      }
      reglas.push(`${hijo}{--ad:${ancho ? '100%' : `${s.distance ?? 40}px`};${ancho && efecto !== 'fade' ? `${CAPA_LISTA};` : ''}--ar:${s.angle ?? -90}deg;animation:${anim}}`);
      corriendo.push(`${sel}.in > :nth-child(${k + 1})`);
    });
    if (!reglas.length) return '';
    if (movil.length) reglas.push(`@media (max-width:${MOVIL_MAX}px){${movil.join('')}}`);
    return carga ? reglas.join('\n') : `${reglas.join('\n')}\n${corriendo.join(',')}{animation-play-state:running}`;
  },
};
