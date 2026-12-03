// BLOQUE FOOTER

import { t as tr } from '../i18n/index.js';
import { n, texto, columna, etiqueta, cuerpo, pequeno, fondoModo } from './util.js';
import { MODOS, FUENTE, GIGANTE, lado, ANCHO } from './tema.js';

const ANCLAS = { Inicio: '#inicio', Servicios: '#servicios', Precios: '#precios', Contacto: '#contacto' };
const enlaces = (lista) =>
  lista.map((t) => n('button', { name: 'Enlace', content: { text: t, href: ANCLAS[t] ?? '#' }, styles: { color: 'inherit', textDecoration: 'none', opacity: '0.75', display: 'inline-block', fontSize: '15px' } }));

const marca = (t = 'Mi Marca') => texto(t, { fontFamily: FUENTE.titulo, fontWeight: '500', fontSize: '22px', letterSpacing: '-0.01em' }, {}, 'Marca');

export default {
  id: 'footer',
  label: tr('bloque.footer'),
  variants: {
    simple: { label: tr('bloque.simple'), crear: () => {
      const m = MODOS.oscuro;
      return n('section', {
        name: 'Footer',
        styles: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', padding: `40px ${lado(ANCHO)}`, ...fondoModo(m) },
        mobile: { flexDirection: 'column', textAlign: 'center', padding: '32px 20px' },
        children: [
          marca(),
          pequeno('© 2026 Todos los derechos reservados', m, {}, 'Copyright'),
        ],
      });
    } },

    columnas: { label: tr('bloque.columnas'), crear: () => {
      const m = MODOS.oscuro;
      return n('section', {
        name: 'Footer',
        styles: { display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '48px', padding: `72px ${lado(ANCHO)}`, ...fondoModo(m) },
        mobile: { gridTemplateColumns: '1fr', padding: '48px 20px', gap: '32px' },
        children: [
          columna('Marca', { gap: '12px' }, [
            marca(),
            cuerpo('Landings que se sienten vivas.', m, { maxWidth: '32ch' }, 'Lema'),
          ]),
          columna('Enlaces', { gap: '10px' }, [etiqueta('Sitio', m, {}, 'Título'), ...enlaces(['Inicio', 'Servicios', 'Precios'])]),
          columna('Contacto', { gap: '10px' }, [etiqueta('Contacto', m, {}, 'Título'), cuerpo('hola@tumarca.com', m, {}, 'Correo'), cuerpo('+506 0000 0000', m, {}, 'Teléfono')]),
        ],
      });
    } },

    centrado: { label: tr('bloque.centrado'), crear: () => {
      const m = MODOS.claro2;
      return n('section', {
        name: 'Footer',
        styles: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px', padding: '64px 24px', textAlign: 'center', ...fondoModo(m), borderTop: `1px solid ${m.linea}` },
        children: [
          marca(),
          n('container', { name: 'Enlaces', styles: { display: 'flex', gap: '28px', flexWrap: 'wrap', justifyContent: 'center' }, children: enlaces(['Inicio', 'Servicios', 'Contacto']) }),
          pequeno('© 2026 Todos los derechos reservados', m, {}, 'Copyright'),
        ],
      });
    } },

    // Pie con el NOMBRE GIGANTE a todo el ancho (de Santal, pero al final, donde ya se sabe de qué va la página):
    // arriba tres columnas cortas (escribir, redes, otro dato), abajo el nombre enorme y la línea legal.
    // El tamaño del nombre va en vw (GIGANTE, según la letra del estilo): con 8 letras llena el ancho; con un nombre
    // más largo, bájalo en el inspector.
    gigante: { label: tr('bloque.nombreGigante'), crear: () => {
      const m = MODOS.claro;
      const col = (titulo, txt, nombre) => columna(nombre, { gap: '6px' }, [
        texto(titulo, { fontWeight: '600', fontSize: '15px' }, {}, 'Título'),
        cuerpo(txt, m, { fontSize: '15px' }, 'Texto'),
      ]);
      return n('section', {
        name: 'Footer',
        styles: { display: 'flex', flexDirection: 'column', gap: '0', padding: '72px 0 24px', overflow: 'hidden', ...fondoModo(m) },
        mobile: { padding: '48px 0 20px' },
        children: [
          n('container', { name: 'Columnas', styles: { display: 'flex', gap: '64px', flexWrap: 'wrap', padding: `0 ${lado(ANCHO)}`, marginBottom: '48px' }, mobile: { gap: '28px', padding: '0 20px' }, children: [
            col('Escríbenos', 'WhatsApp +506 0000 0000', 'Columna 1'),
            col('Síguenos', 'Instagram · TikTok', 'Columna 2'),
            col('Mayoristas', 'Café para tu negocio', 'Columna 3'),
          ] }),
          texto('Almendro', { fontFamily: FUENTE.titulo, fontWeight: '400', fontSize: GIGANTE, lineHeight: '0.95', letterSpacing: '-0.035em', whiteSpace: 'nowrap', textAlign: 'center', color: m.fg }, {}, 'Nombre gigante'),
          n('container', { name: 'Legal', styles: { display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', padding: `24px ${lado(ANCHO)} 0` }, mobile: { padding: '20px 20px 0' }, children: [
            pequeno('© 2026 Café Almendro', m, {}, 'Copyright'),
            pequeno('San José, Costa Rica', m, {}, 'Lugar'),
          ] }),
        ],
      });
    } },

    minimo: { label: tr('bloque.minimo'), crear: () => {
      const m = MODOS.claro;
      return n('section', {
        name: 'Footer',
        styles: { display: 'flex', justifyContent: 'center', padding: '24px', ...fondoModo(m), borderTop: `1px solid ${m.linea}` },
        children: [pequeno('© 2026 Mi Marca', m, { fontSize: '13px' }, 'Copyright')],
      });
    } },
  },
};
