// Genera las PLANTILLAS DE FÁBRICA (galería "Página nueva"): un .json por plantilla en src/plantillas/, cada uno con
// su página en español y en inglés, y las empaqueta comprimidas en src/plantillas/plantillas-data.js (lo que lee el
// editor; así no pesan casi nada dentro de dist/editor.html).
//
// Se arman COMO LO HARÍA CUALQUIERA EN EL EDITOR: un plan de IA (formato "plan 2") con los bloques reales y unos
// pocos ajustes de un clic (navbar fijo, efectos al pasar el ratón). Cada texto se escribe una vez en los dos
// idiomas con T('español', 'english'). La cafetería es la landing de la demo (docs/demo-cafe.json y .en.json).
// Fotos: Unsplash (licencia libre), enlazadas desde su CDN.
// Textos: concretos (qué, dónde, cuándo, precio), sin frases hechas.
//
// AÑADIR UNA PLANTILLA SIN TOCAR ESTE SCRIPT: deja su .json en src/plantillas/ con esta forma y corre
// `npm run gen:plantillas -- --solo-empaquetar` (o el script entero):
//   { "id": "mi-plantilla", "orden": 50, "nombre": { "es": "…", "en": "…" }, "descripcion": { "es": "…", "en": "…" },
//     "paginas": { "es": <página>, "en": <página> } }      (<página> = lo de "page" en un .json de "Guardar JSON")
// Si solo tiene "es", con el editor en inglés sale la española.
//
// Uso: node tools/gen-plantillas.mjs [--solo-empaquetar] [--html CARPETA]  (--html: además el .html de cada una)
import { writeFileSync, readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createPage, normalizePage, walk } from '../src/core/tree.js';
import { leerEntrada } from '../src/core/plan.js';
import { ESTILOS } from '../src/blocks/tema.js';
import { traducirMuestras, recorrerTextos, tieneMuestra } from '../src/i18n/muestras.js';

const CARPETA = 'src/plantillas';
const foto = (id, w, alt) => ({ src: `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`, alt });
const WA = 'https://wa.me/50600000000'; // número de ejemplo: el usuario pone el suyo

// ------------------------------------------------------------------ las plantillas
// Cada una: { id, orden, estilo, nombre, descripcion, plan(T) , ajustes(secciones, T) }

