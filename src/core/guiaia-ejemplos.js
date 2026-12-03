// EJEMPLOS DE LA GUÍA PARA IA (plan 2, fase C). Datos reales: los usan guiaia.js, tools/gen-guia-ia.mjs y los tests.
// "valores" va en el orden del molde de la variante (core/molde.js): un valor por hueco y un array por lista.
//   texto -> título o texto · { texto, enlace } -> botón · null -> foto (queda de relleno).
// El test los aplica con el importador y comprueba que no haya avisos, que TODOS los textos sean propios (ninguno
// del ejemplo de la variante), que respeten los límites y que cada enlace #ancla apunte a una sección que existe.

const sec = (bloque, variante, valores, extra = {}) => ({ bloque, variante, valores, ...extra });
const b = (texto, enlace) => ({ texto, enlace });

// Ejemplo 1 (2026-12-03): la composición de las webs reales que le gustaron a m3nt41 (estilo Cálido, portada con foto,
// manifiesto, carta, locales, franja y pie con nombre gigante), para que la IA no repita siempre el mismo esqueleto.
const cafeteria = () => ({
  plan: 2, titulo: 'Panadería La Hogaza', estilo: 'calido', secciones: [
    sec('aviso', 'oscuro', ['Pan de muerto todo noviembre, por encargo', b('Encargar', '#contacto')]),
    sec('navbar', 'boton', ['La Hogaza', [b('El pan', '#carta'), b('Dónde', '#locales')], b('Encargar', '#contacto')]),
    sec('hero', 'foto', ['Hoy horneamos desde las 6:00 · Sabana Norte', 'Pan de masa madre', 'con 30 horas de calma', 'Harinas de molino, fermentación lenta y horno de piedra. Pasa temprano: a mediodía ya no queda.', b('Encargar pan', '#contacto'), b('Ver el pan', '#carta')],
      { fondo: 'https://ejemplo.com/fotos/la-hogaza.jpg', aparecer: 'palabras' }),
    sec('manifiesto', 'claro', ['Amasamos de madrugada para que', 'el pan llegue tibio a tu mesa, sin aditivos ni prisas.', [['30 h', 'de fermentación'], ['4', 'harinas de molino'], ['2015', 'horneando aquí']]], { aparecer: 'cascada' }),
    sec('carta', 'claro', [null, 'El pan', 'Lo que sale del horno', [['Panes', [['Hogaza de campo', 'Trigo y centeno, corteza crujiente', '₡3 200'], ['Baguette', 'Larga fermentación', '₡1 500']]], ['Dulces', [['Rol de canela', 'Con glaseado de vainilla', '₡1 800']]]], b('Encargar', '#contacto'), b('Lista de precios', '#')], { aparecer: 'fundido' }),
    sec('testimonials', 'nota', ['Lo que dicen los vecinos', '4,9', 'de 5 · 210 opiniones en Google', [['La hogaza dura toda la semana.', 'Silvia · Google'], ['El rol de canela vale el madrugón.', 'Tomás · Google'], ['Te explican cada pan con cariño.', 'Inés · Google'], ['Encargué para una fiesta y todo puntual.', 'Raúl · Google']]], { efecto: 'carrusel' }),
    sec('locales', 'claro', ['Visítanos', 'Un horno, una barra', [[null, 'Sabana Norte', 'Avenida 3, junto a la escuela', [['Lunes a sábado', '6:00 – 18:00'], ['Domingos y feriados', '7:00 – 12:00']], b('Cómo llegar', 'https://maps.google.com/?q=Sabana+Norte'), b('Escribir', 'https://wa.me/50600000000')]]], { efecto: '3d' }),
    sec('contact', 'franja', ['Encarga tu pan para el fin de semana', b('Encargar por WhatsApp', 'https://wa.me/50600000000')]),
    sec('footer', 'gigante', [[['Encargos', 'Por WhatsApp, un día antes'], ['Redes', 'Instagram']], 'Hogaza', '© 2026 La Hogaza', 'San José']),
  ],
});

const masajes = () => ({
  plan: 2, titulo: 'Estudio Magnolia', secciones: [
    sec('navbar', 'boton', ['Estudio Magnolia', [b('Inicio', '#inicio'), b('Tarifas', '#precios')], b('Agendar cita', '#contacto')]),
    sec('hero', 'dividido', ['Bienestar sin prisa', 'Masajes y terapias en un espacio tranquilo, a tu ritmo.', b('Agendar cita', '#contacto'), null], { aparecer: 'palabras' }),
    sec('tabs', 'linea', ['Terapias', [['Relajante', 'Para soltar la semana', 'Presión suave, aceites tibios y música tranquila.'], ['Descontracturante', 'Para la espalda cargada', 'Trabajo profundo en cuello, hombros y espalda.']]]),
    sec('pricing', 'dos', ['Sesiones y bonos', [['Sesión', '₡25.000', ['60 minutos', 'Aromaterapia incluida'], b('Reservar', '#contacto')], ['Bono de 5', '₡110.000', ['5 sesiones', 'Válido 3 meses'], b('Reservar bono', '#contacto')]]], { aparecer: 'cascada' }),
    sec('contact', 'oscuro', ['Agenda tu masaje', 'Escríbenos y te guardamos el mejor horario.', b('Escríbenos por WhatsApp', 'https://wa.me/50600000000')]),
  ],
});

/** Los dos planes de ejemplo (el primero también se guarda en docs/plan-ejemplo.json). */
export const ejemplosPlan = () => [cafeteria(), masajes()];
