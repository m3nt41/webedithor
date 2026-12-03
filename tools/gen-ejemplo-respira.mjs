// Genera docs/ejemplo-respira.json y .html: una landing completa hecha CON UN SCRIPT, como recomienda AGENTS.md (camino A).
// Es la prueba de la fase B de la IA (2026-12-03): un "agente nuevo" con solo AGENTS.md y docs/referencia-json.md.
// Estudio de yoga ficticio con casi todas las funciones: menú móvil, foto 3D, cascadas, pestañas, galería con filtro,
// carrusel, acordeón, marquesina y scroll suave. Uso: node tools/gen-ejemplo-respira.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from '../src/core/tree.js';
import { createBlock } from '../src/blocks/index.js';
import { huecosDe } from '../src/core/plan.js';
import { MODOS, H2, H3 } from '../src/blocks/tema.js';
import { exportHTML } from '../src/export/exporter.js';

/** Pone textos (y enlaces) en los huecos de un bloque, en orden. */
function textos(bloque, valores) {
  const h = huecosDe(bloque);
  valores.forEach((v, i) => {
    if (v == null) return;
    const nodo = h[i];
    if (typeof v === 'object') Object.assign(nodo.content, v);
    else if (nodo.type === 'image') nodo.content.alt = v;
    else nodo.content.text = v;
  });
  return bloque;
}

const titulo = (text, modo, extra = {}) => n('heading', { content: { text, level: 2 }, styles: { ...H2.d, margin: '0', textAlign: 'center', color: MODOS[modo].fg, ...extra }, mobile: { ...H2.m } });
const parrafo = (text, modo, extra = {}) => n('text', { content: { text }, styles: { margin: '0', lineHeight: '1.6', color: MODOS[modo].sec, ...extra } });
const seccion = (anchor, modo, hijos, extra = {}) => n('section', { content: { anchor }, styles: { display: 'flex', flexDirection: 'column', gap: '32px', padding: '96px 24px', background: MODOS[modo].bg, color: MODOS[modo].fg, ...extra }, mobile: { padding: '64px 20px' }, children: hijos });

const page = n('page', { name: 'Página', content: { title: 'Respira — Estudio de yoga', lang: 'es', description: 'Clases de yoga para todos los niveles en San José: vinyasa, yin y meditación. Reserva tu primera clase.', smoothScroll: true } });

// 1. Navbar
const nav = textos(createBlock('navbar', 'claro'), ['Respira', { text: 'Inicio', href: '#inicio' }, { text: 'Clases', href: '#clases' }, { text: 'Precios', href: '#precios' }, { text: 'Preguntas', href: '#preguntas' }, { text: 'Reservar', href: '#contacto' }]);

// 2. Hero dividido con la foto inclinándose hacia el ratón (3D) y entrada en cascada
const hero = textos(createBlock('hero', 'dividido'), ['Yoga para respirar mejor', 'Clases pequeñas, a tu ritmo, en el centro de San José.', { text: 'Reserva tu primera clase', href: '#contacto' }, 'Una clase de yoga al atardecer']);
huecosDe(hero)[3].animation = { tresd: { effect: 'raton', fuerza: 'suave' } };
hero.animation = { stagger: { effect: 'up', step: 0.12 } };
huecosDe(hero)[2].animation = { hover: { effect: 'tint' } };

// 3. Servicios con cascada
const servicios = textos(createBlock('services', 'iconos'), ['Qué practicamos', 'Vinyasa', 'Movimiento y respiración en una sola fluidez.', 'Yin', 'Posturas largas para soltar tensión.', 'Meditación', 'Diez minutos que cambian el día.']);
servicios.content.anchor = 'servicios';
servicios.animation = { stagger: { effect: 'up', step: 0.1 } };

// 4. Horarios con pestañas
const dia = (nombre, clases) => n('container', { name: nombre, styles: { display: 'flex', flexDirection: 'column', gap: '12px' }, children: [
  n('heading', { content: { text: nombre, level: 3 }, styles: { ...H3.d, margin: '0' }, mobile: { ...H3.m } }),
  ...clases.map((c) => parrafo(c, 'claro2', { color: MODOS.claro2.fg })),
] });
const horarios = n('container', { name: 'Horarios', styles: { display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', maxWidth: '720px', margin: '0 auto' }, children: [
  dia('Mañanas', ['7:00 — Vinyasa suave', '9:00 — Yin', '10:30 — Meditación guiada']),
  dia('Tardes', ['17:30 — Vinyasa', '19:00 — Yin y respiración']),
  dia('Fin de semana', ['Sábado 9:00 — Clase abierta para principiantes', 'Domingo 10:00 — Meditación y estiramientos', 'Domingo 11:30 — Yin largo']),
] });
horarios.animation = { pestanas: { effect: 'linea', vel: 'medio' } };
const clases = seccion('clases', 'claro2', [titulo('Horarios', 'claro2'), horarios]);

