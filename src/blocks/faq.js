// BLOQUE PREGUNTAS (acordeón). Fase C de la IA (2026-12-03).
// Cada "Pregunta" es una caja con la pregunta (título H3) primero y la respuesta (texto) después: es lo que pide
// animations/acordeon.js. Todas se llaman igual ("Pregunta") para que el plan de la IA las vea como una lista
// y pueda poner cuantas quiera (core/molde.js).

import { t as tr } from '../i18n/index.js';
import { n, columna, seccion, tit, cuerpo, fondoModo } from './util.js';
import { MODOS, padSeccion, ANCHO_TEXTO } from './tema.js';

const pregunta = (m, p, r) =>
  columna('Pregunta', { gap: '10px', padding: '22px 0', borderBottom: `1px solid ${m.linea}` }, [
    tit(3, p, {}, {}, 'Pregunta'),
    cuerpo(r, m, {}, 'Respuesta'),
  ]);

const PREGUNTAS = [
  ['¿Cuánto tarda?', 'Depende del proyecto; casi siempre entre una y dos semanas.'],
  ['¿Qué necesito para empezar?', 'Tus textos, tu logo y unas fotos. Si no los tienes, te ayudamos.'],
  ['¿Puedo cambiarla después?', 'Sí. La página es tuya y se puede editar cuando quieras.'],
];

/** Sección entera. icono: flecha | mas (el del acordeón). */
const bloque = (m, titulo, icono) => {
  const lista = n('container', {
    name: 'Preguntas',
    styles: { display: 'flex', flexDirection: 'column', borderTop: `1px solid ${m.linea}` },
    children: PREGUNTAS.map(([p, r]) => pregunta(m, p, r)),
  });
  lista.animation = { acordeon: { effect: 'una', primera: 'si', icono, vel: 'medio' } };
  return seccion('Preguntas', { gap: '40px', padding: padSeccion(ANCHO_TEXTO), ...fondoModo(m) }, [
    tit(2, titulo, { textAlign: 'center' }),
    lista,
  ]);
};

export default {
  ancla: 'preguntas',
  id: 'faq',
  label: tr('bloque.preguntas'),
  variants: {
    claro: { label: tr('bloque.claro'), crear: () => bloque(MODOS.claro, 'Preguntas frecuentes', 'flecha') },
    oscuro: { label: tr('bloque.oscuro'), crear: () => bloque(MODOS.oscuro, 'Dudas comunes', 'mas') },
  },
};