const BARBERIA = {
  id: 'barberia', orden: 20, estilo: 'editorial',
  nombre: { es: 'Barbería', en: 'Barbershop' },
  descripcion: { es: 'Servicios locales: reserva por WhatsApp, precios, horario y opiniones', en: 'Local services: WhatsApp booking, prices, hours and reviews' },
  plan: (T) => ({
    plan: 2,
    titulo: T('Barbería Navaja — Barrio Amón', 'Navaja Barbershop — Barrio Amón'),
    secciones: [
      { bloque: 'aviso', variante: 'oscuro', valores: [T('Abrimos los domingos de 9:00 a 14:00', 'Now open on Sundays, 9:00 to 14:00'), { texto: T('Reservar', 'Book'), enlace: '#contacto' }] },
      { bloque: 'navbar', variante: 'boton', valores: ['Navaja',
        [{ texto: T('Servicios', 'Services'), enlace: '#servicios' }, { texto: T('Precios', 'Prices'), enlace: '#precios' },
          { texto: T('Dónde', 'Location'), enlace: '#locales' }, { texto: T('Preguntas', 'FAQ'), enlace: '#preguntas' }],
        { texto: T('Reservar hora', 'Book a time'), enlace: '#inicio' }] },
      { bloque: 'hero', variante: 'reserva', aparecer: 'palabras', fondo: foto('1503951914875-452162b0f3f1', 2000).src, valores: [
        T('Hoy abierto de 10:00 a 20:00 · Barrio Amón', 'Open today 10:00 to 20:00 · Barrio Amón'),
        T('Cortes y barba', 'Haircuts and beards'),
        T('en Barrio Amón', 'in Barrio Amón'),
        T('Corte clásico o degradado, barba con navaja y toalla caliente. Reserva tu hora y no esperes.',
          'Classic cut or fade, straight-razor beard and hot towel. Book your time and skip the wait.'),
        [[T('Servicio', 'Service'), T('Corte, Corte y barba, Barba, Afeitado', 'Haircut, Cut and beard, Beard, Shave')],
          [T('Día', 'Day'), T('Hoy, Mañana, Sábado, Domingo', 'Today, Tomorrow, Saturday, Sunday')],
          [T('Hora', 'Time'), '10:00, 12:00, 14:00, 16:00, 18:00']],
        { texto: T('Reservar por WhatsApp', 'Book on WhatsApp'), enlace: '#' },
      ] },
      { bloque: 'manifiesto', variante: 'claro', aparecer: 'cascada', valores: [
        T('Cuatro sillas y un turno cada 45 minutos', 'Four chairs and a booking every 45 minutes'),
        T('y, si lo prefieres, siempre el mismo barbero.', 'and, if you like, the same barber every time.'),
        [['4', T('sillas', 'chairs')], ['45 min', T('por turno', 'per booking')], ['2016', T('cortando en Amón', 'cutting in Amón')]],
      ] },
      { bloque: 'services', variante: 'tarjetas', aparecer: 'cascada', valores: [ // sin iconos: los del bloque no son de barbería
        T('Lo que hacemos', 'What we do'),
        [[T('Corte clásico', 'Classic cut'), T('Tijera y máquina, con lavado incluido.', 'Scissors and clippers, wash included.')],
          [T('Degradado', 'Fade'), T('Del cero al largo que pidas, a máquina.', 'From skin to the length you ask for.')],
          [T('Barba', 'Beard'), T('Perfilado con navaja y aceite de cedro.', 'Shaped with a straight razor and cedar oil.')],
          [T('Afeitado', 'Shave'), T('Toalla caliente, espuma y navaja.', 'Hot towel, lather and straight razor.')]],
      ] },
      { bloque: 'pricing', variante: 'lista', aparecer: 'fundido', valores: [
        T('Precios', 'Prices'),
        [[T('Corte', 'Haircut'), T('Lavado y peinado incluidos', 'Wash and style included'), '₡6 000'],
          [T('Corte y barba', 'Cut and beard'), T('El combo más pedido, 60 minutos', 'Our most booked combo, 60 minutes'), '₡9 500'],
          [T('Barba', 'Beard'), T('Perfilado, navaja y toalla caliente', 'Shaping, razor and hot towel'), '₡4 500'],
          [T('Afeitado clásico', 'Classic shave'), T('Con espuma caliente y bálsamo', 'With hot lather and balm'), '₡5 500'],
          [T('Corte niño', "Kids' cut"), T('Hasta 12 años', 'Up to age 12'), '₡5 000']],
      ] },
      { bloque: 'gallery', variante: 'fila', efecto: 'carrusel', aparecer: 'fundido', valores: [
        T('Trabajos de esta semana', 'This week’s work'),
        [foto('1605497788044-5a32c7078486', 900, T('Barbero secando el pelo de un cliente', 'Barber blow-drying a client’s hair')),
          foto('1647140655214-e4a2d914971f', 900, T('Corte a tijera', 'Scissor cut')),
          foto('1599351431202-1e0f0137899a', 900, T('Perfilado con navaja', 'Straight-razor detailing')),
          foto('1621645582931-d1d3e6564943', 900, T('Silla de barbero negra', 'Black barber chair')),
          foto('1621605815971-fbc98d665033', 900, T('Tijeras, peine y productos sobre la mesa', 'Scissors, comb and products on the table')),
          foto('1536520002442-39764a41e987', 900, T('El local con las lámparas encendidas', 'The shop with the lamps on'))],
      ] },
      { bloque: 'testimonials', variante: 'nota', aparecer: 'cascada', valores: [
        T('Lo que dicen en Google', 'What people say on Google'), '4,9',
        T('de 5 · 268 opiniones en Google', 'out of 5 · 268 Google reviews'),
        [[T('“Reservé por WhatsApp a las 9:00 y a las 10:00 ya estaba sentado. Buen degradado.”', '“Booked on WhatsApp at 9:00 and was in the chair by 10:00. Great fade.”'), 'Esteban · Google'],
          [T('“El afeitado con toalla caliente vale cada colón. Vuelvo cada mes.”', '“The hot-towel shave is worth every colón. I come back every month.”'), 'Mauricio · Google'],
          [T('“Llevo a mi hijo de 8 años y tienen paciencia. Lo dejan como pide.”', '“I bring my 8-year-old and they are patient. They cut it the way he asks.”'), 'Karla · Google']],
      ] },
      { bloque: 'locales', variante: 'claro', aparecer: 'cascada', valores: [
        T('Dónde estamos', 'Where to find us'), T('Una barbería en Amón', 'One shop in Amón'),
        [[foto('1585747860715-2ba37e788b70', 800, T('Silla de barbero junto a la pared de ladrillo', 'Barber chair by the brick wall')), 'Barrio Amón',
          T('Avenida 9, calle 3, la casa esquinera verde', 'Avenida 9, calle 3, the green corner house'),
          [[T('Martes a sábado', 'Tuesday to Saturday'), '10:00 – 20:00'], [T('Domingo', 'Sunday'), '9:00 – 14:00'], [T('Lunes', 'Monday'), T('Cerrado', 'Closed')]],
          T('Cómo llegar', 'Get directions'), { texto: T('Escribir', 'Message us'), enlace: WA }]],
      ] },
      { bloque: 'faq', variante: 'oscuro', aparecer: 'palabras', valores: [
        T('Antes de venir', 'Before you come'),
        [[T('¿Hace falta reservar?', 'Do I need to book?'), T('Recomendado. Sin reserva te atendemos si hay una silla libre.', 'We recommend it. Walk-ins are welcome when a chair is free.')],
          [T('¿Cuánto dura un corte?', 'How long does a cut take?'), T('Unos 40 minutos; corte y barba, una hora.', 'About 40 minutes; cut and beard, one hour.')],
          [T('¿Aceptan tarjeta?', 'Do you take cards?'), T('Sí, tarjeta y SINPE Móvil. También efectivo.', 'Yes, cards and SINPE Móvil. Cash too.')],
          [T('¿Si llego tarde?', 'What if I am late?'), T('Te esperamos 10 minutos; después pasamos al siguiente turno.', 'We wait 10 minutes; after that we move to the next booking.')],
          [T('¿Hay parqueo?', 'Is there parking?'), T('En la calle, frente al local, y un parqueo público a media cuadra.', 'On the street in front, and a public lot half a block away.')]],
      ] },
      { bloque: 'contact', variante: 'franja', aparecer: 'fundido', valores: [
        T('¿Corte esta semana? Reserva tu hora por WhatsApp', 'Haircut this week? Book your time on WhatsApp'),
        { texto: T('Reservar por WhatsApp', 'Book on WhatsApp'), enlace: WA },
      ] },
      { bloque: 'footer', variante: 'gigante', valores: [
        [[T('Reservas', 'Bookings'), 'WhatsApp +506 0000 0000'], [T('Síguenos', 'Follow us'), 'Instagram · TikTok'], [T('Horario', 'Hours'), T('Martes a domingo', 'Tuesday to Sunday')]],
        'Navaja', T('© 2026 Barbería Navaja', '© 2026 Navaja Barbershop'), 'San José, Costa Rica',
      ] },
    ],
  }),
  ajustes(secciones, T, buscar, porBloque) {
    buscar(porBloque('hero'), (n) => n.content?.reserva).content.reserva.mensaje = T('Hola, quiero reservar en Navaja:', "Hi, I'd like to book at Navaja:");
    // 6 letras: más grande que "Almendro"; la "j" baja de la línea, así que deja sitio debajo para no pisar el copyright
    Object.assign(buscar(porBloque('footer'), (n) => n.name === 'Nombre gigante').styles.base, { fontSize: '30vw', paddingBottom: '0.2em' });
  },
};

