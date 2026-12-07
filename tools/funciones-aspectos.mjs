// ASPECTOS DEL CATÁLOGO DE FUNCIONES (los usa tools/funciones-demos.mjs).
// Problema que resuelve (m3nt41, 2026-12-06): todas las muestras salían con el estilo Editorial (papel, tinta, dorado) y
// las mismas fotos de café y barbería. El catálogo parecía "un bucle" y, peor, enseñaba ESE aspecto como si fuera el
// del editor. Aquí cada muestra se viste como un negocio real distinto: sus colores, su letra, sus esquinas, sus fotos
// y sus textos. La FUNCIÓN que se enseña no cambia; solo la ropa.
//
// Cómo: las muestras se arman con el estilo Editorial (los atajos y los bloques lo usan) y luego `vestir()` cambia cada
// color de Editorial por su papel en el aspecto (fondo, texto, línea, oscuro, acento…), la letra de los títulos y las
// esquinas. Todo es estilo normal de capa: lo mismo que se cambia a mano en la pestaña Estilo del editor.
// Las letras son del sistema (Windows trae Bahnschrift, Cambria, Constantia, Corbel, Trebuchet…; en otros equipos
// entra la de respaldo de la lista): el catálogo no mete letras de fuera.

import { ESTILOS } from '../src/blocks/tema.js';