// 5. Galería con filtro
const galeria = textos(createBlock('gallery', 'cuadricula'), ['El estudio', 'Sala principal', 'Clase de vinyasa', 'Rincón de meditación', 'Clase de yin', 'Recepción', 'Esterillas y bloques']);
const rejilla = galeria.children.find((h) => h.type === 'container');
rejilla.animation = { filtro: { effect: 'fundido', vel: 'medio', rebote: 'suave' } };
['Espacio', 'Clases', 'Espacio', 'Clases', 'Espacio', 'Espacio'].forEach((c, i) => { rejilla.children[i].animation = { filtroitem: { cats: c } }; });

// 6. Testimonios en carrusel
const testimonios = textos(createBlock('testimonials', 'tarjetas'), ['Lo que dicen', '“Salgo de cada clase con la cabeza en silencio.”', 'Marta', 'Alumna desde 2024', '“Por fin un sitio sin prisas ni espejos.”', 'Diego', 'Principiante', '“El yin me cambió las noches.”', 'Lucía', 'Alumna de tardes']);
const pista = testimonios.children.find((h) => h.type === 'container');
pista.animation = { carrusel: { effect: 'tarjeta', ver: '2' } };

// 7. Precios
const precios = textos(createBlock('pricing', 'tres'), ['Precios', 'Clase suelta', '₡6.000', 'Una clase', 'Cualquier horario', 'Esterilla incluida', { text: 'Reservar', href: '#contacto' }, 'Bono 10', '₡50.000', '10 clases', 'Válido 3 meses', 'Comparte con alguien', { text: 'Comprar bono', href: '#contacto' }, 'Mensual', '₡65.000', 'Clases ilimitadas', 'Una meditación privada', 'Descuento en talleres', { text: 'Empezar', href: '#contacto' }]);
precios.content.anchor = 'precios';

// 8. Preguntas en acordeón
const pregunta = (p, r) => n('container', { name: p, styles: { display: 'flex', flexDirection: 'column', gap: '10px', padding: '18px 0', borderBottom: `1px solid ${MODOS.claro.linea}` }, children: [
  n('heading', { content: { text: p, level: 3 }, styles: { ...H3.d, margin: '0' }, mobile: { ...H3.m } }),
  parrafo(r, 'claro'),
] });
const faq = n('container', { name: 'Preguntas', styles: { display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '720px', margin: '0 auto' }, children: [
  pregunta('¿Necesito experiencia?', 'No. Los sábados hay clase abierta para empezar desde cero.'),
  pregunta('¿Qué tengo que traer?', 'Ropa cómoda y agua. Las esterillas y los bloques los ponemos nosotros.'),
  pregunta('¿Puedo cancelar una reserva?', 'Sí, hasta dos horas antes, sin coste.'),
] });
faq.animation = { acordeon: { effect: 'una', primera: 'si', icono: 'mas', vel: 'medio' } };
const preguntas = seccion('preguntas', 'claro', [titulo('Preguntas', 'claro'), faq]);

// 9. Marquesina
const marquesina = textos(createBlock('marquesina', 'contornoOscuro'), ['Respira', 'Muévete', 'Suelta', 'Descansa', 'Vuelve']);

// 10. Contacto y pie
const contacto = textos(createBlock('contact', 'dividido'), ['Ven a probar', 'Tu primera clase es gratis. Escríbenos y te reservamos sitio.', '+506 0000 0000', 'hola@respira.example', 'San José, Costa Rica', { text: 'Escríbenos por WhatsApp', href: '#contacto' }]);
contacto.content.anchor = 'contacto';
const pie = textos(createBlock('footer', 'columnas'), ['Respira', 'Estudio de yoga en San José.', 'Estudio', { text: 'Inicio', href: '#inicio' }, { text: 'Clases', href: '#clases' }, { text: 'Precios', href: '#precios' }, 'Contacto', 'hola@respira.example', '+506 0000 0000']);

page.children.push(nav, hero, servicios, clases, galeria, testimonios, precios, preguntas, marquesina, contacto, pie);
writeFileSync('docs/ejemplo-respira.json', JSON.stringify({ app: 'editor-landings', version: 1, page }, null, 2) + '\n');
writeFileSync('docs/ejemplo-respira.html', exportHTML(page));
console.log('docs/ejemplo-respira.json y .html generados');
