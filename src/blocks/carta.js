// BLOQUE CARTA: la lista de precios del negocio (como la carta de Dishoom), al lado de una foto alta.
// Grupos ("Servicios", "Extras") con sus elementos: nombre, descripción y precio. Cuántos grupos y platos, lo decide
// quien la llena (en el plan de la IA son listas). Debajo, reservar y descargar la carta completa.

import { t } from '../i18n/index.js';
import { n, texto, boton, imagen, placeholder, columna, tit, pequeno, etiqueta, fondoModo } from './util.js';
import { MODOS, FUENTE, ETIQUETA, RADIO, botonTema, colorPh, lado, ANCHO, AIRE } from './tema.js';

const plato = (m, nombre, desc, precio) =>
  n('container', { name: 'Plato', styles: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '16px', padding: '12px 0', borderBottom: `1px solid ${m.linea}` }, children: [
    columna('Nombre y detalle', { gap: '2px' }, [
      texto(nombre, { fontWeight: '600', color: m.fg }, {}, 'Nombre'),
      pequeno(desc, m, {}, 'Descripción'),
    ]),
    texto(precio, { fontFamily: FUENTE.titulo, fontWeight: '400', fontSize: '22px', whiteSpace: 'nowrap', color: m.fg }, {}, 'Precio'),
  ] });

const grupo = (m, nombre, platos) => columna('Grupo', { gap: '0' }, [
  texto(nombre, { ...ETIQUETA.d, color: m.sec, paddingBottom: '10px', borderBottom: `1px solid ${m.linea}` }, {}, 'Nombre del grupo'),
  ...platos.map((p) => plato(m, ...p)),
]);

const bloque = (m) => n('section', {
  name: 'Carta',
  styles: { display: 'grid', gridTemplateColumns: '1fr 1.25fr', gap: '72px', alignItems: 'start', padding: `${AIRE.d} ${lado(ANCHO)}`, ...fondoModo(m) },
  mobile: { gridTemplateColumns: '1fr', gap: '40px', padding: `${AIRE.m} 20px` },
  children: [
    imagen(placeholder(900, 1125, colorPh(1), 'Tu foto'), 'Foto', { aspectRatio: '4 / 5', objectFit: 'cover', borderRadius: RADIO.tarjeta, position: 'sticky', top: '112px' }, 'Foto', { position: 'static' }), // la foto acompaña mientras se lee la carta
    columna('Carta', { gap: '40px' }, [
      columna('Cabecera', { gap: '14px' }, [
        etiqueta('Precios', m),
        tit(2, 'Lo que ofrecemos y cuánto cuesta'),
      ]),
      columna('Grupos', { gap: '32px' }, [
        grupo(m, 'Servicios', [['Servicio principal', 'Qué incluye, en una línea', '$25'], ['Segundo servicio', 'Cuánto dura y para quién es', '$40'], ['Tercer servicio', 'Lo que lo hace distinto', '$60']]),
        grupo(m, 'Extras', [['Primer extra', 'Se suma a cualquier servicio', '$10'], ['Segundo extra', 'Solo con cita previa', '$15']]),
      ]),
      n('container', { name: 'Botones', styles: { display: 'flex', gap: '12px', flexWrap: 'wrap' }, children: [
        boton('Reservar', '#contacto', botonTema(m, 'm'), 'Botón'),
        boton('Descargar los precios', '#', botonTema(m, 'm', 'secundario'), 'Botón secundario'),
      ] }),
    ]),
  ],
});

export default {
  id: 'carta',
  ancla: 'carta',
  label: t('bloque.carta'),
  variants: {
    claro: { label: t('bloque.claro'), crear: () => bloque(MODOS.claro2) },
    oscuro: { label: t('bloque.oscuro'), crear: () => bloque(MODOS.oscuro) },
  },
};
