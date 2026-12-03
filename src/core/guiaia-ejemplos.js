// EJEMPLOS DE LA GUÍA PARA IA (plan 2, fase C). Datos reales: los usan guiaia.js, tools/gen-guia-ia.mjs y los tests.
// "valores" va en el orden del molde de la variante (core/molde.js): un valor por hueco y un array por lista.
//   texto -> título o texto · { texto, enlace } -> botón · null -> foto (queda de relleno).
// El test los aplica con el importador y comprueba que no haya avisos, que TODOS los textos sean propios (ninguno
// del ejemplo de la variante), que respeten los límites y que cada enlace #ancla apunte a una sección que existe.

const sec = (bloque, variante, valores, extra = {}) => ({ bloque, variante, valores, ...extra });
const b = (texto, enlace) => ({ texto, enlace });

const cafeteria = () => ({
  plan: 2, titulo: 'Café Almendro', secciones: [
    sec('navbar', 'claro', ['Café Almendro', [b('Inicio', '#inicio'), b('La carta', '#precios'), b('Preguntas', '#preguntas')], b('Reservar mesa', '#contacto')]),
    sec('hero', 'fondo', ['Café de especialidad en el centro del barrio', 'Tostamos cada semana, horneamos cada mañana y abrimos la puerta todo el día.', b('Reservar mesa', '#contacto')],
      { fondo: 'https://ejemplo.com/fotos/cafe-almendro.jpg', aparecer: 'palabras' }),
    sec('services', 'iconos', ['Lo que servimos', [['Café de origen', 'Granos de fincas cercanas.'], ['Panadería', 'Pan horneado cada mañana.'], ['Desayunos', 'Platos sencillos y caseros.']]],
      { efecto: '3d', aparecer: 'cascada' }),
    sec('gallery', 'filtro', ['Un día en el café', [null, null, null, null, null, null]],
      { categorias: ['Barra', 'Sala', 'Barra', 'Terraza', 'Sala', 'Terraza'], aparecer: 'fundido' }),
    sec('testimonials', 'tarjetas', ['Lo que dicen en la barra', [['“El mejor flat white de la ciudad.”', 'Camila Solís', 'Diseñadora'], ['“Vengo a trabajar y siempre hay lugar.”', 'Diego Araya', 'Programador'], ['“El pan sale caliente y el trato es de casa.”', 'Paula Quesada', 'Maestra'], ['“Mi rincón favorito para leer.”', 'Andrés Mora', 'Estudiante']]],
      { efecto: 'carrusel' }),
    sec('pricing', 'lista', ['La carta', [['Espresso', 'Doble, de origen único', '₡1.800'], ['Capuchino', 'Con leche entera o de almendra', '₡2.400'], ['Desayuno', 'Gallo pinto, huevo y café', '₡4.500']]], { aparecer: 'fundido' }),
    sec('faq', 'claro', ['Antes de venir', [['¿Hay que reservar?', 'Para grupos de más de seis, sí; si no, pasa sin aviso.'], ['¿Tienen opciones sin gluten?', 'Sí, cada día horneamos dos panes sin gluten.'], ['¿Se puede trabajar con portátil?', 'Claro: hay enchufes y wifi en toda la sala.']]]),
    sec('contact', 'simple', ['Pasa a tomar un café', 'Abrimos todos los días, de 7:00 a 17:00, en el centro.', b('Reserva por WhatsApp', 'https://wa.me/50600000000')], { aparecer: 'fundido' }),
    sec('footer', 'centrado', ['Café Almendro', [b('Inicio', '#inicio'), b('La carta', '#precios'), b('Contacto', '#contacto')], '© 2026 Café Almendro']),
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
