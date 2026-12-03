// BLOQUE TESTIMONIOS

import { t as tr } from '../i18n/index.js';
import { n, texto, imagen, placeholder, columna, seccion, tit, cuerpo, pequeno, etiqueta, icono, fondoModo } from './util.js';
import { MODOS, CITA, FUENTE, RADIO, tarjetaTema, colorPh } from './tema.js';

const GRID = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '24px' };
const cabecera = (t) => tit(2, t, { textAlign: 'center' });

const opinion = (m, cita, autor, rol) =>
  columna('Testimonio', tarjetaTema(m, { gap: '24px' }), [
    texto(`“${cita}”`, { ...CITA.d, fontSize: '22px', lineHeight: '1.45' }, { fontSize: '20px' }, 'Cita'),
    columna('Autor', { gap: '2px', borderTop: `1px solid ${m.linea}`, paddingTop: '16px' }, [
      texto(autor, { fontWeight: '500' }, {}, 'Nombre'),
      pequeno(rol, m, {}, 'Cargo'),
    ]),
  ]);

export default {
  id: 'testimonials',
  label: tr('bloque.testimonios'),
  variants: {
    tarjetas: { label: tr('bloque.tarjetas'), crear: () => {
      const m = MODOS.claro;
      return seccion('Testimonios', { gap: '56px', ...fondoModo(m) }, [
        cabecera('Lo que dicen de nosotros'),
        n('container', { name: 'Grid', styles: GRID, children: [
          opinion(m, 'Quedó mejor de lo que imaginaba. Súper rápido.', 'Ana Mora', 'Dueña de cafetería'),
          opinion(m, 'Mis clientes ahora me escriben directo por WhatsApp.', 'Luis Rojas', 'Fotógrafo'),
          opinion(m, 'Se ve profesional y carga volando en el celular.', 'Sofía Vega', 'Estilista'),
        ] }),
      ]);
    } },

    cita: { label: tr('bloque.cita_grande'), crear: () => {
      const m = MODOS.claro2;
      return seccion('Testimonio', { gap: '28px', alignItems: 'center', textAlign: 'center', ...fondoModo(m) }, [
        texto('“Pasamos de tener una página olvidada a recibir clientes cada semana.”', { ...CITA.d, maxWidth: '24ch' }, CITA.m, 'Cita'),
        etiqueta('Carla Jiménez · Directora, Estudio Aurora', m, {}, 'Autor'),
      ]);
    } },

    avatares: { label: tr('bloque.con_foto'), crear: () => {
      const m = MODOS.claro;
      const persona = (i, cita, nombre) =>
        columna('Testimonio', { gap: '16px', alignItems: 'center', textAlign: 'center', padding: '24px' }, [
          imagen(placeholder(160, 160, colorPh(i), nombre[0]), nombre, { width: '80px', height: '80px', objectFit: 'cover' }, 'Foto'),
          cuerpo(`“${cita}”`, m, {}, 'Cita'),
          texto(nombre, { fontWeight: '500' }, {}, 'Nombre'),
        ]);
      return seccion('Testimonios', { gap: '56px', ...fondoModo(m) }, [
        cabecera('Clientes felices'),
        n('container', { name: 'Grid', styles: GRID, children: [
          persona(0, 'Atención de primera.', 'María León'),
          persona(1, 'Entregaron antes de lo prometido.', 'Pablo Soto'),
          persona(2, 'Lo recomiendo sin dudar.', 'Daniela Cruz'),
        ] }),
      ]);
    } },

    // Con NOTA (como los locales que enseñan su 4,8 de Google): título a la izquierda, la nota grande a la derecha y
    // opiniones con estrellas y de dónde salen. Que se vean reales: nombre de pila y fuente.
    nota: { label: tr('bloque.conNota'), crear: () => {
      const m = MODOS.oscuro;
      const op = (cita, autor) => columna('Opinión', { gap: '16px', padding: '28px', borderRadius: RADIO.tarjeta, border: `1px solid ${m.linea}` }, [
        // estrellas = iconos (no son texto que rellenar); para quitar una, bórrala en Capas
        n('container', { name: 'Estrellas', styles: { display: 'flex', gap: '3px', color: m.etiqueta }, children: [1, 2, 3, 4, 5].map(() => icono('star', { width: '15px', height: '15px' }, 'Estrella')) }),
        texto(`“${cita}”`, { fontFamily: FUENTE.titulo, fontWeight: '400', fontSize: '24px', lineHeight: '1.3', color: m.fg }, { fontSize: '21px' }, 'Cita'),
        pequeno(autor, m, {}, 'Autor'),
      ]);
      return seccion('Testimonios', { gap: '56px', ...fondoModo(m) }, [
        n('container', { name: 'Cabecera', styles: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '24px', flexWrap: 'wrap' }, children: [
          tit(2, 'Lo que dicen en el barrio'),
          n('container', { name: 'Nota', styles: { display: 'flex', alignItems: 'baseline', gap: '12px' }, children: [
            texto('4,8', { fontFamily: FUENTE.titulo, fontWeight: '400', fontSize: '72px', lineHeight: '1', color: m.fg }, { fontSize: '56px' }, 'Nota'),
            pequeno('de 5 · 320 opiniones en Google', m, {}, 'Fuente'),
          ] }),
        ] }),
        n('container', { name: 'Grid', styles: GRID, children: [
          op('El flat white más rico de San José y un sitio donde da gusto quedarse.', 'Andrea · Google'),
          op('Me explicaron cada origen sin pizca de postureo. Volví con mi bolsa.', 'Diego · Google'),
          op('El brunch del domingo vale la espera. Reserva antes.', 'Mariela · Google'),
        ] }),
      ]);
    } },

    oscuro: { label: tr('bloque.oscuro'), crear: () => {
      const m = MODOS.oscuro;
      return seccion('Testimonios', { gap: '56px', ...fondoModo(m) }, [
        cabecera('Opiniones'),
        n('container', { name: 'Grid', styles: GRID, children: [
          opinion(m, 'Una experiencia impecable de principio a fin.', 'Marco Díaz', 'Emprendedor'),
          opinion(m, 'Entendieron justo lo que quería transmitir.', 'Elena Pérez', 'Abogada'),
        ] }),
      ]);
    } },
  },
};
