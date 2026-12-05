// Genera docs/demo-cafe.json: la LANDING DE MUESTRA de la demo web (cafetería ficticia "Barva", San José).
// Sustituye a la landing estrella "Órbita" (m3nt41, 2026-12-05): aquella estaba hecha a mano con piezas de antes y no
// enseñaba lo que el editor sabe hacer hoy.
//
// Se arma COMO LO HARÍA CUALQUIERA EN EL EDITOR: un plan de IA (formato "plan 2", el mismo que pega el usuario en
// "Crear con IA") con los bloques reales en estilo Cálido, y después unos pocos ajustes que en el editor son un clic:
// la marquesina (no la usa la IA), el navbar fijo, el texto en círculo y el 3D de la foto del producto, el ancla de la
// historia y el botón flotante de WhatsApp. Así cada sección sabe de qué bloque sale (content.bloque) y se le puede
// cambiar la forma.
// Fotos: Unsplash (licencia libre), enlazadas desde su CDN; no viajan dentro del archivo.
// Textos: concretos (qué, dónde, cuándo, precio), sin frases hechas ni cursivas de acento.
//
// Ejecutar: node tools/gen-demo-cafe.mjs            → docs/demo-cafe.json
//           node tools/gen-demo-cafe.mjs --html RUTA → además el .html exportado en RUTA
import { writeFileSync } from 'node:fs';
import { createPage, normalizePage, walk } from '../src/core/tree.js';
import { leerEntrada } from '../src/core/plan.js';
import { createBlock } from '../src/blocks/index.js';
import { ESTILOS } from '../src/blocks/tema.js';

// Foto de Unsplash por su id, al ancho pedido
const foto = (id, w, alt) => ({ src: `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`, alt });
const WA = 'https://wa.me/50600000000'; // número de ejemplo: el usuario pone el suyo

