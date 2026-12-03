// BLOQUE PRODUCTO: un producto destacado para pedir (como Agrumea): la foto en un círculo sobre un círculo del color de
// acento, y al lado nombre, precio grande, sus detalles (origen, notas…) y "Pedir por WhatsApp".
// Todo con rejilla y círculos (border-radius 50%): sin posiciones absolutas. El texto en círculo es un estilo del
// círculo (textoCurvo, core/curva.js): se dibuja como fondo SVG, sin JS.

import { t } from '../i18n/index.js';
import { n, texto, boton, imagen, placeholder, columna, tit, lead, etiqueta, fondoModo } from './util.js';
import { MODOS, PRECIO, RADIO, botonTema, colorPh, lado, ANCHO, AIRE } from './tema.js';

const WA = 'https://wa.me/50600000000?text=Hola%2C%20quiero%20pedir%20una%20bolsa%20de%20caf%C3%A9';

const detalle = (m, k, v) => n('container', { name: 'Detalle', styles: { display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '10px 0', borderBottom: `1px solid ${m.linea}`, fontSize: '15px' }, children: [
  texto(k, { color: m.fg }, {}, 'Nombre'),
  texto(v, { color: m.sec, textAlign: 'right' }, {}, 'Valor'),
] });

const bloque = (m) => n('section', {
  name: 'Producto',
  styles: { display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '64px', alignItems: 'center', padding: `${AIRE.d} ${lado(ANCHO)}`, ...fondoModo(m) },
  mobile: { gridTemplateColumns: '1fr', gap: '40px', padding: `${AIRE.m} 20px` },
  children: [
    // círculo de color con la foto redonda dentro. Su `color` es el del texto en círculo, si se le pone uno
    // (inspector → Fondo e imagen → Texto en círculo; core/curva.js). Nace sin él: el texto es de cada negocio.
    n('container', { name: 'Círculo', styles: { display: 'flex', alignItems: 'center', justifyContent: 'center', aspectRatio: '1 / 1', width: '100%', maxWidth: '520px', justifySelf: 'center', borderRadius: RADIO.circulo, background: m.acento, color: MODOS.acento.fg, padding: '13%' }, children: [
      imagen(placeholder(800, 800, colorPh(2), 'Tu producto'), 'Foto del producto', { aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: RADIO.circulo }, 'Foto'),
    ] }),
    columna('Texto', { gap: '0', alignItems: 'flex-start' }, [
      etiqueta('Café en casa', m, { marginBottom: '14px' }),
      tit(2, 'Nuestra mezcla, recién tostada'),
      texto('₡7 500', { ...PRECIO.d, color: m.fg, margin: '22px 0 6px' }, PRECIO.m, 'Precio'),
      lead('Bolsa de 340 g, en grano o molido a tu gusto.', m, { fontSize: '17px' }),
      columna('Detalles', { gap: '0', alignSelf: 'stretch', margin: '24px 0 32px' }, [
        detalle(m, 'Origen', 'Tarrazú y Naranjo'),
        detalle(m, 'Notas', 'Cacao, panela, naranja'),
        detalle(m, 'Tueste', 'Medio, cada martes'),
      ]),
      boton('Pedir por WhatsApp', WA, botonTema(m, 'm'), 'Botón WhatsApp'),
    ]),
  ],
});

export default {
  id: 'producto',
  ancla: 'tienda',
  label: t('bloque.producto'),
  variants: {
    claro: { label: t('bloque.claro'), crear: () => bloque(MODOS.claro) },
    oscuro: { label: t('bloque.oscuro'), crear: () => bloque(MODOS.oscuro) },
  },
};
