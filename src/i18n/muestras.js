// TEXTOS DE MUESTRA DE LOS BLOQUES EN OTROS IDIOMAS
// Los bloques escriben sus textos de muestra en español ("Tu idea, en una landing inolvidable", "Preguntas frecuentes"…).
// Con el editor en otro idioma, lo que se AÑADE nace ya traducido: createBlock / createElement / createPage pasan el
// árbol nuevo por traducirMuestras. A diferencia de los nombres de capa (nombres.js), esto SÍ se guarda en la página:
// es contenido, y una página en inglés tiene que exportarse en inglés. Lo que ya está en la página no cambia.
// Solo se cambian textos que estén EXACTOS en la tabla; lo demás (precios sin moneda, horas…) se queda.
// Las ANCLAS de los bloques (#servicios, #contacto…) también nacen en el idioma (tabla ANCLAS): la sección y los
// enlaces que apuntan a ella cambian juntos, así que siguen funcionando.
// Si un bloque trae un texto nuevo, añádelo aquí: tests/i18n.mjs falla si alguno se queda sin traducir.

import { idioma } from './index.js';

/** Claves de content que no son textos para leer (no se traducen nunca). */
const SALTAR = new Set(['bloque', 'anchor', 'name', 'dir']);

const TABLAS = {
  en: {
    // aviso
    // textos neutros de los bloques (2026-12-07: antes hablaban de café; las entradas viejas se quedan para páginas ya guardadas)
    'Nuevo horario: abrimos los domingos de 9 a 14 h': 'New hours: open Sundays, 9 am to 2 pm',
    'Ver precios': 'See prices',
    'Tu foto': 'Your photo',
    'Foto': 'Photo',
    'Lo que ofrecemos y cuánto cuesta': 'What we offer and what it costs',
    'Servicio principal': 'Main service',
    'Qué incluye, en una línea': 'What it includes, in one line',
    '$25': '$25',
    'Segundo servicio': 'Second service',
    'Cuánto dura y para quién es': 'How long it takes and who it is for',
    '$40': '$40',
    'Tercer servicio': 'Third service',
    'Lo que lo hace distinto': 'What makes it different',
    '$60': '$60',
    'Extras': 'Extras',
    'Primer extra': 'First extra',
    'Se suma a cualquier servicio': 'Can be added to any service',
    '$10': '$10',
    'Segundo extra': 'Second extra',
    'Solo con cita previa': 'By appointment only',
    '$15': '$15',
    'Descargar los precios': 'Download the price list',
    'Reserva tu lugar para esta semana': 'Book your spot for this week',
    'Empresas': 'Businesses',
    'Pedidos para tu negocio': 'Orders for your business',
    'Abierto hoy de 9 a 18 h · Tu dirección': 'Open today 9 am to 6 pm · Your address',
    'Tu negocio': 'Your business',
    'en tu ciudad': 'in your city',
    'Una o dos frases con lo que ofreces, para quién es y por qué venir. Lo más concreto que tengas: horario, precio, zona.': 'One or two sentences on what you offer, who it is for and why to come. The most concrete things you have: hours, price, area.',
    'Una o dos frases con lo que ofreces y por qué venir. Pon lo concreto: horario, precio, zona.': 'One or two sentences on what you offer and why to come. Be concrete: hours, price, area.',
    'Hola, quiero reservar:': 'Hi, I\'d like to book:',
    'Nuestros locales': 'Our locations',
    'Sede centro': 'Downtown location',
    'Tu dirección, con una referencia para llegar': 'Your address, with a landmark to find it',
    'Sede norte': 'North location',
    'Centro comercial, local 4': 'Shopping center, unit 4',
    'Una frase que dice qué haces y desde cuándo': 'One sentence that says what you do and since when',
    'y otra, más apagada, que dice qué haces distinto.': 'and another, quieter one, that says what you do differently.',
    '12': '12',
    'años abiertos': 'years open',
    'como máximo para responder': 'at most to reply',
    '2 000': '2,000',
    'clientes atendidos': 'clients served',
    'Producto estrella': 'Best seller',
    'Tu producto más vendido': 'Your best-selling product',
    '$35': '$35',
    'Tamaño, presentación y opciones, en una línea.': 'Size, packaging and options, in one line.',
    'Medidas': 'Size',
    '20 × 30 cm': '8 × 12 in',
    'Garantía': 'Warranty',
    '1 año': '1 year',
    'De 2 a 3 días': '2 to 3 days',
    'Nos escribes': 'You message us',
    'Por WhatsApp o el formulario, con lo que necesitas.': 'On WhatsApp or through the form, with what you need.',
    'Te damos precio': 'We quote',
    'Precio y fecha cerrados en menos de 48 horas.': 'A fixed price and date in under 48 hours.',
    'Lo hacemos': 'We do it',
    'Y te avisamos en cada paso, sin que tengas que preguntar.': 'And we update you at every step, without you having to ask.',
    'Te lo entregamos': 'We deliver',
    'En la fecha acordada, con todo lo que pagaste.': 'On the agreed date, with everything you paid for.',
    'Cuatro pasos, de principio a fin': 'Four steps, start to finish',
    '“Me respondieron el mismo día, cobraron lo que dijeron y quedó tal como lo pedí.”': '“They replied the same day, charged what they said and it came out just as I asked.”',
    '“Puntuales y claros de principio a fin. Ya volví dos veces.”': '“On time and clear from start to finish. I have been back twice.”',
    '“Los fines de semana se llena: reserva con tiempo.”': '“It fills up on weekends: book ahead.”',
    'Nuevo: brunch los domingos de 8 a 14 h': 'New: Sunday brunch, 8 am to 2 pm',
    'Ver la carta': 'See the menu',
    // navbar
    'Mi Marca': 'My Brand',
    'Inicio': 'Home',
    'Servicios': 'Services',
    'Precios': 'Pricing',
    'Contacto': 'Contact',
    'Hablemos': "Let's talk",
    'Cotizar ahora': 'Get a quote',
    // hero
    'Tu idea, en una landing inolvidable': 'Your idea, as a landing page people remember',
    'Diseño a medida, animaciones suaves y cero complicaciones.': 'Custom design, smooth animations and zero hassle.',
    'Nuevo': 'New',
    'Hacemos que tu marca se note': 'We make your brand stand out',
    'Una landing clara, rápida y pensada para convertir visitas en clientes.': 'A clear, fast landing page built to turn visitors into customers.',
    'Empezar': 'Get started',
    'Ver más': 'See more',
    'Todo lo que tu negocio necesita': 'Everything your business needs',
    'Un hero en dos columnas: mensaje a la izquierda, imagen a la derecha.': 'A two-column hero: message on the left, image on the right.',
    'Cotizar': 'Get a quote',
    'Imagen principal': 'Main image',
    'Un lugar que se queda en la memoria': 'A place you remember',
    'Sube tu foto en el panel "Fondo e imagen" y ajusta la capa oscura para que el texto se lea.': 'Upload your photo in the "Background and image" panel and adjust the dark overlay so the text stays readable.',
    'Reservar': 'Book',
    'Abierto hoy de 7 a 19 h · Calle 33, Barrio Escalante': 'Open today 7 am to 7 pm · Calle 33, Barrio Escalante',
    'Café de especialidad': 'Specialty coffee',
    'tostado en San José': 'roasted in San José',
    'Tostamos en el barrio cada semana. Ven por un espresso, quédate a desayunar o llévate tu bolsa a casa.': 'We roast in the neighborhood every week. Come for an espresso, stay for breakfast or take a bag home.',
    'Reservar mesa': 'Book a table',
    'Tostamos en el barrio cada semana. Ven por un espresso o quédate a desayunar.': 'We roast in the neighborhood every week. Come for an espresso or stay for breakfast.',
    'Hola, quiero reservar mesa:': "Hi, I'd like to book a table:",
    'Día': 'Day',
    'Hoy, Mañana, Sábado, Domingo': 'Today, Tomorrow, Saturday, Sunday',
    'Hora': 'Time',
    'Personas': 'People',
    '2, 1, 3, 4, 5 o más': '2, 1, 3, 4, 5 or more',
    'Reservar por WhatsApp': 'Book on WhatsApp',
    'Hazlo con estilo': 'Do it in style',
    'Un mensaje directo, con espacio para respirar.': 'A direct message, with room to breathe.',
    'Quiero la mía': 'I want mine',
    // manifiesto
    'Tostamos el café cada martes a dos cuadras de aquí': 'We roast our coffee every Tuesday two blocks from here',
    'y lo compramos directo a seis fincas de Tarrazú y Naranjo.': 'and buy it straight from six farms in Tarrazú and Naranjo.',
    'fincas de Tarrazú y Naranjo': 'farms in Tarrazú and Naranjo',
    '48 h': '48 h',
    'del tueste a tu taza': 'from roast to your cup',
    'abiertos en Escalante': 'open in Escalante',
    // services
    'Lo que hacemos': 'What we do',
    'Diseño': 'Design',
    'Interfaces claras que se sienten únicas.': 'Clear interfaces that feel like yours.',
    'Animación': 'Animation',
    'Movimiento con intención, sin lag.': 'Motion with purpose, no lag.',
    'Entrega': 'Delivery',
    'Un solo archivo listo para publicar.': 'One file, ready to publish.',
    'Por qué elegirnos': 'Why choose us',
    'Rápido': 'Fast',
    'Cargas en un parpadeo.': 'Loads in a blink.',
    'A tu medida': 'Made for you',
    'Cada detalle según tu marca.': 'Every detail matches your brand.',
    'Móvil primero': 'Mobile first',
    'Se ve perfecto en cualquier pantalla.': 'Looks right on any screen.',
    'Nuestros servicios': 'Our services',
    'Marca': 'Branding',
    'Identidad que se queda en la memoria.': 'An identity people remember.',
    'Web': 'Web',
    'Sitios que cargan rápido y convierten.': 'Sites that load fast and convert.',
    'Contenido': 'Content',
    'Textos e imágenes con intención.': 'Copy and images with purpose.',
    'Cómo trabajamos': 'How we work',
    'Conversamos': 'We talk',
    'Entendemos tu negocio y lo que necesitas.': 'We learn about your business and what you need.',
    'Diseñamos': 'We design',
    'Te mostramos una propuesta visual.': 'We show you a visual proposal.',
    'Publicamos': 'We launch',
    'Entregamos tu landing lista para usar.': 'You get your landing page ready to use.',
    // carta
    'Foto de la carta': 'Menu photo',
    'La carta': 'The menu',
    'Café, desayunos y pan': 'Coffee, breakfast and bread',
    'Café': 'Coffee',
    'Espresso de la casa': 'House espresso',
    'Tarrazú, notas de cacao y naranja': 'Tarrazú, notes of cocoa and orange',
    'Flat white': 'Flat white',
    'Doble ristretto y leche texturizada': 'Double ristretto and steamed milk',
    'Filtrado V60': 'V60 pour-over',
    'El origen de la semana, al momento': "This week's origin, brewed to order",
    'Para comer': 'To eat',
    'Tostada de masa madre': 'Sourdough toast',
    'Aguacate, huevo pochado y chile de la casa': 'Avocado, poached egg and house chili',
    'Croissant de almendra': 'Almond croissant',
    'Horneado cada mañana': 'Baked every morning',
    'Descargar la carta': 'Download the menu',
    '₡1 400': '$3.50',
    '₡2 300': '$4.75',
    '₡2 600': '$5.25',
    '₡4 200': '$9',
    '₡2 100': '$4.25',
    // producto
    'Foto del producto': 'Product photo',
    'Café en casa': 'Coffee at home',
    'Nuestra mezcla, recién tostada': 'Our blend, freshly roasted',
    'Bolsa de 340 g, en grano o molido a tu gusto.': '12 oz bag, whole bean or ground the way you like.',
    'Origen': 'Origin',
    'Tarrazú y Naranjo': 'Tarrazú and Naranjo',
    'Notas': 'Notes',
    'Cacao, panela, naranja': 'Cocoa, brown sugar, orange',
    'Tueste': 'Roast',
    'Medio, cada martes': 'Medium, every Tuesday',
    'Pedir por WhatsApp': 'Order on WhatsApp',
    '₡7 500': '$16',
    // gallery
    'Galería': 'Gallery',
    'Foto 1': 'Photo 1',
    'Foto 2': 'Photo 2',
    'Foto 3': 'Photo 3',
    'Foto 4': 'Photo 4',
    'Foto 5': 'Photo 5',
    'Foto 6': 'Photo 6',
    'Nuestro trabajo': 'Our work',
    'Momentos': 'Moments',
    'Proyectos': 'Projects',
    'Portafolio': 'Portfolio',
    // testimonials
    'Lo que dicen de nosotros': 'What people say about us',
    '“Quedó mejor de lo que imaginaba. Súper rápido.”': '“Better than I imagined. Super fast.”',
    'Ana Mora': 'Ana Mora',
    'Dueña de cafetería': 'Coffee shop owner',
    '“Mis clientes ahora me escriben directo por WhatsApp.”': '“My customers now message me straight on WhatsApp.”',
    'Luis Rojas': 'Luis Rojas',
    'Fotógrafo': 'Photographer',
    '“Se ve profesional y carga volando en el celular.”': '“It looks professional and loads in a flash on my phone.”',
    'Sofía Vega': 'Sofía Vega',
    'Estilista': 'Hairstylist',
    '“Pasamos de tener una página olvidada a recibir clientes cada semana.”': '“We went from a forgotten website to new customers every week.”',
    'Carla Jiménez · Directora, Estudio Aurora': 'Carla Jiménez · Director, Estudio Aurora',
    'Clientes felices': 'Happy clients',
    'María León': 'María León',
    '“Atención de primera.”': '“First-class service.”',
    'Pablo Soto': 'Pablo Soto',
    '“Entregaron antes de lo prometido.”': '“They delivered ahead of schedule.”',
    'Daniela Cruz': 'Daniela Cruz',
    '“Lo recomiendo sin dudar.”': '“I recommend them without a doubt.”',
    'Opiniones de clientes': 'Customer reviews',
    'de 5 · 320 opiniones en Google': 'out of 5 · 320 Google reviews',
    '“El flat white más rico de San José y un sitio donde da gusto quedarse.”': '“The best flat white in San José, and a place you want to stay.”',
    'Andrea · Google': 'Andrea · Google',
    '“Me explicaron cada origen sin pizca de postureo. Volví con mi bolsa.”': '“They walked me through every origin with zero pretension. I left with a bag.”',
    'Diego · Google': 'Diego · Google',
    '“El brunch del domingo vale la espera. Reserva antes.”': '“Sunday brunch is worth the wait. Book ahead.”',
    'Mariela · Google': 'Mariela · Google',
    'Opiniones': 'Reviews',
    '“Una experiencia impecable de principio a fin.”': '“A flawless experience from start to finish.”',
    'Marco Díaz': 'Marco Díaz',
    'Emprendedor': 'Entrepreneur',
    '“Entendieron justo lo que quería transmitir.”': '“They understood exactly what I wanted to say.”',
    'Elena Pérez': 'Elena Pérez',
    'Abogada': 'Lawyer',
    // pricing
    'Planes y precios': 'Plans and pricing',
    'Básico': 'Basic',
    '1 sección': '1 section',
    'Diseño limpio': 'Clean design',
    'Entrega en 3 días': 'Delivered in 3 days',
    'Elegir': 'Choose',
    'Pro': 'Pro',
    'Hasta 5 secciones': 'Up to 5 sections',
    'Animaciones': 'Animations',
    'Entrega en 5 días': 'Delivered in 5 days',
    'Total': 'Complete',
    'Página completa': 'Full page',
    'Animaciones avanzadas': 'Advanced animations',
    'Soporte 30 días': '30 days of support',
    'Elige tu plan': 'Choose your plan',
    'Mensual': 'Monthly',
    '$29/mes': '$29/mo',
    'Todo incluido': 'Everything included',
    'Cancela cuando quieras': 'Cancel anytime',
    'Anual': 'Yearly',
    '$249/año': '$249/yr',
    '2 meses gratis': '2 months free',
    'Starter': 'Starter',
    '1 página': '1 page',
    'Hosting incluido': 'Hosting included',
    'Business': 'Business',
    '3 páginas': '3 pages',
    'Dominio propio': 'Custom domain',
    'Studio': 'Studio',
    'Páginas ilimitadas': 'Unlimited pages',
    'Soporte prioritario': 'Priority support',
    'Tarifas': 'Rates',
    'Consulta': 'Consultation',
    'Una charla para conocer tu proyecto': 'A call to get to know your project',
    'Gratis': 'Free',
    'Landing': 'Landing',
    'Una página completa y animada': 'A complete, animated page',
    'Mantenimiento': 'Maintenance',
    'Cambios y ajustes mensuales': 'Monthly changes and tweaks',
    // tabs
    'Idea': 'Idea',
    'Empezamos por escuchar': 'We start by listening',
    'Una charla corta para entender qué quieres contar y a quién.': 'A short call to understand what you want to say, and to whom.',
    'Lo dibujamos contigo': 'We sketch it with you',
    'Te enseñamos una propuesta y la ajustamos hasta que te guste.': 'We show you a proposal and adjust it until you love it.',
    'Lista para publicar': 'Ready to publish',
    'Recibes tu página en un solo archivo, lista para subir.': 'You get your page as a single file, ready to upload.',
    'Lo que ofrecemos': 'What we offer',
    'Una imagen que se recuerda': 'A look people remember',
    'Colores, letras y fotos que hablan de tu marca.': 'Colors, type and photos that speak for your brand.',
    'Páginas rápidas': 'Fast pages',
    'Cargan al instante y se ven bien en cualquier pantalla.': 'They load instantly and look good on any screen.',
    'Textos con intención': 'Copy with purpose',
    'Escribimos lo justo para que te entiendan y te escriban.': 'We write just enough for people to get it and get in touch.',
    // faq
    'Preguntas frecuentes': 'Frequently asked questions',
    '¿Cuánto tarda?': 'How long does it take?',
    'Depende del proyecto; casi siempre entre una y dos semanas.': 'It depends on the project; usually one to two weeks.',
    '¿Qué necesito para empezar?': 'What do I need to get started?',
    'Tus textos, tu logo y unas fotos. Si no los tienes, te ayudamos.': "Your copy, your logo and a few photos. If you don't have them, we'll help.",
    '¿Puedo cambiarla después?': 'Can I change it later?',
    'Sí. La página es tuya y se puede editar cuando quieras.': "Yes. The page is yours and you can edit it whenever you like.",
    'Dudas comunes': 'Common questions',
    // locales
    'Dónde estamos': 'Where to find us',
    'Dos locales en San José': 'Two locations in San José',
    'Local de Escalante': 'Escalante location',
    'Escalante': 'Escalante',
    'Calle 33, frente al parque, San José': 'Calle 33, across from the park, San José',
    'Lunes a viernes': 'Monday to Friday',
    'Sábado': 'Saturday',
    'Domingo': 'Sunday',
    'Cómo llegar': 'Get directions',
    'Escribir': 'Message us',
    'Local de Santa Ana': 'Santa Ana location',
    'Santa Ana': 'Santa Ana',
    'Centro comercial Río Oro, local 4': 'Río Oro shopping center, unit 4',
    'Cerrado': 'Closed',
    // scene
    'Del grano a tu taza': 'From bean to cup',
    'Así llega el café a tu casa': 'How the coffee gets to your home',
    'Paso 1': 'Step 1',
    'Compramos el grano': 'We buy the beans',
    'Directo a seis fincas de Tarrazú y Naranjo, sin intermediarios.': 'Straight from six farms in Tarrazú and Naranjo, no middlemen.',
    'Paso 2': 'Step 2',
    'Tostamos los martes': 'We roast on Tuesdays',
    'En tandas de 12 kilos, para que te llegue con menos de una semana.': 'In 25 lb batches, so it reaches you less than a week after roasting.',
    'Paso 3': 'Step 3',
    'Molemos al pedirlo': 'We grind to order',
    'Para espresso, prensa francesa o goteo: dinos cómo lo preparas.': 'For espresso, French press or drip: tell us how you brew.',
    'Paso 4': 'Step 4',
    'Te llega a casa': 'It arrives at your door',
    'Envío en San José el mismo día si pides antes de las 11.': 'Same-day delivery in San José if you order before 11 am.',
    'Primero, una idea': 'First, an idea',
    'Luego, el diseño': 'Then, the design',
    'Y al final, tu landing': 'And finally, your landing page',
    'Mira cómo cambia mientras bajas': 'Watch it change as you scroll',
    // marquesina
    'Estrategia': 'Strategy',
    'Diseño a medida': 'Custom design',
    'Entrega rápida': 'Fast delivery',
    'Soporte cercano': 'Hands-on support',
    'Resultados reales': 'Real results',
    'Sin letra chica': 'No fine print',
    // contact
    '¿Hablamos?': 'Shall we talk?',
    'Cuéntanos tu idea y te respondemos hoy mismo.': "Tell us your idea and we'll reply today.",
    'Escríbenos por WhatsApp': 'Message us on WhatsApp',
    'Pide tu cotización': 'Request a quote',
    'Respuesta en menos de 24 horas.': 'Reply in under 24 hours.',
    'Lun a Vie · 8:00 – 18:00': 'Mon to Fri · 8 am – 6 pm',
    'Estamos a un mensaje': "We're one message away",
    'Escríbenos y armamos juntos tu proyecto.': "Write to us and we'll build your project together.",
    'hola@tumarca.com': 'hello@yourbrand.com',
    'San José, Costa Rica': 'San José, Costa Rica',
    'Reserva tu mesa para el fin de semana': 'Book your table for the weekend',
    'Empecemos hoy': "Let's start today",
    'Un mensaje y tu proyecto está en marcha.': 'One message and your project is underway.',
    // footer
    '© 2026 Todos los derechos reservados': '© 2026 All rights reserved',
    'Landings que se sienten vivas.': 'Landing pages that feel alive.',
    'Sitio': 'Site',
    'Escríbenos': 'Write to us',
    'WhatsApp +506 0000 0000': 'WhatsApp +506 0000 0000',
    'Síguenos': 'Follow us',
    'Instagram · TikTok': 'Instagram · TikTok',
    'Mayoristas': 'Wholesale',
    'Café para tu negocio': 'Coffee for your business',
    'Almendro': 'Almendro',
    '© 2026 Café Almendro': '© 2026 Café Almendro',
    '© 2026 Mi Marca': '© 2026 My Brand',
    // elementos sueltos y página nueva
    'Nuevo título': 'New heading',
    'Escribe aquí tu texto.': 'Write your text here.',
    'Botón': 'Button',
    'Imagen': 'Image',
    'Mi landing': 'My landing page',
  },
};

