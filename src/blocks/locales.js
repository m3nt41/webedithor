// BLOQUE LOCALES: dónde estás y cuándo abres (como % Arabica o Dishoom). Una tarjeta por local: foto, nombre,
// dirección, horario por días y dos botones (Cómo llegar → Google Maps, Escribir → WhatsApp).
// Locales y filas del horario son listas: pon uno o varios.

import { t } from '../i18n/index.js';
import { n, texto, boton, imagen, placeholder, columna, tit, pequeno, etiqueta, fondoModo } from './util.js';
import { MODOS, FUENTE, RADIO, botonTema, colorPh, lado, ANCHO, AIRE } from './tema.js';

const mapa = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

const fila = (m, dias, horas) => n('container', { name: 'Horario', styles: { display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '6px 0', borderBottom: `1px solid ${m.linea}`, fontSize: '14px' }, children: [
  texto(dias, { color: m.fg }, {}, 'Días'),
  texto(horas, { color: m.fg, textAlign: 'right' }, {}, 'Horas'),
] });

const local = (m, i, nombre, direccion, horario) => n('container', {
  name: 'Local',
  styles: { display: 'grid', gridTemplateColumns: '1fr 1.2fr', overflow: 'hidden', borderRadius: RADIO.tarjeta, background: m.tarjeta, border: `1px solid ${m.linea}` },
  mobile: { gridTemplateColumns: '1fr' },
  children: [
    imagen(placeholder(700, 800, colorPh(i), nombre), `Local de ${nombre}`, { height: '100%', minHeight: '240px', objectFit: 'cover', borderRadius: '0' }, 'Foto'),
    columna('Datos', { gap: '0', padding: '28px' }, [
      texto(nombre, { fontFamily: FUENTE.titulo, fontWeight: '400', fontSize: '32px', lineHeight: '1.1', color: m.fg }, { fontSize: '28px' }, 'Nombre'),
      pequeno(direccion, m, { margin: '6px 0 18px' }, 'Dirección'),
      columna('Horarios', { gap: '0', marginBottom: '22px' }, horario.map(([d, h]) => fila(m, d, h))),
      n('container', { name: 'Botones', styles: { display: 'flex', gap: '8px', flexWrap: 'wrap' }, children: [
        boton('Cómo llegar', mapa(`${nombre} ${direccion}`), botonTema(m, 's'), 'Botón'),
        boton('Escribir', 'https://wa.me/50600000000', botonTema(m, 's', 'secundario'), 'Botón secundario'),
      ] }),
    ]),
  ],
});

const bloque = (m) => n('section', {
  name: 'Locales',
  styles: { display: 'flex', flexDirection: 'column', gap: '56px', padding: `${AIRE.d} ${lado(ANCHO)}`, ...fondoModo(m) },
  mobile: { gap: '36px', padding: `${AIRE.m} 20px` },
  children: [
    columna('Cabecera', { gap: '14px' }, [
      etiqueta('Dónde estamos', m),
      tit(2, 'Dos barras, el mismo café'),
    ]),
    n('container', { name: 'Lista de locales', styles: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '24px' }, mobile: { gridTemplateColumns: '1fr' }, children: [
      local(m, 3, 'Escalante', 'Calle 33, frente al parque, San José', [['Lunes a viernes', '7:00 – 19:00'], ['Sábado', '8:00 – 19:00'], ['Domingo', '8:00 – 14:00']]),
      local(m, 4, 'Santa Ana', 'Centro comercial Río Oro, local 4', [['Lunes a viernes', '7:30 – 18:00'], ['Sábado', '8:00 – 18:00'], ['Domingo', 'Cerrado']]),
    ] }),
  ],
});

export default {
  id: 'locales',
  ancla: 'locales',
  label: t('bloque.locales'),
  variants: {
    claro: { label: t('bloque.claro'), crear: () => bloque(MODOS.claro) },
    oscuro: { label: t('bloque.oscuro'), crear: () => bloque(MODOS.oscuro) },
  },
};
