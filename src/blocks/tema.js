// TEMA: el único sitio donde viven colores, fuentes, tamaños, esquinas y espaciado de los bloques.
// Ningún bloque debe escribir un color o una fuente suelta: importa de aquí (lo vigila tests/tema.mjs).
//
// ESTILOS: el tema tiene varios "trajes" (ESTILOS, abajo). Los bloques no saben cuál está puesto:
// importan C, MODOS, H1, botonTema()... y esos nombres apuntan al estilo ACTIVO (son `export let`,
// y los módulos de JS ven siempre su valor actual). Para crear un bloque con otro estilo:
//   conEstilo('calido', () => createBlock('hero', 'oscuro'))
// (createBlock ya lo hace con su tercer argumento). Fuera de conEstilo, el activo es siempre 'editorial'.
// Para añadir un estilo: copia uno de ESTILOS, cambia sus valores y ponle nombre en i18n (estilo.<clave>).

// ---- Lo que NO cambia entre estilos ----
export const ANCHO = 1120;   // ancho máximo del contenido
export const ANCHO_TEXTO = 760; // secciones de lectura (listas)
// Padding vertical de las secciones. Era 112px: en una laptop (1536×735 útiles con la escala de Windows al 125 %) casi un
// tercio de la pantalla era aire y ninguna sección cabía (m3nt41, 2026-12-05).
export const AIRE = { d: '80px', m: '56px' };
/** Padding lateral que centra el contenido a un ancho máximo SIN añadir contenedores:
 *  el fondo de la sección ocupa todo el ancho y el contenido queda a `ancho` px como máximo. */
export const lado = (ancho = ANCHO, minimo = 32) => `max(${minimo}px, calc((100% - ${ancho}px) / 2))`;
export const padSeccion = (ancho = ANCHO) => `${AIRE.d} ${lado(ancho)}`;
export const BORDE = '1px solid'; // se completa con el color de la línea
// Presets EXACTOS del inspector (src/ui/controles.js, TAMANOS_BOTON): así el botón marca su tamaño activo
export const TAM = {
  s: { padding: '8px 16px', fontSize: '14px' },  // Chico (botones dentro de tarjetas estrechas)
  m: { padding: '12px 24px', fontSize: '16px' }, // Mediano
  l: { padding: '16px 32px', fontSize: '18px' }, // Grande
};
const CUERPO_SISTEMA = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Modos de color de un estilo: lo que cambia entre una sección clara y una oscura.
 *  bg fondo · fg texto · sec texto secundario · linea borde fino · tarjeta relleno de tarjetas
 *  btnBg/btnFg botón primario · acento iconos/detalles · etiqueta color de los eyebrows */
const modosDe = (C, btnClaro, btnOscuro, etiquetaClara, etiquetaOscura) => ({
  claro:   { bg: C.papel,   fg: C.tinta,      sec: C.gris,      linea: C.linea,       tarjeta: C.papel2,  ...btnClaro,  acento: C.acento, etiqueta: etiquetaClara },
  claro2:  { bg: C.papel2,  fg: C.tinta,      sec: C.gris,      linea: C.linea,       tarjeta: C.papel,   ...btnClaro,  acento: C.acento, etiqueta: etiquetaClara },
  oscuro:  { bg: C.oscuro,  fg: C.textoClaro, sec: C.grisClaro, linea: C.lineaOscura, tarjeta: C.oscuro2, ...btnOscuro, acento: C.acento, etiqueta: etiquetaOscura },
  oscuro2: { bg: C.oscuro2, fg: C.textoClaro, sec: C.grisClaro, linea: C.lineaOscura, tarjeta: C.oscuro,  ...btnOscuro, acento: C.acento, etiqueta: etiquetaOscura },
  // franja del color de acento (cierre "Te guardamos una mesa"): texto y botón con el contraste que pide ese fondo
  acento:  { bg: C.acento,  fg: C.sobreAcento, sec: C.sobreAcento, linea: C.sobreAcento, tarjeta: C.acento, btnBg: C.tinta, btnFg: C.papel, acento: C.sobreAcento, etiqueta: C.sobreAcento },
});

/** Escala de letra: { d: escritorio, m: móvil }. t = estilo base de los títulos (fuente y grosor). */
const escalaDe = (t, tam) => ({
  H1: { d: { ...t, fontSize: tam.h1[0], lineHeight: tam.alto[0], letterSpacing: '-0.02em' }, m: { fontSize: tam.h1[1] } },
  H2: { d: { ...t, fontSize: tam.h2[0], lineHeight: tam.alto[1], letterSpacing: '-0.015em' }, m: { fontSize: tam.h2[1] } },
  H3: { d: { ...t, fontSize: tam.h3[0], lineHeight: tam.alto[2], letterSpacing: '-0.005em' }, m: { fontSize: tam.h3[1] } },
  CITA: { d: { ...t, fontSize: tam.cita[0], lineHeight: '1.3', letterSpacing: '-0.01em' }, m: { fontSize: tam.cita[1] } },
  PRECIO: { d: { ...t, fontSize: tam.precio[0], lineHeight: '1.1', letterSpacing: '-0.02em' }, m: { fontSize: tam.precio[1] } },
});