/** Anclas de los bloques en otros idiomas (las que trae cada bloque en `ancla` y las de sus enlaces). */
const ANCLAS = {
  en: {
    inicio: 'home', servicios: 'services', precios: 'pricing', contacto: 'contact', preguntas: 'faq',
    carta: 'menu', locales: 'locations', tienda: 'shop', proceso: 'process',
  },
};

/** Ancla de un bloque en ese idioma ('servicios' -> 'services'); si no está en la tabla, la misma. */
export const traducirAncla = (ancla, lengua = idioma) => ANCLAS[lengua]?.[ancla] ?? ancla;

/** Todas las formas conocidas de un ancla (la española y sus traducciones), para casar enlaces escritos en otro idioma. */
export function formasDeAncla(ancla) {
  for (const [es, porIdioma] of Object.entries(ANCLAS.en)) {
    if (ancla === es || ancla === porIdioma) return [es, ...Object.values(ANCLAS).map((t) => t[es]).filter(Boolean)];
  }
  return [ancla];
}

/** Llama fn(texto, guardar) por cada texto de content del árbol (los de SALTAR no). guardar(nuevo) lo cambia ahí mismo. */
export function recorrerTextos(nodo, fn) {
  const ver = (obj) => {
    if (Array.isArray(obj)) {
      obj.forEach((v, i) => { if (typeof v === 'string') fn(v, (x) => { obj[i] = x; }); else ver(v); });
    } else if (obj && typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj)) {
        if (SALTAR.has(k)) continue;
        if (typeof v === 'string') fn(v, (x) => { obj[k] = x; }); else ver(v);
      }
    }
  };
  const andar = (n) => { ver(n.content); (n.children ?? []).forEach(andar); };
  andar(nodo);
}

