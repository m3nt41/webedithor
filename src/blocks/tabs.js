// BLOQUE PESTAÑAS. Fase C de la IA (2026-12-03).
// Cada "Pestaña" es una caja: su PRIMER hijo es el nombre del botón (en la página exportada no se ve dentro del panel:
// ya está en la barra) y el resto, el contenido. Es lo que pide animations/pestanas.js. Todas se llaman igual
// ("Pestaña") para que el plan de la IA las vea como una lista y pueda poner cuantas quiera (core/molde.js).

import { t as tr } from '../i18n/index.js';
import { n, texto, columna, seccion, tit, cuerpo, imagen, placeholder, fondoModo } from './util.js';
import { MODOS, colorPh, padSeccion, ANCHO_TEXTO, LEAD } from './tema.js';

const nombre = (t) => texto(t, {}, {}, 'Nombre');

/** Pestaña de solo texto: título y un párrafo. */
const deTexto = (m, nom, t, txt) =>
  columna('Pestaña', { gap: '12px' }, [nombre(nom), tit(3, t), texto(txt, { ...LEAD.d, color: m.sec }, LEAD.m, 'Texto')]);

/** Pestaña con foto: texto a la izquierda y foto a la derecha (en el teléfono, una debajo de otra). */
const conFoto = (m, i, nom, t, txt) =>
  columna('Pestaña', { gap: '0' }, [
    nombre(nom),
    n('container', {
      name: 'Contenido',
      styles: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', alignItems: 'center' },
      mobile: { gridTemplateColumns: '1fr', gap: '24px' },
      children: [
        columna('Textos', { gap: '12px' }, [tit(3, t), cuerpo(txt, m)]),
        imagen(placeholder(800, 600, colorPh(i), nom), nom, { aspectRatio: '4 / 3', objectFit: 'cover' }, 'Foto'),
      ],
    }),
  ]);

const caja = (efecto, hijos, extra = {}) => {
  const c = n('container', { name: 'Pestañas', styles: { display: 'flex', flexDirection: 'column', gap: '32px', width: '100%', ...extra }, children: hijos });
  c.animation = { pestanas: { effect: efecto, vel: 'medio' } };
  return c;
};

export default {
  id: 'tabs',
  label: tr('bloque.pestanas'),
  variants: {
    linea: { label: tr('bloque.pestanasLinea'), crear: () => {
      const m = MODOS.claro;
      return seccion('Pestañas', { gap: '40px', padding: padSeccion(ANCHO_TEXTO), ...fondoModo(m) }, [
        tit(2, 'Cómo trabajamos', { textAlign: 'center' }),
        caja('linea', [
          deTexto(m, 'Idea', 'Empezamos por escuchar', 'Una charla corta para entender qué quieres contar y a quién.'),
          deTexto(m, 'Diseño', 'Lo dibujamos contigo', 'Te enseñamos una propuesta y la ajustamos hasta que te guste.'),
          deTexto(m, 'Entrega', 'Lista para publicar', 'Recibes tu página en un solo archivo, lista para subir.'),
        ]),
      ]);
    } },

    foto: { label: tr('bloque.pestanasFoto'), crear: () => {
      const m = MODOS.oscuro;
      return seccion('Pestañas', { gap: '48px', ...fondoModo(m) }, [
        tit(2, 'Lo que ofrecemos', { textAlign: 'center' }),
        caja('pildoras', [
          conFoto(m, 0, 'Diseño', 'Una imagen que se recuerda', 'Colores, letras y fotos que hablan de tu marca.'),
          conFoto(m, 1, 'Web', 'Páginas rápidas', 'Cargan al instante y se ven bien en cualquier pantalla.'),
          conFoto(m, 2, 'Contenido', 'Textos con intención', 'Escribimos lo justo para que te entiendan y te escriban.'),
        ]),
      ]);
    } },
  },
};