// =====================================================================================
// 1) EDITORIAL (el de siempre): papel y tinta, serif del sistema, líneas finas, todo recto, un acento dorado apagado.
// =====================================================================================
const C_EDITORIAL = {
  papel: '#f7f5f0',       // blanco roto cálido (fondo claro)
  papel2: '#efece4',      // un poco más oscuro, para alternar secciones claras
  tinta: '#111111',       // texto sobre claro
  gris: '#5f5c55',        // texto secundario sobre claro
  linea: '#d9d6cf',       // borde fino sobre claro
  oscuro: '#0c0c0e',      // negro suave (fondo oscuro)
  oscuro2: '#17171a',     // gris muy oscuro (tarjetas / alternar oscuras)
  textoClaro: '#f2efe8',  // texto sobre oscuro
  grisClaro: '#a3a09a',   // texto secundario sobre oscuro
  lineaOscura: '#2c2c30', // borde fino sobre oscuro
  acento: '#a68a56',      // arena/dorado apagado: nunca "grita"
  sobreAcento: '#0c0c0e', // texto sobre una franja del acento (contraste AA)
  ph: ['#dedad1', '#d5d1c7', '#e4e0d8', '#cfcbc0', '#dad6cc', '#e0dcd3'], // placeholders de imagen
  phOscuro: '#c8c3b8',
  phTexto: '#8a867c',
};
const F_EDITORIAL = { titulo: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif', cuerpo: CUERPO_SISTEMA };

// =====================================================================================
// 2) CÁLIDO (de las referencias reales: Casa Momo, Dishoom, Agrumea, Delta): crema, café oscuro, UN acento
//    terracota, títulos en Instrument Serif (va dentro del .html, ~21 KB), esquinas redondas y botones píldora.
// =====================================================================================
const C_CALIDO = {
  papel: '#f3ece1',       // crema
  papel2: '#faf6ef',      // crema clarito (tarjetas / alternar)
  tinta: '#1f1a14',       // casi negro cálido
  gris: '#6b6157',        // texto secundario (contraste AA sobre crema)
  linea: '#e2d8c8',       // borde fino sobre claro
  oscuro: '#2a1f17',      // café oscuro
  oscuro2: '#352820',     // café un poco más claro
  textoClaro: '#f3ece1',  // texto sobre oscuro
  grisClaro: '#bcae9c',   // texto secundario sobre oscuro
  lineaOscura: '#4a3b2f', // borde fino sobre oscuro
  acento: '#b4471f',      // terracota (texto claro encima: contraste AA)
  acentoClaro: '#eba584', // terracota clara para detalles sobre café oscuro
  sobreAcento: '#faf6ef', // texto sobre una franja terracota (contraste AA)
  ph: ['#e6dccb', '#dfd3bf', '#ebe3d5', '#d9ccb6', '#e3d8c6', '#e8dfd0'],
  phOscuro: '#cfc1aa',
  phTexto: '#8f8270',
};
const F_CALIDO = { titulo: '"Instrument Serif", Georgia, serif', cuerpo: CUERPO_SISTEMA };

export const ESTILOS = {
  editorial: {
    C: C_EDITORIAL,
    FUENTE: F_EDITORIAL,
    // botón primario: tinta en claro, acento en oscuro; eyebrows grises en claro, acento en oscuro
    MODOS: modosDe(C_EDITORIAL, { btnBg: C_EDITORIAL.tinta, btnFg: C_EDITORIAL.papel }, { btnBg: C_EDITORIAL.acento, btnFg: C_EDITORIAL.oscuro }, C_EDITORIAL.gris, C_EDITORIAL.acento),
    ...escalaDe({ fontFamily: F_EDITORIAL.titulo, fontWeight: '500' },
      { h1: ['56px', '38px'], h2: ['38px', '30px'], h3: ['22px', '20px'], cita: ['30px', '24px'], precio: ['42px', '36px'], alto: ['1.08', '1.15', '1.25'] }),
    ETIQUETA: { d: { fontSize: '12px', lineHeight: '1.4', letterSpacing: '0.18em', textTransform: 'uppercase', fontWeight: '500' }, m: {} },
    RADIO: { boton: '0', tarjeta: '0', foto: '0', franja: '0', circulo: '50%' },
    BOTON: { fontWeight: '500', letterSpacing: '0.02em' },
    // Titular "fuerte" (portada con foto): sans del sistema en mayúsculas. En Editorial, sin pasarse de grueso.
    TITULAR: { fontFamily: CUERPO_SISTEMA, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '-0.03em', lineHeight: '0.98' },
    PESO_MAX_TITULO: 600, // los títulos de este estilo no pasan de aquí (lo vigila tests/tema.mjs)
    GIGANTE: '18.5vw',    // nombre gigante del pie: la Palatino es ancha (8 letras llenan el ancho)
  },
  calido: {
    C: C_CALIDO,
    FUENTE: F_CALIDO,
    // botón primario: terracota con texto crema en claro y en oscuro; eyebrows en terracota
    MODOS: modosDe(C_CALIDO, { btnBg: C_CALIDO.acento, btnFg: C_CALIDO.papel2 }, { btnBg: C_CALIDO.acento, btnFg: C_CALIDO.papel2 }, C_CALIDO.acento, C_CALIDO.acentoClaro),
    // Instrument Serif es estrecha y fina: va más grande, en grosor 400 y con menos interlineado
    ...escalaDe({ fontFamily: F_CALIDO.titulo, fontWeight: '400' },
      { h1: ['62px', '40px'], h2: ['44px', '32px'], h3: ['25px', '21px'], cita: ['32px', '25px'], precio: ['46px', '38px'], alto: ['1.02', '1.08', '1.2'] }),
    ETIQUETA: { d: { fontSize: '12px', lineHeight: '1.4', letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: '600' }, m: {} },
    RADIO: { boton: '999px', tarjeta: '24px', foto: '20px', franja: '32px', circulo: '50%' },
    BOTON: { fontWeight: '600', letterSpacing: '0' },
    // Titular "fuerte" (portada con foto, como Extrafazant): sans muy gruesa en mayúsculas, junto a una línea en cursiva fina
    TITULAR: { fontFamily: CUERPO_SISTEMA, fontWeight: '800', textTransform: 'uppercase', letterSpacing: '-0.045em', lineHeight: '0.92' },
    PESO_MAX_TITULO: 800,
    GIGANTE: '30vw',      // Instrument Serif es estrecha: va más grande para llenar el ancho
  },
};
export const NOMBRES_ESTILO = Object.keys(ESTILOS);
export const ESTILO_DEFECTO = 'editorial';

// ---- Valores del estilo ACTIVO (los importan los bloques). Se rellenan en usarEstilo(). ----
export let C, MODOS, FUENTE, H1, H2, H3, CITA, PRECIO, ETIQUETA, RADIO, BOTON, TITULAR, GIGANTE;
/** Esquina de las fotos (nombre antiguo; en Editorial es 0, de ahí "recto"). */
export let RECTO;
export const LEAD = { d: { fontSize: '20px', lineHeight: '1.6' }, m: { fontSize: '17px' } };
// Letra de lectura: un punto más grande que antes (con títulos gigantes y texto de 14 px "se lee fatal en PC", m3nt41)
export const CUERPO = { d: { fontSize: '17px', lineHeight: '1.6' }, m: { fontSize: '16px' } };
export const PEQUENO = { d: { fontSize: '15px', lineHeight: '1.5' }, m: {} };

let activo = null;
/** Pone un estilo como activo (si no existe, Editorial). Devuelve el nombre del que estaba. */
function usarEstilo(nombre) {
  const antes = activo;
  activo = ESTILOS[nombre] ? nombre : ESTILO_DEFECTO;
  ({ C, MODOS, FUENTE, H1, H2, H3, CITA, PRECIO, ETIQUETA, RADIO, BOTON, TITULAR, GIGANTE } = ESTILOS[activo]);
  RECTO = RADIO.foto;
  return antes;
}
usarEstilo(ESTILO_DEFECTO);

/** Nombre del estilo activo. */
export const estiloActivo = () => activo;
/** Ejecuta fn con el estilo `nombre` activo y vuelve al anterior (también si fn falla). */
export function conEstilo(nombre, fn) {
  const antes = usarEstilo(nombre);
  try { return fn(); } finally { usarEstilo(antes); }
}
/** Estilo válido para una página (lo que no se reconoce → Editorial). */
export const estiloDe = (page) => (ESTILOS[page?.content?.estilo] ? page.content.estilo : ESTILO_DEFECTO);

/** Estilos de botón. variante: 'primario' (relleno) | 'secundario' (contorno de 1px). */
export const botonTema = (modo = MODOS.claro, tam = 'm', variante = 'primario') => ({
  display: 'inline-block',
  ...TAM[tam],
  borderRadius: RADIO.boton,
  textDecoration: 'none',
  ...BOTON,
  background: variante === 'primario' ? modo.btnBg : 'transparent',
  color: variante === 'primario' ? modo.btnFg : modo.fg,
  border: `${BORDE} ${variante === 'primario' ? modo.btnBg : modo.fg}`,
});

/** Tarjeta: borde de 1px, sin sombra; las esquinas según el estilo. */
export const tarjetaTema = (m = MODOS.claro, extra = {}) => ({
  padding: '32px', borderRadius: RADIO.tarjeta, background: m.tarjeta, border: `${BORDE} ${m.linea}`, ...extra,
});

/** Placeholder de imagen del estilo activo. */
export const colorPh = (i = 0) => C.ph[i % C.ph.length];

/** Colores permitidos de un estilo (los usa el test que vigila que los bloques no inventen colores). */
export const coloresDe = (nombre = activo) => new Set(Object.values(ESTILOS[nombre].C).flat()
  .filter((v) => typeof v === 'string' && v.startsWith('#')).map((v) => v.toLowerCase()));
/** Colores de TODOS los estilos juntos. */
export const COLORES_TEMA = new Set(NOMBRES_ESTILO.flatMap((n) => [...coloresDe(n)]));