// ------------------------------------------------------------------ el plan (lo mismo que escribiría la IA)
const plan = {
  plan: 2,
  titulo: 'Café Barva — tostadores en Escalante',
  estilo: 'calido',
  secciones: [
    { bloque: 'aviso', variante: 'oscuro', valores: ['Brunch los domingos de 8:00 a 13:00', { texto: 'Ver la carta', enlace: '#carta' }] },
    { bloque: 'navbar', variante: 'boton', valores: ['Barva',
      [{ texto: 'Carta', enlace: '#carta' }, { texto: 'Café en casa', enlace: '#tienda' }, { texto: 'El tueste', enlace: '#proceso' },
        { texto: 'Locales', enlace: '#locales' }, { texto: 'Preguntas', enlace: '#preguntas' }],
      { texto: 'Reservar mesa', enlace: '#inicio' }] },
    { bloque: 'hero', variante: 'reserva', aparecer: 'palabras',
      fondo: foto('1521017432531-fbd92d768814', 2000).src,
      valores: [
        'Abierto hoy de 7:00 a 19:00 · Calle 33, Barrio Escalante',
        'Café de Barva',
        'tostado en Escalante',
        'Granos de seis fincas de Heredia y Tarrazú, tostados cada martes. Espresso, filtrados y desayunos.',
        [['Día', 'Hoy, Mañana, Sábado, Domingo'], ['Hora', '7:00, 8:30, 10:00, 12:00, 15:00, 17:00'], ['Personas', '2, 1, 3, 4, 5, 6 o más']],
        { texto: 'Reservar por WhatsApp', enlace: '#' },
      ] },
    { bloque: 'manifiesto', variante: 'claro', aparecer: 'cascada', valores: [
      'Compramos el grano directo a seis fincas',
      'y lo tostamos en Escalante cada martes, en tandas de 12 kg.',
      [['6', 'fincas en Barva y Tarrazú'], ['12 kg', 'por tanda de tueste'], ['2018', 'tostando en el barrio']],
    ] },
    { bloque: 'carta', variante: 'claro', aparecer: 'fundido', valores: [
      foto('1541167760496-1628856ab772', 1100, 'Leche texturizada cayendo sobre un espresso'),
      'La carta',
      'Café y desayunos todo el día',
      [
        ['Café', [
          ['Espresso', 'Barva, notas de chocolate y panela', '₡1 400'],
          ['Flat white', 'Doble ristretto y leche texturizada', '₡2 300'],
          ['Filtrado V60', 'El lote de la semana, al momento', '₡2 600'],
          ['Cold brew', '18 horas en frío, con o sin leche', '₡2 400'],
        ]],
        ['Para comer', [
          ['Tostada de masa madre', 'Aguacate, huevo pochado y chile', '₡4 200'],
          ['Gallo pinto', 'Con huevo, natilla y plátano maduro', '₡3 900'],
          ['Croissant de mantequilla', 'Horneado cada mañana', '₡2 100'],
        ]],
      ],
      { texto: 'Reservar mesa', enlace: '#inicio' },
      { texto: 'Pedir para llevar', enlace: WA },
    ] },
    { bloque: 'scene', variante: 'destapa', valores: [
      'Del grano a tu taza',
      'Así trabajamos el café',
      [
        [foto('1447933601403-0c6688de566e', 1400, 'Granos de café tostado'), '01', 'Elegimos el lote',
          'Probamos las muestras de cada finca y compramos directo, sin intermediarios.'],
        [foto('1511920170033-f8396924c348', 1400, 'Café molido y en grano en portafiltros'), '02', 'Lo tostamos el martes',
          'En tandas de 12 kg. Reposa dos días antes de llegar a la barra.'],
        [foto('1442512595331-e89e73853f31', 1400, 'Barista preparando un filtrado'), '03', 'Lo molemos al pedir',
          'Cada bebida se muele en el momento, con la receta del lote.'],
        [foto('1563311977-d285756282dc', 1400, 'Latte con dibujo de hoja'), '04', 'Y llega a tu mesa',
          'Espresso, V60 o cold brew: te contamos de qué finca es.'],
      ],
    ] },
    { bloque: 'producto', variante: 'claro', aparecer: 'fundido', valores: [
      foto('1512568400610-62da28bc8a13', 900, 'Taza de café vista desde arriba sobre granos tostados'), // centrada: va en un círculo
      'Café en casa',
      'Barva, tueste medio',
      '₡7 500',
      'Bolsa de 340 g, en grano o molido para tu cafetera.',
      [['Origen', 'Barva, Heredia'], ['Altura', '1 450 m'], ['Notas', 'Chocolate, panela, naranja'], ['Tueste', 'Medio, cada martes']],
      { texto: 'Pedir por WhatsApp', enlace: WA },
    ] },
    { bloque: 'tabs', variante: 'foto', aparecer: 'palabras', valores: [
      'Cómo lo preparamos',
      [
        ['Espresso', '18 g de café, 36 ml en taza', 'Molido fino, 27 segundos. La base del flat white y del capuchino.',
          foto('1497935586351-b67a49e012bf', 1100, 'Espresso, café molido y latte sobre tablas')],
        ['V60', 'Filtrado en 3 minutos', 'Agua a 93 °C en tres vertidos. Resalta lo frutal de cada lote.',
          foto('1559496417-e7f25cb247f3', 1100, 'Vaso de café filtrado al sol')],
        ['Cold brew', '18 horas en frío', 'Molido grueso en agua fría toda la noche. Suave y con poca acidez.',
          foto('1461023058943-07fcbe16d735', 1100, 'Vaso de cold brew con leche')],
      ],
    ] },
    { bloque: 'gallery', variante: 'fila', efecto: 'carrusel', aparecer: 'fundido', valores: [
      'Un día en la barra',
      [
        foto('1453614512568-c4024d13c247', 900, 'Barra con lámparas colgantes'),
        foto('1509042239860-f550ce710b93', 900, 'Capuchinos entre plantas'),
        foto('1525351484163-7529414344d8', 900, 'Tostada con huevo y aguacate'),
        foto('1551887196-72e32bfc7bf3', 900, 'Estantes de la barra'),
        foto('1507133750040-4a8f57021571', 900, 'Dos lattes entre hojas verdes'),
        foto('1555507036-ab1f4038808a', 900, 'Croissants recién horneados'),
        foto('1554118811-1e0d58224f24', 900, 'Salón con mesas y plantas'),
        foto('1529892485617-25f63cd7b1e9', 900, 'Cuatro lattes vistos desde arriba'),
      ],
    ] },
    { bloque: 'testimonials', variante: 'nota', aparecer: 'cascada', valores: [
      'Lo que dicen en Google',
      '4,8',
      'de 5 · 412 opiniones en Google',
      [
        ['“El flat white más rico que he probado en San José. Te explican de qué finca es cada café.”', 'Andrea · Google'],
        ['“Fui por un espresso y salí con una bolsa de 340 g. El cold brew también vale la pena.”', 'Diego · Google'],
        ['“El brunch del domingo se llena antes de las 9:00. Reserven por WhatsApp.”', 'Mariela · Google'],
      ],
    ] },
    { bloque: 'locales', variante: 'claro', aparecer: 'cascada', valores: [
      'Dónde estamos',
      'Dos barras en San José',
      [
        [foto('1565650839149-2c48a094196c', 800, 'Bancas de madera en el local de Escalante'), 'Escalante', 'Calle 33, frente al parque Francia',
          [['Lunes a viernes', '7:00 – 19:00'], ['Sábado', '8:00 – 19:00'], ['Domingo', '8:00 – 14:00']], 'Cómo llegar', { texto: 'Escribir', enlace: WA }],
        [foto('1600093463592-8e36ae95ef56', 800, 'Terraza con plantas del local de Santa Ana'), 'Santa Ana', 'Centro comercial Río Oro, local 4',
          [['Lunes a viernes', '7:30 – 18:00'], ['Sábado', '8:00 – 18:00'], ['Domingo', 'Cerrado']], 'Cómo llegar', { texto: 'Escribir', enlace: WA }],
      ],
    ] },
    { bloque: 'faq', variante: 'oscuro', aparecer: 'palabras', valores: [
      'Antes de venir',
      [
        ['¿Hace falta reservar?', 'Entre semana no. Sábados y domingos de 8:00 a 12:00, sí: se llena.'],
        ['¿Tienen leche vegetal?', 'Avena y almendra, sin costo extra en todas las bebidas.'],
        ['¿Puedo ir con mi perro?', 'Sí, en la terraza de Escalante. Te llevamos agua.'],
        ['¿Venden el café molido?', 'Lo molemos al momento para tu cafetera: espresso, V60, prensa o greca.'],
        ['¿Hacen envíos?', 'En San José, martes y viernes. Pide por WhatsApp antes de las 12:00.'],
        ['¿Hay parqueo?', 'En Escalante, en la calle. En Santa Ana, el del centro comercial.'],
      ],
    ] },
    { bloque: 'contact', variante: 'franja', aparecer: 'fundido', valores: [
      '¿Brunch el domingo? Reserva tu mesa por WhatsApp',
      { texto: 'Reservar por WhatsApp', enlace: WA },
    ] },
    { bloque: 'footer', variante: 'gigante', valores: [
      [['Escríbenos', 'WhatsApp +506 0000 0000'], ['Síguenos', 'Instagram · TikTok'], ['Mayoristas', 'Café para tu negocio']],
      'Barva',
      '© 2026 Café Barva',
      'San José, Costa Rica',
    ] },
  ],
};

