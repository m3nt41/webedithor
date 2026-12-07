// ORDEN DE LA PESTAÑA ANIMACIÓN: qué va al final y qué va dentro de «Ajustes finos». No esconde nada.
// Hasta 2026-12-07 esto era core/modo.js: el modo Esencial ESCONDÍA estas cosas y el Completo las enseñaba. m3nt41 decidió
// quitar el interruptor: lo de "segunda fila" pasa de esconderse a ORDENARSE (lo raro al final, lo fino plegado).
// No toca la página: el JSON, el export y la Vista previa no cambian. Sin DOM: se prueba en Node.

/** Grupos de animación enteros que van al final, en «Más efectos», como «+ Nombre» (si no están puestos). */
export const GRUPOS_MAS = new Set([
  'variants', // Estados
  'scrolllink', // Ligado al scroll
]);

/** Opciones de un select que van al final de la lista, en un apartado «Más efectos»: { grupo: { campo: [valores] } };
 *  '*' = en todos los grupos. */
const ENTRADAS_MAS = ['zoom', 'blur', 'flip', 'rotate'];
const OPCIONES_MAS = {
  '*': { ease: ['bezier', 'springreal'] },
  appear: { effect: ENTRADAS_MAS },
  stagger: { effect: ENTRADAS_MAS },
  text: { mode: ['chars'], effect: ['up', 'down', 'left', 'right', ...ENTRADAS_MAS] },
  hover: { effect: ['grow', 'shrink', 'tilt', 'glow', 'bright', 'bgrow'] },
  drag: { effect: ['libre'] },
  mazo: { effect: ['abanico'] },
  tresd: { effect: ['fija', 'scroll', 'entra'] },
};

/** ¿La opción `valor` del select `campo` del grupo va en «Más efectos» (al final de la lista)? */
export const opcionRara = (grupo, campo, valor) => !!(OPCIONES_MAS['*'][campo]?.includes(valor) || OPCIONES_MAS[grupo]?.[campo]?.includes(valor));

/** Campos que van dentro de «Ajustes finos ▸» de su tarjeta (los tiempos en segundos, la curva y sus números, la distancia…).
 *  Velocidad, Empieza después y Separación tienen arriba su mando sencillo (animations/recetas.js, TIEMPOS). */
const FINOS = ['duration', 'delay', 'ease', 'bx1', 'by1', 'bx2', 'by2', 'stiffness', 'damping', 'mass', 'distance', 'angle'];
const FINOS_GRUPO = {
  hover: ['textoFijo'],
  stagger: ['orden', 'step'],
  text: ['stagger'],
};
export const campoFino = (grupo, campo) => FINOS.includes(campo) || !!FINOS_GRUPO[grupo]?.includes(campo);