const YOGA = {
  id: 'yoga', orden: 30, estilo: 'calido',
  nombre: { es: 'Estudio de yoga', en: 'Yoga studio' },
  descripcion: { es: 'Clases y horarios: pestañas, primera clase paso a paso y planes', en: 'Classes and schedule: tabs, first class step by step and plans' },
  plan: (T) => ({
    plan: 2,
    titulo: T('Respira — Estudio de yoga en Los Yoses', 'Respira — Yoga studio in Los Yoses'),
    secciones: [
      { bloque: 'navbar', variante: 'boton', valores: ['Respira',
        [{ texto: T('Clases', 'Classes'), enlace: '#servicios' }, { texto: T('Precios', 'Prices'), enlace: '#precios' }, { texto: T('Preguntas', 'FAQ'), enlace: '#preguntas' }],
        { texto: T('Reservar clase', 'Book a class'), enlace: '#contacto' }] },
      { bloque: 'hero', variante: 'foto', aparecer: 'palabras', fondo: foto('1683056255281-e52a141924f0', 2000).src, valores: [
        T('Clases desde las 6:30 · Los Yoses, San José', 'Classes from 6:30 · Los Yoses, San José'),
        T('Yoga en grupos', 'Yoga in groups'),
        T('de ocho personas', 'of eight people'),
        T('Vinyasa, yin y clases para principiantes. Esterilla y bloques incluidos: solo trae ropa cómoda y agua.',
          'Vinyasa, yin and beginner classes. Mats and blocks included: just bring comfortable clothes and water.'),
        { texto: T('Reservar clase', 'Book a class'), enlace: '#contacto' },
        { texto: T('Ver las clases', 'See the classes'), enlace: '#servicios' },
      ] },
      { bloque: 'manifiesto', variante: 'claro', aparecer: 'cascada', valores: [
        T('Ocho esterillas por clase y una profesora que te corrige', 'Eight mats per class and a teacher who adjusts you'),
        T('y te enseña a adaptar cada postura a tu cuerpo.', 'and shows you how to adapt each pose to your body.'),
        [['8', T('personas por clase', 'people per class')], ['22', T('clases a la semana', 'classes a week')], ['3', T('profesoras certificadas', 'certified teachers')]],
      ] },
      { bloque: 'services', variante: 'lista', aparecer: 'cascada', valores: [
        T('Las clases', 'The classes'),
        [['01', 'Vinyasa', T('60 minutos de movimiento continuo. Nivel medio.', '60 minutes of flowing movement. Intermediate.')],
          ['02', 'Yin', T('75 minutos de posturas largas en el suelo. Todos los niveles.', '75 minutes of long floor poses. All levels.')],
          ['03', T('Principiantes', 'Beginners'), T('Cuatro sábados para aprender lo básico desde cero.', 'Four Saturdays to learn the basics from scratch.')],
          ['04', T('Meditación', 'Meditation'), T('30 minutos guiados al terminar el día.', '30 guided minutes at the end of the day.')]],
      ] },
      { bloque: 'tabs', variante: 'linea', aparecer: 'fundido', valores: [
        T('El horario', 'The schedule'),
        [[T('Mañanas', 'Mornings'), T('6:30 y 8:00', '6:30 and 8:00'), T('Vinyasa de lunes a viernes a las 6:30. Yin martes y jueves a las 8:00.', 'Vinyasa Monday to Friday at 6:30. Yin on Tuesdays and Thursdays at 8:00.')],
          [T('Tardes', 'Evenings'), T('17:30 y 19:00', '17:30 and 19:00'), T('Vinyasa lunes, miércoles y viernes. Yin y meditación martes y jueves.', 'Vinyasa on Monday, Wednesday and Friday. Yin and meditation on Tuesdays and Thursdays.')],
          [T('Sábados', 'Saturdays'), T('8:00 y 10:00', '8:00 and 10:00'), T('Principiantes a las 8:00 y clase abierta para todos a las 10:00.', 'Beginners at 8:00 and an open class for everyone at 10:00.')]],
      ] },
      { bloque: 'scene', variante: 'fija', valores: [
        T('Tu primera clase', 'Your first class'),
        T('Así es el primer día', 'What the first day looks like'),
        [[foto('1687783615494-b4a1f1af8b58', 1400, T('Sala con esterillas en el suelo', 'Room with mats on the floor')), '01', T('Escribes por WhatsApp', 'You message us on WhatsApp'),
          T('Te decimos qué clase va mejor con tu nivel y te guardamos un lugar.', 'We tell you which class suits your level and save you a spot.')],
          [foto('1552196563-55cd4e45efb3', 1400, T('Alumna en una postura de pie', 'Student in a standing pose')), '02', T('Llegas 10 minutos antes', 'You arrive 10 minutes early'),
            T('Te prestamos esterilla, bloque y manta. Hay duchas y casilleros.', 'We lend you a mat, block and blanket. There are showers and lockers.')],
          [foto('1506126613408-eca07ce68773', 1400, T('Meditación sentada sobre el piso de madera', 'Seated meditation on the wooden floor')), '03', T('Practicas a tu ritmo', 'You practice at your pace'),
            T('La profesora te enseña la versión fácil de cada postura.', 'The teacher shows you the easy version of each pose.')]],
      ] },
      { bloque: 'pricing', variante: 'tres', aparecer: 'cascada', valores: [
        T('Precios', 'Prices'),
        [[T('Clase suelta', 'Drop-in'), '₡7 000', [T('1 clase', '1 class'), T('Esterilla incluida', 'Mat included')], { texto: T('Reservar', 'Book'), enlace: '#contacto' }],
          [T('8 clases', '8 classes'), '₡44 000', [T('Válidas 6 semanas', 'Valid for 6 weeks'), T('Cualquier horario', 'Any time slot')], { texto: T('Elegir', 'Choose'), enlace: '#contacto' }],
          [T('Ilimitado', 'Unlimited'), '₡62 000', [T('Todas las clases del mes', 'Every class this month'), T('Meditación incluida', 'Meditation included')], { texto: T('Elegir', 'Choose'), enlace: '#contacto' }]],
      ] },
      { bloque: 'testimonials', variante: 'tarjetas', aparecer: 'cascada', valores: [
        T('Lo que cuentan las alumnas', 'What our students say'),
        [[T('“Empecé sin tocarme los pies y en tres meses ya llego.”', '“I started unable to touch my toes; three months later I can.”'), 'Laura M.', T('Alumna desde 2024', 'Student since 2024')],
          [T('“Grupos pequeños de verdad: la profe se sabe tu nombre.”', '“Truly small groups: the teacher knows your name.”'), 'Andrés R.', T('Vinyasa de las 6:30', 'Vinyasa at 6:30')],
          [T('“El yin de los jueves me ayuda a dormir mejor.”', '“Thursday yin helps me sleep better.”'), 'Paula V.', T('Yin de las 19:00', 'Yin at 19:00')]],
      ] },
      { bloque: 'faq', variante: 'oscuro', aparecer: 'palabras', valores: [
        T('Antes de tu primera clase', 'Before your first class'),
        [[T('¿Necesito experiencia?', 'Do I need experience?'), T('No. Empieza por la clase de principiantes o por yin.', 'No. Start with the beginner class or with yin.')],
          [T('¿Qué llevo?', 'What should I bring?'), T('Ropa cómoda y agua. Esterilla, bloque y manta los ponemos nosotros.', 'Comfortable clothes and water. We provide the mat, block and blanket.')],
          [T('¿Hay duchas?', 'Are there showers?'), T('Sí, dos duchas y casilleros con candado.', 'Yes, two showers and lockers with padlocks.')],
          [T('¿Puedo ir embarazada?', 'Can I come if I am pregnant?'), T('Avísanos antes: hay posturas que conviene adaptar.', 'Tell us beforehand: some poses are best adapted.')],
          [T('¿Hay parqueo?', 'Is there parking?'), T('Tres espacios frente al estudio y más en la calle.', 'Three spaces in front of the studio and more on the street.')]],
      ] },
      { bloque: 'contact', variante: 'tarjeta', aparecer: 'fundido', valores: [
        T('Reserva tu clase', 'Book your class'),
        T('Te respondemos en menos de una hora', 'We reply in under an hour'),
        { texto: T('Escribir por WhatsApp', 'Message us on WhatsApp'), enlace: WA },
        T('Lun a Sáb · 6:00 – 20:00', 'Mon to Sat · 6:00 – 20:00'),
      ] },
      { bloque: 'footer', variante: 'centrado', valores: [
        'Respira',
        [{ texto: T('Clases', 'Classes'), enlace: '#servicios' }, { texto: T('Precios', 'Prices'), enlace: '#precios' }, { texto: T('Reservar', 'Book'), enlace: '#contacto' }],
        T('© 2026 Respira, estudio de yoga', '© 2026 Respira yoga studio'),
      ] },
    ],
  }),
};