const r = leerEntrada(JSON.stringify(plan), [], 'calido');
if (r.errores.length) { console.error('El plan tiene errores:\n' + r.errores.join('\n')); process.exit(1); }
const avisos = r.avisos.filter((a) => !a.includes('#proceso')); // el ancla de la historia se pone abajo
if (avisos.length) console.warn('Avisos del plan:\n- ' + avisos.join('\n- '));
const secciones = r.secciones;
const porBloque = (id) => secciones.find((s) => s.content.bloque?.id === id);
const buscar = (raiz, f) => { let x = null; walk(raiz, (n) => { if (!x && f(n)) x = n; }); return x; };

// ------------------------------------------------------------------ los ajustes de un clic
// Navbar fijo al hacer scroll (Contenido → "Fijo al hacer scroll" escribe esto mismo)
const nav = porBloque('navbar');
Object.assign(nav.styles.base, { position: 'sticky', top: '0', zIndex: '50' });
nav.autoPos = { base: { top: '0', zIndex: '50' }, mobile: {} };

// Reserva rápida: el número de ejemplo y un mensaje con el nombre del café
buscar(porBloque('hero'), (n) => n.content?.reserva).content.reserva.mensaje = 'Hola, quiero reservar en Barva:';

// La historia lleva ancla para el enlace "El tueste" del navbar
porBloque('scene').content.anchor = 'proceso';