const foto = (id, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
// fotos por sector (comprobadas una a una: existen y son lo que dicen)
const F = {
  pasillo: '1497366216548-37526070297c', torres: '1486406146926-c627a92ad1ab', obra: '1504307651254-35680f356dfd', laboratorio: '1581091226825-a6a2a5aee158',
  medico: '1576091160399-112ba8d25d1d', recepcion: '1519494026892-80bbd2d6fd0d', dentista: '1606811971618-4486d14f3f99', llaves: '1560518883-ce09059eeffa',
  casa: '1600585154340-be6161a56a0c', pesas: '1517836357463-d25dfeac3438', gimnasio: '1534438327276-14e5300c3a48', planos: '1503387762-592deb58ef4e',
  edificio: '1487958449943-2429e8be8625', tienda: '1441986300917-64674bd600d8', flores: '1490750967868-88aa4486c946', gato: '1518791841217-8f162f1e1131',
  perro: '1587300003388-59208cc962cb', firma: '1454165804606-c3d57bc86b40', equipo: '1521737604893-d14cc237f11d', charla: '1556761175-5973dc0f32e7',
  escritorio: '1492724441997-5dc865305da7', codigo: '1498050108023-c5249f4df085', portatiles: '1519389950473-47ba0277781c', reunion: '1542744173-8e7e53415bb0',
  motor: '1486262715619-67b85e0b08d3', camara: '1502920917128-1aa500764cbd', montana: '1470071459604-3b5ec3a7fe05', puente: '1501594907352-04cda38ebc29',
  platos: '1504674900247-0877df9cc836', restaurante: '1414235077428-338989a2e8c0', abdominales: '1571019613454-1cb2f99b2d8b', yoga: '1544367567-0f2fcb009e0b',
  globos: '1530103862676-de8c9debad1d', huerto: '1416879595882-3373a0480b5b', guantes: '1585421514738-01798e348b17', consultorio: '1629909613654-28e377c37b09',
  radiografia: '1588776814546-1ffcf47267a5', choque: '1600880292203-757bb62b4baf', retrato1: '1507003211169-0a1dd7228f2d', retrato2: '1494790108377-be9c29b29330',
  portatil: '1517245386807-bb43f82c33c4', oficina: '1497215728101-856f4ea42174', aula: '1509062522246-3755977927d7', salon: '1513694203232-719a280e022f',
  cocinando: '1556909114-f6e7ad7d3136', cocina: '1484154218962-a197022b5858', tablero: '1531403009284-440f080d1e12', panel: '1460925895917-afdab827c52f',
  graficas: '1551288049-bebda4e38f71',
};
export const TODAS_FOTOS = Object.values(F);

// Cada aspecto: c = colores por papel (los mismos papeles que un estilo del tema), letra de títulos (t) y de texto (cuerpo),
// cómo van los títulos, esquinas (boton, tarjeta, foto), fotos del sector, iconos y textos de muestra.
// Contraste: texto sobre fondo y sobre oscuro ≥ AA; onAccent es el texto que va encima del acento; accentDark (si lo
// hay) es el acento para letras e iconos sobre las secciones oscuras, donde el acento normal no se lee.
export const ASPECTOS = [
  {
    id: 'clinica', nombre: 'Clínica dental',
    c: { bg: '#ffffff', bg2: '#eef5f6', ink: '#0d2b33', muted: '#4a6670', line: '#d3e3e6', dark: '#0d3b45', dark2: '#134a56', onDark: '#f2fafb', mutedDark: '#a9c6cc', lineDark: '#2a5c67', accent: '#0e7c6b', onAccent: '#ffffff', accentDark: '#5fd3bf' },
    t: '"Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif', peso: '600', ls: '-0.015em',
    radio: { boton: '10px', tarjeta: '16px', foto: '14px' }, btnClaro: 'accent',
    fotos: [F.consultorio, F.dentista, F.recepcion, F.radiografia, F.guantes, F.medico, F.retrato2, F.retrato1], iconos: ['heart', 'shield', 'calendar', 'phone', 'check', 'user'],
    textos: {
      boton: 'Pedir cita', enlace: 'Ver tratamientos', items: ['Limpieza', 'Ortodoncia', 'Implantes', 'Blanqueamiento', 'Endodoncia', 'Revisión'], cats: ['Adultos', 'Niños', 'Estética'],
      preguntas: [['¿Atienden urgencias?', 'Sí, de lunes a sábado hasta las 20:00.'], ['¿Trabajan con seguros?', 'Con INS y las principales aseguradoras privadas.'], ['¿Cuánto dura una limpieza?', 'Unos 40 minutos, con revisión incluida.']],
      pestanas: [['Ortodoncia', 'Brackets metálicos, estéticos o alineadores transparentes.'], ['Implantes', 'Valoración con radiografía 3D el mismo día.'], ['Niños', 'Primera visita a los 3 años, en un consultorio aparte.']],
      frase: { words: 'Limpieza y revisión en 40 minutos', chars: 'Clínica Ríos', lines: 'Urgencias dentales\nde lunes a sábado' },
      encima: ['Urgencias hasta las 20:00', 'Av. Central, frente al Banco Nacional'], sellos: ['Clínica dental · desde 2009', 'Pide tu cita en línea'],
    },
  },
  {
    id: 'obra', nombre: 'Constructora',
    c: { bg: '#f3f3f0', bg2: '#e7e7e2', ink: '#111111', muted: '#55554f', line: '#cbcbc4', dark: '#151515', dark2: '#222222', onDark: '#f3f3f0', mutedDark: '#a8a8a1', lineDark: '#3a3a3a', accent: '#f2c200', onAccent: '#111111' },
    t: 'Bahnschrift, "DIN Alternate", "Arial Narrow", sans-serif', peso: '700', mayus: true, ls: '0.01em',
    radio: { boton: '0', tarjeta: '0', foto: '0' }, btnClaro: 'ink',
    fotos: [F.obra, F.planos, F.edificio, F.torres, F.laboratorio, F.tablero, F.pasillo], iconos: ['wrench', 'shield', 'house', 'settings', 'award', 'clock'],
    textos: {
      boton: 'Pedir presupuesto', enlace: 'Ver proyectos', items: ['Bodega Coyol', 'Torre Sabana', 'Casa Escazú', 'Clínica Heredia', 'Plaza Lindora', 'Colegio Belén'], cats: ['Vivienda', 'Comercial', 'Industrial'],
      preguntas: [['¿Hacen remodelaciones?', 'Sí, desde 40 m², con planos y permisos incluidos.'], ['¿Cuánto tarda un presupuesto?', 'Cinco días hábiles después de la visita al terreno.'], ['¿Dan garantía?', 'Diez años en estructura y dos en acabados.']],
      pestanas: [['Diseño', 'Planos, permisos municipales y CFIA.'], ['Obra gris', 'Cimientos, estructura y techos con cuadrilla propia.'], ['Acabados', 'Pisos, enchapes y pintura con proveedores fijos.']],
      frase: { words: 'Cuarenta obras entregadas a tiempo', chars: 'Pilar & Viga', lines: 'Obra gris y acabados\ncon cuadrilla propia' },
      encima: ['Torre Sabana · entrega 2027', '14 pisos, 22 000 m²'], sellos: ['Constructora · 40 obras', 'Garantía de 10 años'],
    },
  },
  {
    id: 'software', nombre: 'Software para empresas',
    c: { bg: '#ffffff', bg2: '#f4f5fb', ink: '#0b1020', muted: '#545a70', line: '#e1e3ee', dark: '#0b1020', dark2: '#161c33', onDark: '#eef0ff', mutedDark: '#9aa1c2', lineDark: '#2a3152', accent: '#4338ca', onAccent: '#ffffff', accentDark: '#a5b4fc' },
    t: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', peso: '700', ls: '-0.035em',
    radio: { boton: '8px', tarjeta: '14px', foto: '12px' }, btnClaro: 'accent',
    fotos: [F.panel, F.graficas, F.codigo, F.portatiles, F.portatil, F.escritorio, F.firma], iconos: ['zap', 'lock', 'rocket', 'settings', 'globe', 'check'],
    textos: {
      boton: 'Probar 14 días', enlace: 'Ver precios', items: ['Facturación', 'Inventario', 'Nómina', 'Reportes', 'Integraciones', 'Soporte'], cats: ['Ventas', 'Finanzas', 'Equipo'],
      preguntas: [['¿Necesito tarjeta para probar?', 'No. Los 14 días de prueba son sin tarjeta.'], ['¿Factura electrónica?', 'Sí, conectada a Hacienda desde el primer día.'], ['¿Puedo exportar mis datos?', 'En CSV o Excel, cuando quieras.']],
      pestanas: [['Facturación', 'Facturas electrónicas en dos clics, con recordatorios de cobro.'], ['Inventario', 'Existencias por bodega y alertas de mínimo.'], ['Reportes', 'Ventas del día, del mes y por vendedor.']],
      frase: { words: 'Factura, cobra y cuadra el mes', chars: 'Cuadra', lines: 'Facturación electrónica\nsin hojas de cálculo' },
      encima: ['2 400 empresas facturando', 'Conectado a Hacienda'], sellos: ['Factura electrónica · Hacienda', 'Prueba 14 días gratis'],
    },
  },
  {
    id: 'gimnasio', nombre: 'Gimnasio',
    c: { bg: '#f1f1ec', bg2: '#e4e4dd', ink: '#0f0f0f', muted: '#4f4f49', line: '#cfcfc6', dark: '#0f0f0f', dark2: '#1c1c1c', onDark: '#f1f1ec', mutedDark: '#a3a39b', lineDark: '#333333', accent: '#c6f135', onAccent: '#0f0f0f' },
    t: 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif', peso: '400', mayus: true, ls: '0.01em',
    radio: { boton: '0', tarjeta: '0', foto: '0' }, btnClaro: 'ink',
    fotos: [F.pesas, F.gimnasio, F.abdominales, F.yoga, F.retrato1], iconos: ['flame', 'zap', 'clock', 'award', 'calendar', 'users'],
    textos: {
      boton: 'Primera clase gratis', enlace: 'Ver horarios', items: ['Fuerza', 'Funcional', 'Spinning', 'Boxeo', 'Movilidad', 'Open box'], cats: ['Mañana', 'Tarde', 'Noche'],
      preguntas: [['¿Hay matrícula?', 'No. Pagas el mes y entrenas desde ese día.'], ['¿Abren temprano?', 'De lunes a viernes desde las 5:00.'], ['¿Tienen duchas?', 'Sí, con lockers y toallas incluidos.']],
      pestanas: [['Fuerza', 'Grupos de ocho personas con un entrenador.'], ['Funcional', 'Circuitos de 45 minutos, todos los niveles.'], ['Boxeo', 'Martes y jueves a las 19:00, guantes incluidos.']],
      frase: { words: 'Entrena desde las cinco de la mañana', chars: 'Box 506', lines: 'Grupos de ocho\ncon un entrenador' },
      encima: ['Abierto desde las 5:00', 'Barrio Dent, 200 m al norte'], sellos: ['Box 506 · fuerza y funcional', 'Primera clase gratis'],
    },
  },
  {
    id: 'inmobiliaria', nombre: 'Inmobiliaria',
    c: { bg: '#fbfbfa', bg2: '#edf0f2', ink: '#1d2a33', muted: '#56636d', line: '#d6dce0', dark: '#1d2a33', dark2: '#27363f', onDark: '#f3f6f8', mutedDark: '#a7b4bc', lineDark: '#3a4c57', accent: '#c2531a', onAccent: '#ffffff', accentDark: '#f2915c' },
    t: 'Georgia, "Times New Roman", serif', peso: '400', ls: '-0.01em',
    radio: { boton: '4px', tarjeta: '6px', foto: '6px' }, btnClaro: 'accent',
    fotos: [F.casa, F.salon, F.cocina, F.llaves, F.edificio, F.cocinando], iconos: ['house', 'map-pin', 'search', 'phone', 'calendar', 'gem'],
    textos: {
      boton: 'Agendar visita', enlace: 'Ver propiedades', items: ['Casa en Escazú', 'Apartamento Rohrmoser', 'Lote en Atenas', 'Casa en Santa Ana', 'Oficina Sabana', 'Condominio Curridabat'], cats: ['Venta', 'Alquiler', 'Lotes'],
      preguntas: [['¿Cobran por la visita?', 'No. Las visitas y la primera asesoría son gratis.'], ['¿Ayudan con el crédito?', 'Sí, trabajamos con cuatro bancos.'], ['¿Cuánto tarda en venderse?', 'Nuestra media este año: 74 días.']],
      pestanas: [['Comprar', 'Te enseñamos solo lo que cabe en tu presupuesto.'], ['Vender', 'Fotos profesionales y precio según ventas reales de la zona.'], ['Alquilar', 'Contrato, depósito y revisión de inquilino.']],
      frase: { words: 'Casas vendidas en 74 días de media', chars: 'Casa Norte', lines: 'Compra, venta y alquiler\nen el oeste de San José' },
      encima: ['Casa en Escazú · $385 000', '4 habitaciones, 320 m²'], sellos: ['Bienes raíces · desde 2012', 'Agenda tu visita'],
    },
  },
  {
    id: 'veterinaria', nombre: 'Veterinaria',
    c: { bg: '#fff8e7', bg2: '#ffefc6', ink: '#1b2a5e', muted: '#4a5785', line: '#efdba8', dark: '#1f3fb8', dark2: '#2a4bc7', onDark: '#fff8e7', mutedDark: '#d3dbff', lineDark: '#4664d6', accent: '#ff7a45', onAccent: '#1b2a5e', accentDark: '#ffb08a' },
    t: '"Trebuchet MS", "Segoe UI", sans-serif', peso: '700', ls: '-0.01em',
    radio: { boton: '999px', tarjeta: '22px', foto: '18px' }, btnClaro: 'dark',
    fotos: [F.perro, F.gato, F.guantes, F.huerto], iconos: ['heart', 'phone', 'clock', 'shield', 'star', 'map-pin'],
    textos: {
      boton: 'Reservar consulta', enlace: 'Ver servicios', items: ['Vacunas', 'Castración', 'Peluquería', 'Rayos X', 'Laboratorio', 'Hospedaje'], cats: ['Perros', 'Gatos', 'Exóticos'],
      preguntas: [['¿Atienden emergencias?', 'Las 24 horas, todos los días.'], ['¿Van a domicilio?', 'Sí, en Heredia y Santo Domingo.'], ['¿Atienden conejos?', 'Sí, y aves y reptiles con cita previa.']],
      pestanas: [['Consulta', 'Revisión completa en 30 minutos.'], ['Vacunas', 'Carné digital con recordatorio por WhatsApp.'], ['Peluquería', 'Baño, corte y uñas, con recogida a domicilio.']],
      frase: { words: 'Emergencias las 24 horas', chars: 'Patitas', lines: 'Perros, gatos y exóticos\nen Heredia centro' },
      encima: ['Emergencias 24 horas', 'Heredia, frente al Fortín'], sellos: ['Veterinaria · 24 horas', 'Vacunas al día'],
    },
  },
  {
    id: 'abogados', nombre: 'Despacho de abogados',
    c: { bg: '#f6f6f4', bg2: '#eaeae6', ink: '#14213d', muted: '#4f5870', line: '#d2d5db', dark: '#14213d', dark2: '#1c2c4f', onDark: '#f6f6f4', mutedDark: '#a9b2c7', lineDark: '#33456d', accent: '#7a1e2c', onAccent: '#ffffff', accentDark: '#e8a0aa' },
    t: 'Cambria, "Times New Roman", serif', peso: '700', ls: '-0.005em',
    radio: { boton: '2px', tarjeta: '2px', foto: '2px' }, btnClaro: 'ink',
    fotos: [F.firma, F.charla, F.reunion, F.torres, F.pasillo, F.oficina, F.retrato1], iconos: ['shield', 'award', 'mail', 'phone', 'users', 'lock'],
    textos: {
      boton: 'Agendar consulta', enlace: 'Áreas de práctica', items: ['Laboral', 'Familia', 'Sociedades', 'Migración', 'Inmobiliario', 'Litigios'], cats: ['Empresas', 'Personas', 'Extranjeros'],
      preguntas: [['¿Cobran la primera consulta?', '₡25 000, que se descuentan si nos contrata.'], ['¿Atienden en inglés?', 'Sí, cuatro de nuestros abogados.'], ['¿Hacen consultas en línea?', 'Por videollamada, de lunes a viernes.']],
      pestanas: [['Laboral', 'Despidos, liquidaciones y reglamentos internos.'], ['Familia', 'Divorcios, pensiones y custodia.'], ['Sociedades', 'Constitución, actas y cumplimiento.']],
      frase: { words: 'Laboral, familia y sociedades desde 1998', chars: 'Mora Soto', lines: 'Consultas en español\ne inglés' },
      encima: ['Consultas por videollamada', 'Oficentro La Sabana, torre 3'], sellos: ['Mora & Soto · desde 1998', 'Primera consulta'],
    },
  },
  {
    id: 'escuela', nombre: 'Escuela infantil',
    c: { bg: '#f3f7ff', bg2: '#e2ebff', ink: '#22195c', muted: '#554d8a', line: '#cddbf9', dark: '#4a2fe0', dark2: '#5b3df5', onDark: '#ffffff', mutedDark: '#e0d9ff', lineDark: '#7a63f7', accent: '#ff5a4e', onAccent: '#22195c', accentDark: '#ffb3ad' },
    t: '"Segoe UI Black", "Arial Black", system-ui, sans-serif', peso: '900', ls: '-0.02em',
    radio: { boton: '999px', tarjeta: '28px', foto: '24px' }, btnClaro: 'dark',
    fotos: [F.aula, F.globos, F.flores, F.huerto], iconos: ['star', 'sun', 'music', 'palette', 'heart', 'sparkles'],
    textos: {
      boton: 'Agendar visita', enlace: 'Ver niveles', items: ['Maternal', 'Prekínder', 'Kínder', 'Arte', 'Música', 'Huerta'], cats: ['2 a 3 años', '4 años', '5 años'],
      preguntas: [['¿Hasta qué hora es el horario?', 'De 7:00 a 17:30, con almuerzo incluido.'], ['¿Cuántos niños por grupo?', 'Doce, con dos maestras.'], ['¿Dan clases en inglés?', 'Media jornada en inglés desde prekínder.']],
      pestanas: [['Maternal', 'De 2 a 3 años, rutinas y juego libre.'], ['Kínder', 'Lectoescritura con método Montessori.'], ['Huerta', 'Cada grupo cuida su parcela los viernes.']],
      frase: { words: 'Doce niños por grupo, dos maestras', chars: 'Semillita', lines: 'Media jornada en inglés\ndesde prekínder' },
      encima: ['Matrícula 2027 abierta', 'Moravia, 300 m al este del parque'], sellos: ['Escuela Semillita · 2 a 5 años', 'Matrícula abierta'],
    },
  },
  {
    id: 'restaurante', nombre: 'Restaurante mediterráneo',
    c: { bg: '#f5f6ef', bg2: '#e7eadb', ink: '#20261a', muted: '#535b45', line: '#d1d6c0', dark: '#2f3a22', dark2: '#3a4729', onDark: '#f5f6ef', mutedDark: '#bac3a4', lineDark: '#4f5d3c', accent: '#9aab3e', onAccent: '#1a1f12', accentDark: '#c9d88a' },
    t: 'Constantia, Georgia, serif', peso: '400', cursiva: true, ls: '-0.01em',
    radio: { boton: '0', tarjeta: '0', foto: '999px 999px 0 0' }, btnClaro: 'dark',
    fotos: [F.platos, F.restaurante, F.cocinando, F.huerto, F.cocina], iconos: ['flame', 'calendar', 'map-pin', 'phone', 'star', 'clock'],
    textos: {
      boton: 'Reservar mesa', enlace: 'Ver el menú', items: ['Hummus', 'Pulpo a la brasa', 'Risotto de hongos', 'Cordero', 'Burrata', 'Baklava'], cats: ['Para compartir', 'Principales', 'Postres'],
      preguntas: [['¿Tienen opciones veganas?', 'Seis platos del menú, marcados con una hoja.'], ['¿Aceptan grupos?', 'Hasta 24 personas en el salón de atrás.'], ['¿Hay parqueo?', 'Sí, con vigilancia, frente al local.']],
      pestanas: [['Almuerzo', 'Menú del día de lunes a viernes: entrada, plato y bebida.'], ['Cena', 'Carta completa de martes a sábado desde las 18:00.'], ['Vinos', '42 etiquetas, ocho por copa.']],
      frase: { words: 'Horno de leña y aceite de Kalamata', chars: 'Olivo', lines: 'Cena de martes a sábado\ndesde las 18:00' },
      encima: ['Cena de martes a sábado', 'Barrio Escalante, calle 33'], sellos: ['Olivo · cocina mediterránea', 'Reserva tu mesa'],
    },
  },
  {
    id: 'agencia', nombre: 'Estudio de diseño',
    c: { bg: '#ebebea', bg2: '#dfdfdd', ink: '#0a0a0a', muted: '#555553', line: '#c3c3c0', dark: '#0a0a0a', dark2: '#1a1a1a', onDark: '#ebebea', mutedDark: '#9b9b98', lineDark: '#333333', accent: '#ff3b1f', onAccent: '#0a0a0a' },
    t: '"Helvetica Neue", Arial, sans-serif', peso: '500', ls: '-0.045em', cuerpo: '"Helvetica Neue", Arial, sans-serif',
    radio: { boton: '0', tarjeta: '0', foto: '0' }, btnClaro: 'ink',
    fotos: [F.camara, F.escritorio, F.tablero, F.choque, F.montana, F.tienda], iconos: ['paintbrush', 'camera', 'image', 'arrow-right', 'eye', 'sparkles'],
    textos: {
      boton: 'Escríbenos', enlace: 'Ver trabajos', items: ['Marca', 'Empaque', 'Web', 'Fotografía', 'Señalética', 'Editorial'], cats: ['Marca', 'Web', 'Empaque'],
      preguntas: [['¿Cuánto tarda una marca?', 'Entre seis y ocho semanas.'], ['¿Trabajan fuera del país?', 'Sí: la mitad de los clientes son de fuera.'], ['¿Cómo cobran?', 'Por proyecto cerrado, en dos pagos.']],
      pestanas: [['Marca', 'Nombre, logo, colores y manual de uso.'], ['Web', 'Diseño y desarrollo, con textos incluidos.'], ['Empaque', 'Del boceto a la prueba de imprenta.']],
      frase: { words: 'Marcas y webs para 60 negocios', chars: 'Estudio Norte', lines: 'Marca, web y empaque\npara negocios pequeños' },
      encima: ['Marca para Café Trapiche', '2026 · identidad y empaque'], sellos: ['Estudio Norte · marca y web', 'Escríbenos'],
    },
  },
  {
    id: 'asesoria', nombre: 'Asesoría contable',
    c: { bg: '#ffffff', bg2: '#eef5f1', ink: '#0f2a1f', muted: '#4d6359', line: '#d3e2d9', dark: '#0f3d2c', dark2: '#154a37', onDark: '#f0f7f3', mutedDark: '#a8c4b6', lineDark: '#2b5e4a', accent: '#0f7a4a', onAccent: '#ffffff', accentDark: '#6fd3a0' },
    t: 'Corbel, "Segoe UI", sans-serif', peso: '700', ls: '-0.01em',
    radio: { boton: '6px', tarjeta: '10px', foto: '10px' }, btnClaro: 'accent',
    fotos: [F.graficas, F.firma, F.portatil, F.choque, F.oficina, F.panel], iconos: ['check', 'calendar', 'credit-card', 'mail', 'shield', 'clock'],
    textos: {
      boton: 'Hablar con un contador', enlace: 'Ver planes', items: ['Declaraciones', 'Planillas', 'Facturación', 'Auditoría', 'Inscripción', 'Asesoría'], cats: ['Personas', 'Pymes', 'Sociedades'],
      preguntas: [['¿Llevan contabilidad de pymes?', 'Sí, desde ₡45 000 al mes.'], ['¿Hacen la declaración de renta?', 'Personas y sociedades, antes del 15 de marzo.'], ['¿Atienden en línea?', 'Todo se hace por correo y videollamada.']],
      pestanas: [['Personas', 'Renta, IVA y facturación para profesionales.'], ['Pymes', 'Contabilidad mensual, planillas y CCSS.'], ['Sociedades', 'Estados financieros y libros legales.']],
      frase: { words: 'Tu contabilidad al día cada mes', chars: 'Cifra', lines: 'Renta, IVA y planillas\npor ₡45 000 al mes' },
      encima: ['Declaraciones antes del 15 de marzo', '320 pymes al día'], sellos: ['Cifra · contadores públicos', 'Primera reunión gratis'],
    },
  },
  {
    id: 'viajes', nombre: 'Agencia de viajes',
    c: { bg: '#f2f8fb', bg2: '#dceef6', ink: '#0b2a3a', muted: '#456272', line: '#c4dfeb', dark: '#06374d', dark2: '#0a4560', onDark: '#eaf6fb', mutedDark: '#9cc4d6', lineDark: '#24607c', accent: '#ff8a00', onAccent: '#0b2a3a' },
    t: '"Franklin Gothic Medium", "Arial Narrow", sans-serif', peso: '400', ls: '-0.01em',
    radio: { boton: '999px', tarjeta: '18px', foto: '18px' }, btnClaro: 'dark',
    fotos: [F.montana, F.puente, F.yoga, F.flores, F.camara], iconos: ['globe', 'map-pin', 'sun', 'camera', 'calendar', 'gift'],
    textos: {
      boton: 'Cotizar viaje', enlace: 'Ver destinos', items: ['Monteverde', 'Tortuguero', 'Arenal', 'Osa', 'Nicoya', 'Chirripó'], cats: ['Playa', 'Montaña', 'Selva'],
      preguntas: [['¿Incluyen transporte?', 'Sí, desde el hotel o el aeropuerto.'], ['¿Hacen grupos privados?', 'Desde cuatro personas, con guía propio.'], ['¿Puedo cancelar?', 'Gratis hasta 72 horas antes.']],
      pestanas: [['Playa', 'Nicoya y Osa, cuatro noches con traslados.'], ['Montaña', 'Chirripó con guía y refugio reservado.'], ['Selva', 'Tortuguero en lancha, temporada de desove.']],
      frase: { words: 'Tortuguero, Osa y Chirripó con guía', chars: 'Ruta Verde', lines: 'Viajes con guía propio\ndesde cuatro personas' },
      encima: ['Tortuguero · 3 noches', 'Desde $420 por persona'], sellos: ['Ruta Verde · viajes con guía', 'Cancela gratis'],
    },
  },
];

// ---------- vestir: cambia la ropa de Editorial por la de un aspecto ----------
const E = ESTILOS.editorial;
const C = E.C;
// color de Editorial → su papel en el aspecto
const ROL = {
  [C.papel]: 'bg', [C.papel2]: 'bg2', [C.tinta]: 'ink', '#111': 'ink', [C.gris]: 'muted', [C.linea]: 'line', [C.oscuro]: 'dark', [C.oscuro2]: 'dark2',
  [C.textoClaro]: 'onDark', [C.grisClaro]: 'mutedDark', [C.lineaOscura]: 'lineDark', [C.acento]: 'accent', [C.phOscuro]: 'line', [C.phTexto]: 'muted',
  ...Object.fromEntries(C.ph.map((x) => [x, 'bg2'])),
};
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

/** Cambia los colores de Editorial de un texto CSS por los del aspecto. */
function colores(s, A) {
  return s.replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi, (m) => (ROL[m.toLowerCase()] ? A.c[ROL[m.toLowerCase()]] : m))
    .replace(/rgba\(12,\s*12,\s*14,/g, `rgba(${rgb(A.c.dark)},`);
}

/** Viste una lista de nodos (los cambia en su sitio y la devuelve). opciones.radios = false: no toca esquinas. */
export function vestir(nodos, A, { radios = true } = {}) {
  const tituloE = E.FUENTE.titulo, cuerpoE = E.FUENTE.cuerpo;
  const estilo = (st, nd) => {
    if (!st) return;
    // el texto que va sobre el acento: en Editorial es el mismo negro que el fondo oscuro; aquí puede ser otro
    const sobreAcento = String(st.background ?? '').toLowerCase() === C.acento && String(st.color ?? '').toLowerCase() === C.oscuro;
    for (const [k, v] of Object.entries(st)) if (typeof v === 'string') st[k] = colores(v, A);
    if (sobreAcento) st.color = A.c.onAccent;
    // botón relleno en claro: Editorial lo pone tinta sobre papel; el aspecto elige (acento, oscuro o tinta)
    if (nd.type === 'button' && String(st.background ?? '') === A.c.ink && A.btnClaro !== 'ink') {
      st.background = A.c[A.btnClaro]; st.color = A.btnClaro === 'accent' ? A.c.onAccent : A.c.onDark;
      if (st.border) st.border = st.border.replace(A.c.ink, st.background);
    }
    if (st.fontFamily === tituloE) {
      st.fontFamily = A.t; st.fontWeight = A.peso;
      if (A.ls) st.letterSpacing = A.ls;
      if (A.mayus) st.textTransform = 'uppercase';
      if (A.cursiva) st.fontStyle = 'italic';
    } else if (A.cuerpo && st.fontFamily === cuerpoE) st.fontFamily = A.cuerpo;
  };
  const radio = (nd) => {
    const b = nd.styles.base, r = b.borderRadius;
    const recto = r === undefined || r === '0' || r === '0px';
    if (!recto) return;
    if (nd.type === 'button' && b.background !== 'transparent') b.borderRadius = A.radio.boton;
    else if (nd.type === 'image' && !nd.animation?.parallax?.effect) b.borderRadius = A.radio.foto;
    else if (nd.type === 'container' && (nd.name === 'Tarjeta' || r === '0') && b.background) b.borderRadius = A.radio.tarjeta;
  };
  const oscuros = [A.c.dark, A.c.dark2];
  // fondo = el fondo que tiene debajo (el suyo o el de la caja que lo contiene)
  const rec = (nd, fondo) => {
    estilo(nd.styles?.base, nd); estilo(nd.styles?.mobile, nd);
    const b = nd.styles?.base;
    if (b?.background && /^#/.test(b.background)) fondo = b.background;
    if (A.c.accentDark && b?.color === A.c.accent && oscuros.includes(fondo)) b.color = A.c.accentDark;
    if (radios && nd.styles?.base) radio(nd);
    // colores dentro de las animaciones (estados, foco…)
    if (nd.animation) nd.animation = JSON.parse(colores(JSON.stringify(nd.animation), A));
    for (const h of nd.children ?? []) rec(h, fondo);
  };
  nodos.forEach((nd) => rec(nd, A.c.bg));
  return nodos;
}

/** Cambia las fotos de una lista de nodos por las del sector del aspecto (después, el resto de fotos, sin repetir pronto). */
export function fotosDe(nodos, A) {
  const pool = [...A.fotos, ...TODAS_FOTOS.filter((x) => !A.fotos.includes(x))];
  let k = 0;
  const nueva = (src) => {
    const w = /[?&]w=(\d+)/.exec(src)?.[1] ?? 900;
    return foto(pool[k++ % pool.length], w);
  };
  const rec = (nd) => {
    if (nd.type === 'image' && String(nd.content?.src ?? '').includes('images.unsplash.com/photo-')) nd.content = { ...nd.content, src: nueva(nd.content.src) };
    for (const st of [nd.styles?.base, nd.styles?.mobile]) if (st && String(st.fondoImagen ?? '').includes('images.unsplash.com/photo-')) st.fondoImagen = nueva(st.fondoImagen);
    for (const h of nd.children ?? []) rec(h);
  };
  nodos.forEach(rec);
  return nodos;
}