const AGENCIA = {
  id: 'agencia', orden: 40, estilo: 'editorial',
  nombre: { es: 'Agencia o estudio', en: 'Agency or studio' },
  descripcion: { es: 'Servicios profesionales: trabajos con filtro, proceso, planes y contacto', en: 'Professional services: filtered work, process, plans and contact' },
  plan: (T) => ({
    plan: 2,
    titulo: T('Trazo — Estudio de diseño web', 'Trazo — Web design studio'),
    secciones: [
      { bloque: 'navbar', variante: 'boton', valores: ['Trazo',
        [{ texto: T('Servicios', 'Services'), enlace: '#servicios' }, { texto: T('Precios', 'Pricing'), enlace: '#precios' }, { texto: T('Preguntas', 'FAQ'), enlace: '#preguntas' }],
        { texto: T('Pedir presupuesto', 'Get a quote'), enlace: '#contacto' }] },
      { bloque: 'hero', variante: 'claro', aparecer: 'palabras', valores: [
        T('Diseño web · San José', 'Web design · San José'),
        T('Webs para negocios que venden por WhatsApp', 'Websites for businesses that sell on WhatsApp'),
        T('Diseñamos y publicamos tu landing en dos semanas: textos, fotos, dominio y botón de WhatsApp incluidos.',
          'We design and launch your landing page in two weeks: copy, photos, domain and WhatsApp included.'),
        { texto: T('Pedir presupuesto', 'Get a quote'), enlace: '#contacto' },
        { texto: T('Ver servicios', 'See services'), enlace: '#servicios' },
      ] },
      { bloque: 'manifiesto', variante: 'oscuro', aparecer: 'cascada', valores: [
        T('Hemos publicado 140 landings desde 2019', 'We have launched 140 landing pages since 2019'),
        T('para cafeterías, clínicas, talleres y tiendas de todo el país.', 'for cafés, clinics, workshops and shops across the country.'),
        [['140', T('landings publicadas', 'landing pages live')], [T('14 días', '14 days'), T('de media hasta publicar', 'on average to launch')], ['4,9', T('de nota en Google', 'rating on Google')]],
      ] },
      { bloque: 'services', variante: 'iconos', aparecer: 'cascada', valores: [
        T('Lo que hacemos', 'What we do'),
        [[T('Landing de una página', 'One-page landing'), T('Diseño, textos y publicación en dos semanas.', 'Design, copy and launch in two weeks.')],
          [T('Tienda pequeña', 'Small shop'), T('Catálogo de hasta 40 productos y pedidos por WhatsApp.', 'Catalog of up to 40 products, orders on WhatsApp.')],
          [T('Fotos de producto', 'Product photos'), T('Sesión en tu local y 30 fotos editadas.', 'A shoot at your place and 30 edited photos.')],
          [T('Mantenimiento', 'Maintenance'), T('Cambios de textos, precios y fotos cada mes.', 'Monthly changes to copy, prices and photos.')]],
      ] },
      { bloque: 'gallery', variante: 'filtro', aparecer: 'fundido',
        categorias: [T('Restaurantes', 'Restaurants'), T('Belleza', 'Beauty'), T('Tiendas', 'Shops'), T('Restaurantes', 'Restaurants'), T('Belleza', 'Beauty'), T('Tiendas', 'Shops')],
        valores: [
          T('Trabajos recientes', 'Recent work'),
          [foto('1508766917616-d22f3f1eea14', 900, T('Cafetería en Escalante', 'Café in Escalante')),
            foto('1562322140-8baeececf3df', 900, T('Salón de belleza en Curridabat', 'Beauty salon in Curridabat')),
            foto('1556742049-0cfed4f6a45d', 900, T('Tienda de barrio en Moravia', 'Neighborhood shop in Moravia')),
            foto('1556740758-90de374c12ad', 900, T('Restaurante en Santa Ana', 'Restaurant in Santa Ana')),
            foto('1761839256840-7780a45b85dc', 900, T('Estudio de uñas en Heredia', 'Nail studio in Heredia')),
            foto('1764173039506-c5cc7b8ec14b', 900, T('Tienda de ropa en Cartago', 'Clothing shop in Cartago'))],
        ] },
      { bloque: 'tabs', variante: 'foto', aparecer: 'palabras', valores: [
        T('Cómo trabajamos', 'How we work'),
        [[T('Semana 1', 'Week 1'), T('Contenido y diseño', 'Content and design'), T('Una reunión de 45 minutos y te enviamos textos y propuesta visual.', 'One 45-minute meeting, then we send you copy and a visual proposal.'),
          foto('1498075702571-ecb018f3752d', 1100, T('Bocetos de letras sobre papel de calco', 'Lettering sketches on tracing paper'))],
          [T('Semana 2', 'Week 2'), T('Ajustes y publicación', 'Changes and launch'), T('Dos rondas de cambios, dominio, correo y ficha de Google Maps.', 'Two rounds of changes, domain, email and Google Maps listing.'),
            foto('1558174685-430919a96c8d', 1100, T('Portátil con una página web abierta', 'Laptop with a web page open'))],
          [T('Después', 'After'), T('Mantenimiento', 'Maintenance'), T('Cambios cada mes y un informe de visitas en tu correo.', 'Monthly changes and a visits report in your inbox.'),
            foto('1543269664-56d93c1b41a6', 1100, T('Clienta revisando su web en una tableta', 'Client checking her website on a tablet'))]],
      ] },
      { bloque: 'pricing', variante: 'tres', aparecer: 'cascada', valores: [
        T('Planes', 'Plans'),
        [['Landing', '₡390 000', [T('1 página', '1 page'), T('Dominio 1 año', 'Domain for 1 year'), T('Botón de WhatsApp', 'WhatsApp button')], { texto: T('Elegir', 'Choose'), enlace: '#contacto' }],
          [T('Tienda', 'Shop'), '₡690 000', [T('Hasta 40 productos', 'Up to 40 products'), T('Pedidos por WhatsApp', 'Orders on WhatsApp'), T('Fotos editadas', 'Edited photos')], { texto: T('Elegir', 'Choose'), enlace: '#contacto' }],
          [T('Mensual', 'Monthly'), '₡45 000', [T('Cambios cada mes', 'Monthly changes'), T('Informe de visitas', 'Visits report'), T('Copias de seguridad', 'Backups')], { texto: T('Elegir', 'Choose'), enlace: '#contacto' }]],
      ] },
      { bloque: 'testimonials', variante: 'cita', aparecer: 'fundido', valores: [
        T('“Desde que tenemos la landing, la mitad de las citas nos llegan por WhatsApp.”', '“Since we launched the landing page, half of our appointments come in on WhatsApp.”'),
        T('Mónica Vargas · Clínica dental Sonríe', 'Mónica Vargas · Sonríe dental clinic'),
      ] },
      { bloque: 'faq', variante: 'claro', aparecer: 'palabras', valores: [
        T('Preguntas frecuentes', 'Frequently asked questions'),
        [[T('¿Cuánto tarda?', 'How long does it take?'), T('Dos semanas desde que nos mandas textos y fotos.', 'Two weeks from when you send us copy and photos.')],
          [T('¿El dominio es mío?', 'Is the domain mine?'), T('Sí, se registra a tu nombre y te damos los accesos.', 'Yes, it is registered in your name and you get the logins.')],
          [T('¿Puedo cambiar textos después?', 'Can I change the copy later?'), T('Sí: te enseñamos en 20 minutos o lo hacemos con el plan mensual.', 'Yes: we show you how in 20 minutes or do it on the monthly plan.')],
          [T('¿Cómo se paga?', 'How do I pay?'), T('Mitad al empezar y mitad al publicar, por transferencia o SINPE.', 'Half up front and half at launch, by bank transfer or SINPE.')]],
      ] },
      { bloque: 'contact', variante: 'dividido', aparecer: 'fundido', valores: [
        T('Cuéntanos tu proyecto', 'Tell us about your project'),
        T('Te enviamos el presupuesto en menos de 24 horas.', 'We send you a quote in under 24 hours.'),
        '+506 0000 0000', 'hola@trazo.cr', T('Barrio Escalante, San José', 'Barrio Escalante, San José'),
        { texto: T('Escribir por WhatsApp', 'Message us on WhatsApp'), enlace: WA },
      ] },
      { bloque: 'footer', variante: 'columnas', valores: [
        'Trazo', T('Estudio de diseño web en San José.', 'Web design studio in San José.'),
        T('Sitio', 'Site'),
        [{ texto: T('Servicios', 'Services'), enlace: '#servicios' }, { texto: T('Precios', 'Pricing'), enlace: '#precios' }, { texto: T('Contacto', 'Contact'), enlace: '#contacto' }],
        T('Contacto', 'Contact'), 'hola@trazo.cr', '+506 0000 0000',
      ] },
    ],
  }),
};