// Producto: frase en círculo alrededor de la foto. (Sin 3D en la foto: se inclinaba y el aro con la frase no, y la foto
// quedaba torcida dentro del círculo: m3nt41, 2026-12-05.)
buscar(porBloque('producto'), (n) => n.name === 'Círculo').styles.base.textoCurvo = 'TOSTADO EN ESCALANTE · CADA MARTES';

// Efectos al pasar el ratón (pestaña Animación → «Al pasar el mouse»): los enlaces del menú se subrayan, los botones
// se tiñen y las fotos de la galería y de los locales se aclaran
for (const s of secciones) {
  walk(s, (n) => {
    if (n.type === 'button' && n.name === 'Enlace' && s === nav) n.animation = { ...(n.animation ?? {}), hover: { effect: 'underline' } };
    else if (n.type === 'button') n.animation = { ...(n.animation ?? {}), hover: { effect: 'tint' } };
  });
}
for (const id of ['gallery', 'locales']) walk(porBloque(id), (n) => { if (n.type === 'image') n.animation = { ...(n.animation ?? {}), hover: { effect: 'bright' } }; });

// Pie: el nombre gigante viene medido para 8 letras ("Almendro"); "Barva" tiene 5 → más grande para llenar el ancho
// (en el editor: seleccionar «Nombre gigante» → Tamaño)
buscar(porBloque('footer'), (n) => n.name === 'Nombre gigante').styles.base.fontSize = '50vw';

// Marquesina (cinta) justo debajo de la portada: precios y horarios que pasan
const cinta = createBlock('marquesina', 'cintaOscuro', 'calido');
const frases = ['Espresso ₡1 400', 'Flat white ₡2 300', 'Bolsa de 340 g ₡7 500', 'Brunch los domingos', 'Envíos martes y viernes'];
let k = 0;
walk(cinta, (n) => { if (n.type === 'text' && n.name === 'Texto') n.content.text = frases[k++ % frases.length]; });
secciones.splice(secciones.indexOf(porBloque('hero')) + 1, 0, cinta);

// ------------------------------------------------------------------ la página
const page = createPage();
page.content.title = r.titulo;
page.content.lang = 'es';
page.content.estilo = r.estilo;
page.content.waFlotante = '50600000000'; // botón flotante de WhatsApp (solo en el teléfono)
// Fondo de la página = el crema del estilo (Ajustes de la página → Fondo): mientras una sección aparece con fundido se ve
// lo de detrás, y con el blanco de una página nueva salía una franja blanca entre secciones
page.styles.base.background = ESTILOS.calido.MODOS.claro.bg;
page.children = secciones;
const informe = {};
const limpia = normalizePage(page, informe);
if (informe.quitados) { console.error('normalizePage quitó', informe.quitados, 'valores'); process.exit(1); }

writeFileSync('docs/demo-cafe.json', JSON.stringify({ app: 'editor-landings', version: 1, page: limpia }, null, 2));
console.log('docs/demo-cafe.json con', limpia.children.length, 'secciones');

const iHtml = process.argv.indexOf('--html');
if (iHtml !== -1) {
  const { exportHTML } = await import('../src/export/exporter.js');
  writeFileSync(process.argv[iHtml + 1], exportHTML(limpia));
  console.log('HTML en', process.argv[iHtml + 1]);
}
