// NOMBRES DE LAS CAPAS EN OTROS IDIOMAS
// Los bloques ponen nombres en español a sus nodos ("Título", "Botón de acción"…) y ESOS se guardan en la página.
// Aquí solo se traduce lo que SE VE (Capas, inspector, Páginas en masa): la página no cambia, así que se puede
// cambiar de idioma cuando se quiera y un .json sirve igual en los dos. Un nombre que puso el usuario (o que no
// está en la tabla) se enseña tal cual.
// Si un bloque nuevo trae un nombre nuevo, añádelo aquí: tests/i18n.mjs falla si alguno se queda sin traducir.

import { idioma } from './index.js';

const TABLAS = {
  en: {
    'Acordeón': 'Accordion',
    'Autor': 'Author',
    'Aviso': 'Announcement',
    'Botones': 'Buttons',
    'Botón': 'Button',
    'Botón WhatsApp': 'WhatsApp button',
    'Botón de acción': 'Call to action',
    'Botón secundario': 'Secondary button',
    'Cabecera': 'Header',
    'Campo': 'Field',
    'Cargo': 'Role',
    'Carta': 'Menu',
    'Cifra': 'Stat',
    'Cita': 'Quote',
    'Columna': 'Column',
    'Columnas': 'Columns',
    'Contacto': 'Contact',
    'Contenedor': 'Container',
    'Contenido': 'Content',
    'Copyright': 'Copyright',
    'Correo': 'Email',
    'Círculo': 'Circle',
    'Dato': 'Info item',
    'Datos': 'Info',
    'Descripción': 'Description',
    'Detalle': 'Detail',
    'Detalles': 'Details',
    'Dirección': 'Address',
    'Días': 'Days',
    'Enlace': 'Link',
    'Enlaces': 'Links',
    'Escena': 'Scene',
    'Espacio': 'Spacer',
    'Estrella': 'Star',
    'Estrellas': 'Stars',
    'Etiqueta': 'Label',
    'Fila': 'Row',
    'Footer': 'Footer',
    'Foto': 'Photo',
    'Franja': 'Strip',
    'Frase': 'Phrase',
    'Frase apagada': 'Muted phrase',
    'Fuente': 'Source',
    'Galería': 'Gallery',
    'Grid': 'Grid',
    'Grupo': 'Group',
    'Grupos': 'Groups',
    'Hero': 'Hero',
    'Historia': 'Story',
    'Horario': 'Hours',
    'Horarios': 'Opening hours',
    'Horas': 'Times',
    'Icono': 'Icon',
    'Imagen': 'Image',
    'Imagen paso': 'Step image',
    'Legal': 'Legal',
    'Lema': 'Tagline',
    'Lista de locales': 'Venue list',
    'Local': 'Venue',
    'Locales': 'Venues',
    'Logo': 'Logo',
    'Lugar': 'Place',
    'Manifiesto': 'Manifesto',
    'Marca': 'Brand',
    'Marquesina': 'Marquee',
    'Marquesina cinta': 'Ribbon marquee',
    'Marquesina contorno': 'Outline marquee',
    'Marquesina logos': 'Logo marquee',
    'Mensaje': 'Message',
    'Navbar': 'Navbar',
    'Nombre': 'Name',
    'Nombre del grupo': 'Group name',
    'Nombre gigante': 'Giant name',
    'Nombre y detalle': 'Name and detail',
    'Nota': 'Note',
    'Número': 'Number',
    'Opciones': 'Options',
    'Opinión': 'Review',
    'Palabra': 'Word',
    'Paso': 'Step',
    'Pestaña': 'Tab',
    'Pestañas': 'Tabs',
    'Pie de portada': 'Hero footer',
    'Plan': 'Plan',
    'Plato': 'Dish',
    'Precio': 'Price',
    'Precios': 'Pricing',
    'Pregunta': 'Question',
    'Preguntas': 'Questions',
    'Producto': 'Product',
    'Página': 'Page',
    'Reserva': 'Booking',
    'Respuesta': 'Answer',
    'Sección': 'Section',
    'Segunda línea': 'Second line',
    'Separador': 'Divider',
    'Servicios': 'Services',
    'Subtítulo': 'Subtitle',
    'Tarjeta': 'Card',
    'Teléfono': 'Phone',
    'Testimonio': 'Testimonial',
    'Testimonios': 'Testimonials',
    'Texto': 'Text',
    'Texto inicial': 'Intro text',
    'Textos': 'Texts',
    'Título': 'Title',
    'Ubicación': 'Location',
    'Valor': 'Value',
    'Ventaja': 'Benefit',
    'Ventajas': 'Benefits',
  },
};

/** El nombre de una capa tal como se ve en el idioma del editor. "Foto 3" → "Photo 3" (traduce la parte sin el número). */
export function nombreVisible(nombre, lengua = idioma) {
  const tabla = TABLAS[lengua];
  if (!tabla || typeof nombre !== 'string') return nombre;
  if (Object.hasOwn(tabla, nombre)) return tabla[nombre];
  const m = /^(.*\S) (\d+)$/.exec(nombre);
  return m && Object.hasOwn(tabla, m[1]) ? `${tabla[m[1]]} ${m[2]}` : nombre;
}

/** ¿Tiene traducción este nombre en ese idioma? (para el test que vigila que no falte ninguno) */
export function tieneTraduccion(nombre, lengua) {
  const tabla = TABLAS[lengua] ?? {};
  return Object.hasOwn(tabla, nombre) || Object.hasOwn(tabla, String(nombre).replace(/ \d+$/, ''));
}