const PLANTILLAS = [BARBERIA, YOGA, AGENCIA];

// ------------------------------------------------------------------ armar una plantilla en un idioma
const buscar = (raiz, f) => { let x = null; walk(raiz, (n) => { if (!x && f(n)) x = n; }); return x; };

function armar(pl, lengua) {
  const T = (es, en) => (lengua === 'en' ? en : es);
  const r = leerEntrada(JSON.stringify(pl.plan(T)), [], pl.estilo);
  if (r.errores.length) throw new Error(`${pl.id}/${lengua}: el plan tiene errores:\n${r.errores.join('\n')}`);
  if (r.avisos.length) console.warn(`${pl.id}/${lengua}: avisos del plan:\n- ${r.avisos.join('\n- ')}`);
  const secciones = r.secciones;
  const porBloque = (id) => secciones.find((s) => s.content.bloque?.id === id);

  // Ajustes de un clic: navbar fijo al hacer scroll y efectos al pasar el ratón (como la cafetería)
  const nav = porBloque('navbar');
  if (nav) Object.assign(nav.styles.base, { position: 'sticky', top: '0', zIndex: '50' });
  for (const s of secciones) {
    walk(s, (n) => {
      if (n.type === 'button' && n.name === 'Enlace' && s === nav) n.animation = { ...(n.animation ?? {}), hover: { effect: 'underline' } };
      else if (n.type === 'button') n.animation = { ...(n.animation ?? {}), hover: { effect: 'tint' } };
    });
  }
  for (const id of ['gallery', 'locales']) { const s = porBloque(id); if (s) walk(s, (n) => { if (n.type === 'image') n.animation = { ...(n.animation ?? {}), hover: { effect: 'bright' } }; }); }
  pl.ajustes?.(secciones, T, buscar, porBloque);

  const page = createPage();
  page.content.title = r.titulo;
  page.content.lang = lengua;
  page.content.estilo = r.estilo;
  page.content.waFlotante = '50600000000';
  page.styles.base.background = ESTILOS[r.estilo].MODOS.claro.bg; // sin franjas blancas mientras una sección aparece con fundido
  page.children = secciones;
  // en inglés: las anclas (#servicios -> #services) y algún texto de muestra que no se tocó
  if (lengua === 'en') traducirMuestras(page, 'en');
  const informe = {};
  const limpia = normalizePage(page, informe);
  if (informe.quitados) throw new Error(`${pl.id}/${lengua}: normalizePage quitó ${informe.quitados} valores`);
  // ¿Se quedó algún texto de muestra sin rellenar? (en español, los de muestra son los que tienen traducción en la tabla)
  if (lengua === 'es') {
    const sobran = [];
    const usados = new Set(JSON.stringify(pl.plan(T)).match(/"[^"]*"/g).map((s) => JSON.parse(s)));
    recorrerTextos(limpia, (x) => { if (tieneMuestra(x, 'en') && !usados.has(x)) sobran.push(x); });
    if (sobran.length) console.warn(`${pl.id}: textos de muestra sin rellenar: ${sobran.join(' | ')}`);
  }
  return limpia;
}

// ------------------------------------------------------------------ escribir
mkdirSync(CARPETA, { recursive: true });
const soloEmpaquetar = process.argv.includes('--solo-empaquetar');
if (!soloEmpaquetar) {
  const cafe = (f) => JSON.parse(readFileSync(f, 'utf8')).page;
  const todas = [
    { id: 'cafeteria', orden: 10, nombre: { es: 'Cafetería', en: 'Café' },
      descripcion: { es: 'Restaurante o café: carta, reserva de mesa, locales y opiniones', en: 'Restaurant or café: menu, table booking, locations and reviews' },
      paginas: { es: cafe('docs/demo-cafe.json'), en: cafe('docs/demo-cafe.en.json') } },
    ...PLANTILLAS.map((pl) => ({ id: pl.id, orden: pl.orden, nombre: pl.nombre, descripcion: pl.descripcion, paginas: { es: armar(pl, 'es'), en: armar(pl, 'en') } })),
  ];
  for (const p of todas) writeFileSync(`${CARPETA}/${p.id}.json`, JSON.stringify(p, null, 1));
  const iHtml = process.argv.indexOf('--html');
  if (iHtml !== -1) {
    const { exportHTML } = await import('../src/export/exporter.js');
    for (const p of todas) for (const l of ['es', 'en']) writeFileSync(`${process.argv[iHtml + 1]}/plantilla-${p.id}.${l}.html`, exportHTML(p.paginas[l]));
  }
}

// Empaquetar TODO lo que haya en la carpeta (también las que alguien dejó a mano), ordenado por "orden"
const archivos = readdirSync(CARPETA).filter((f) => f.endsWith('.json')).sort();
const lista = archivos.map((f) => {
  const p = JSON.parse(readFileSync(`${CARPETA}/${f}`, 'utf8'));
  if (!p.id || !p.paginas?.es) throw new Error(`${f}: le falta "id" o "paginas.es"`);
  for (const [l, pg] of Object.entries(p.paginas)) normalizePage(pg); // lanza si alguna página no sirve
  return p;
}).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
const datos = lista.map((p) => gzipSync(JSON.stringify(p), { level: 9 }).toString('base64'));
writeFileSync(`${CARPETA}/plantillas-data.js`,
  '// GENERADO por tools/gen-plantillas.mjs: no se edita a mano. Cada cadena = una plantilla de src/plantillas/*.json\n'
  + '// comprimida con gzip y en base64 (las descomprime ui/galeria.js con DecompressionStream).\n'
  + `export const PLANTILLAS_GZ = ${JSON.stringify(datos, null, 1)};\n`);
const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(`${lista.length} plantillas (${lista.map((p) => p.id).join(', ')}) → ${CARPETA}/plantillas-data.js, ${kb(datos.join('').length)}`);