/** Traduce (en el sitio) los textos de muestra de un árbol recién creado. En español no hace nada. Devuelve el mismo nodo. */
export function traducirMuestras(nodo, lengua = idioma) {
  const tabla = TABLAS[lengua];
  if (!tabla || !nodo) return nodo;
  const anclas = ANCLAS[lengua] ?? {};
  recorrerTextos(nodo, (texto, guardar) => {
    if (Object.hasOwn(tabla, texto)) guardar(tabla[texto]);
    else if (texto.startsWith('#') && Object.hasOwn(anclas, texto.slice(1))) guardar('#' + anclas[texto.slice(1)]); // enlace #ancla
  });
  const andar = (n) => {
    if (n.content && Object.hasOwn(anclas, n.content.anchor ?? '')) n.content.anchor = anclas[n.content.anchor];
    (n.children ?? []).forEach(andar);
  };
  andar(nodo);
  return nodo;
}

/** ¿Está este texto en la tabla de ese idioma? (para el test que vigila que no falte ninguno) */
export const tieneMuestra = (texto, lengua) => Object.hasOwn(TABLAS[lengua] ?? {}, texto);

/** Lo que hace falta traducir: lo que lleva letras o colones/euros (horas, cifras, precios en dólares y anclas, no). */
export const esTextoDeMuestra = (texto) => !/^(#|https?:|data:|mailto:|tel:)/.test(texto) && (/\p{L}/u.test(texto) || /[₡€]/.test(texto));
